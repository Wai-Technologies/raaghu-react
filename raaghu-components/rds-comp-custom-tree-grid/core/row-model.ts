/**
 * Row model: index source data once into key → node, supporting
 * - nested children (`childrenField`, Syncfusion `childMapping`)
 * - flat self-referencing rows (`parentIdField`, Syncfusion `idMapping` + `parentIdMapping`)
 * - plain flat lists (neither set)
 *
 * O(n), iterative (no recursion → safe for very deep trees).
 */
import type { GridRowData, RowKey, RowModel, RowNode, TreeMapping } from './types';

export function createRowKeyGetter<T extends GridRowData>(
  rowKey: TreeMapping<T>['rowKey']
): (row: T) => RowKey {
  if (typeof rowKey === 'function') return rowKey;
  return (row: T) => String((row as Record<string, unknown>)[rowKey]);
}

/**
 * Shared (frozen) child list for leaf rows — avoids allocating one array per row
 * (~100k fewer allocations at 100k rows). Replaced on first child via `addChild`.
 */
const NO_CHILDREN = Object.freeze([]) as unknown as RowKey[];

function addChild(parent: { childKeys: RowKey[] }, key: RowKey): void {
  if (parent.childKeys === NO_CHILDREN) parent.childKeys = [key];
  else parent.childKeys.push(key);
}

function readField(row: object, field: string): unknown {
  return (row as Record<string, unknown>)[field];
}

export function buildRowModel<T extends GridRowData>(
  data: readonly T[],
  mapping: TreeMapping<T>
): RowModel<T> {
  const getKey = createRowKeyGetter(mapping.rowKey);
  const readRawKey =
    typeof mapping.rowKey === 'function'
      ? mapping.rowKey
      : (row: T) => (row as Record<string, unknown>)[mapping.rowKey as string];
  const nodes = new Map<RowKey, RowNode<T>>();
  const rootKeys: RowKey[] = [];
  const orphanKeys: RowKey[] = [];
  let isTree = false;
  let sourceIndex = 0;
  // Rows that cannot be shown; reported once per build (not once per row) after indexing.
  let duplicates = 0;
  let missing = 0;
  let firstDuplicate: RowKey | null = null;

  const addNode = (row: T, parentKey: RowKey | null, depth: number): RowNode<T> | null => {
    const raw = readRawKey(row);
    if (raw === null || raw === undefined || raw === '') {
      missing++;
      return null;
    }
    const key = getKey(row);
    if (nodes.has(key)) {
      // Duplicate keys would corrupt expansion/selection state; the first row wins.
      duplicates++;
      firstDuplicate ??= key;
      return null;
    }
    const node: RowNode<T> = {
      kind: 'data',
      key,
      data: row,
      parentKey,
      depth,
      childKeys: NO_CHILDREN,
      sourceIndex: sourceIndex++,
    };
    nodes.set(key, node);
    return node;
  };

  /** One summary warning per build (a per-row warning would flood the console at 100k rows). */
  const done = (model: RowModel<T>): RowModel<T> => {
    if ((duplicates || missing) && typeof console !== 'undefined') {
      const parts = [
        duplicates ? `${duplicates} with a duplicate key (first: "${firstDuplicate}")` : '',
        missing ? `${missing} with no key` : '',
      ].filter(Boolean);
      console.warn(
        `[RdsTreeGrid] ${duplicates + missing} row(s) not shown: ${parts.join(', ')}. ` +
          'Every row needs a unique rowKey value; rows nested under a skipped row are skipped too.'
      );
    }
    return model;
  };

  const { childrenField, parentIdField } = mapping;

  if (childrenField) {
    // Iterative DFS keeping source order: stack of (rows, index, parent).
    const stack: Array<{ rows: readonly T[]; i: number; parent: RowNode<T> | null }> = [
      { rows: data, i: 0, parent: null },
    ];
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      if (frame.i >= frame.rows.length) {
        stack.pop();
        continue;
      }
      const row = frame.rows[frame.i++];
      const parent = frame.parent;
      const node = addNode(row, parent?.key ?? null, parent ? parent.depth + 1 : 0);
      if (!node) continue;
      if (parent) {
        addChild(parent, node.key);
        isTree = true;
      } else {
        rootKeys.push(node.key);
      }
      const children = readField(row, childrenField);
      if (Array.isArray(children) && children.length > 0) {
        stack.push({ rows: children as T[], i: 0, parent: node });
      }
    }
    return done({ nodes, rootKeys, isTree, orphanKeys });
  }

  // Flat list (optionally self-referencing). Hot path for large data: work with arrays
  // indexed by `sourceIndex` instead of extra Maps (one hash lookup per row for linking).
  const list: RowNode<T>[] = [];
  const parentIds: Array<string | undefined> = [];
  for (const row of data) {
    const node = addNode(row, null, 0);
    if (!node) continue;
    list.push(node);
    if (parentIdField) {
      const rawParent = readField(row, parentIdField);
      parentIds.push(
        rawParent !== null && rawParent !== undefined && rawParent !== ''
          ? String(rawParent)
          : undefined
      );
    }
  }

  if (!parentIdField) {
    for (const node of list) rootKeys.push(node.key);
    return done({ nodes, rootKeys, isTree: false, orphanKeys });
  }

  const n = list.length;
  const kids: Array<RowNode<T>[] | undefined> = new Array(n);
  const roots: RowNode<T>[] = [];
  for (let i = 0; i < n; i++) {
    const node = list[i];
    const parentKey = parentIds[i];
    const parent = parentKey !== undefined ? nodes.get(parentKey) : undefined;
    if (parent && parent !== node) {
      node.parentKey = parent.key;
      addChild(parent, node.key);
      (kids[parent.sourceIndex] ??= []).push(node);
      isTree = true;
    } else {
      if (parentKey !== undefined) orphanKeys.push(node.key);
      rootKeys.push(node.key);
      roots.push(node);
    }
  }

  // Assign depths top-down (BFS over node refs, no lookups) and detect cycles:
  // nodes in a parent cycle are never reached from a root.
  const reached = new Uint8Array(n);
  let reachedCount = 0;
  const queue: RowNode<T>[] = roots;
  for (let q = 0; q < queue.length; q++) {
    const node = queue[q];
    reached[node.sourceIndex] = 1;
    reachedCount++;
    const children = kids[node.sourceIndex];
    if (!children) continue;
    for (const child of children) {
      child.depth = node.depth + 1;
      queue.push(child);
    }
  }

  if (reachedCount !== n) {
    // Break cycles: promote unreachable nodes to roots so no data silently disappears.
    for (const node of list) {
      if (reached[node.sourceIndex]) continue;
      const parent = node.parentKey ? nodes.get(node.parentKey) : undefined;
      if (parent) {
        parent.childKeys = parent.childKeys.filter((k) => k !== node.key);
        const siblings = kids[parent.sourceIndex];
        if (siblings) kids[parent.sourceIndex] = siblings.filter((c) => c !== node);
      }
      node.parentKey = null;
      node.depth = 0;
      rootKeys.push(node.key);
      orphanKeys.push(node.key);
      reached[node.sourceIndex] = 1;
      const sub: RowNode<T>[] = [node];
      for (let s = 0; s < sub.length; s++) {
        const cur = sub[s];
        for (const child of kids[cur.sourceIndex] ?? []) {
          if (reached[child.sourceIndex]) continue;
          reached[child.sourceIndex] = 1;
          child.depth = cur.depth + 1;
          sub.push(child);
        }
      }
    }
  }

  return done({ nodes, rootKeys, isTree, orphanKeys });
}

/** Collect every descendant key of `key` (iterative). */
export function collectDescendantKeys<T extends GridRowData>(
  model: RowModel<T>,
  key: RowKey
): RowKey[] {
  const out: RowKey[] = [];
  const node = model.nodes.get(key);
  if (!node) return out;
  const stack = [...node.childKeys];
  while (stack.length > 0) {
    const k = stack.pop()!;
    out.push(k);
    const n = model.nodes.get(k);
    if (n) for (const c of n.childKeys) stack.push(c);
  }
  return out;
}

/** Ancestor keys from parent up to root. */
export function collectAncestorKeys<T extends GridRowData>(
  model: RowModel<T>,
  key: RowKey
): RowKey[] {
  const out: RowKey[] = [];
  let cur = model.nodes.get(key)?.parentKey ?? null;
  const guard = new Set<RowKey>();
  while (cur !== null && !guard.has(cur)) {
    guard.add(cur);
    out.push(cur);
    cur = model.nodes.get(cur)?.parentKey ?? null;
  }
  return out;
}
