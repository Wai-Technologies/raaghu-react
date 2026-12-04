/**
 * Row drag & drop rules (framework-free).
 *
 * `resolveDrop` turns "dragged rows + hovered row + position" into a placement the consumer can
 * apply (new parent + index among siblings), rejecting illegal moves (onto itself or into its
 * own subtree). `moveRows` applies a placement to nested (`childrenField`) or flat
 * (`parentIdField`) data without mutating it.
 */
import { createRowKeyGetter } from './row-model';
import type { GridRowData, RowKey, RowModel, TreeMapping } from './types';

export type DropPosition = 'before' | 'after' | 'inside';

export interface DropPlacement {
  /** Rows being moved, in visible order, with nested picks removed (their parent moves them). */
  sourceKeys: RowKey[];
  targetKey: RowKey;
  position: DropPosition;
  /** New parent (null = root). */
  parentKey: RowKey | null;
  /**
   * Index among the new parent's children **after** the sources are removed — insert there.
   */
  index: number;
}

function isAncestorOrSelf<T extends GridRowData>(
  model: RowModel<T>,
  maybeAncestor: RowKey,
  key: RowKey
): boolean {
  let cur: RowKey | null = key;
  let guard = 0;
  while (cur !== null && guard++ < 10_000) {
    if (cur === maybeAncestor) return true;
    cur = model.nodes.get(cur)?.parentKey ?? null;
  }
  return false;
}

/** Drop picks whose ancestor is also picked (moving the ancestor moves them). */
export function normalizeSourceKeys<T extends GridRowData>(
  model: RowModel<T>,
  keys: readonly RowKey[]
): RowKey[] {
  const picked = new Set(keys);
  return keys.filter((k) => {
    let p = model.nodes.get(k)?.parentKey ?? null;
    while (p !== null) {
      if (picked.has(p)) return false;
      p = model.nodes.get(p)?.parentKey ?? null;
    }
    return model.nodes.has(k);
  });
}

/** Children in source (data) order — the order `moveRows` / `insertRows` index into. */
const sourceChildren = <T extends GridRowData>(
  model: RowModel<T>,
  p: RowKey | null
): readonly RowKey[] => (p === null ? model.rootKeys : (model.nodes.get(p)?.childKeys ?? []));

/**
 * The `index` is always among the parent's children in **source (data) order**, because that is
 * what `moveRows` / `insertRows` splice into. Computing it over the filtered / sorted / hidden-row
 * order the user sees would put rows in the wrong place whenever siblings are filtered out or
 * hidden (e.g. a hidden row between two visible ones turns a move into a no-op).
 *
 * @param _siblingsOf Ignored (kept for API compatibility). Earlier versions took the visible
 *   order here, which produced wrong indexes.
 */
export function resolveDrop<T extends GridRowData>(
  model: RowModel<T>,
  sourceKeys: readonly RowKey[],
  targetKey: RowKey,
  position: DropPosition,
  _siblingsOf?: (parentKey: RowKey | null) => readonly RowKey[]
): DropPlacement | null {
  const target = model.nodes.get(targetKey);
  if (!target) return null;
  const sources = normalizeSourceKeys(model, sourceKeys);
  if (sources.length === 0) return null;
  // Target inside (or equal to) a dragged subtree → illegal.
  for (const s of sources) if (isAncestorOrSelf(model, s, targetKey)) return null;

  const children = (p: RowKey | null) => sourceChildren(model, p);

  const moving = new Set(sources);
  if (position === 'inside') {
    const kids = children(targetKey).filter((k) => !moving.has(k));
    return { sourceKeys: sources, targetKey, position, parentKey: targetKey, index: kids.length };
  }
  const parentKey = target.parentKey;
  const kids = children(parentKey).filter((k) => !moving.has(k));
  const at = kids.indexOf(targetKey);
  if (at < 0) return null;
  return {
    sourceKeys: sources,
    targetKey,
    position,
    parentKey,
    index: position === 'before' ? at : at + 1,
  };
}

/**
 * Apply a placement to the data (immutably). Nested data: rows move between `childrenField`
 * arrays. Flat data: the moved rows get the new parent id and are re-ordered in the array.
 */
export function moveRows<T extends GridRowData>(
  data: readonly T[],
  placement: Pick<DropPlacement, 'sourceKeys' | 'parentKey' | 'index'>,
  mapping: TreeMapping<T>
): T[] {
  const keyOf = createRowKeyGetter(mapping.rowKey);
  const moving = new Set(placement.sourceKeys);
  const { childrenField } = mapping;

  if (childrenField) {
    const picked: T[] = [];
    const strip = (rows: readonly T[]): T[] => {
      let changed = false;
      const out: T[] = [];
      for (const row of rows) {
        if (moving.has(keyOf(row))) {
          picked.push(row);
          changed = true;
          continue;
        }
        const kids = (row as Record<string, unknown>)[childrenField];
        if (Array.isArray(kids) && kids.length) {
          const next = strip(kids as T[]);
          if (next !== kids) {
            out.push({ ...row, [childrenField]: next });
            changed = true;
            continue;
          }
        }
        out.push(row);
      }
      return changed ? out : (rows as T[]);
    };
    const stripped = strip(data);
    return insertRows(
      stripped,
      inSelectionOrder(picked, placement.sourceKeys, keyOf),
      placement,
      mapping
    );
  }

  const rest: T[] = [];
  const picked: T[] = [];
  for (const r of data) (moving.has(keyOf(r)) ? picked : rest).push(r);
  return insertRows(
    rest,
    inSelectionOrder(picked, placement.sourceKeys, keyOf),
    placement,
    mapping
  );
}

/** The moved block keeps the user's selection order (O(n) with a key map). */
function inSelectionOrder<T extends GridRowData>(
  rows: readonly T[],
  keys: readonly RowKey[],
  keyOf: (row: T) => RowKey
): T[] {
  const byKey = new Map(rows.map((r) => [keyOf(r), r]));
  return keys.map((k) => byKey.get(k)).filter((r): r is T => r !== undefined);
}

/**
 * Insert rows at a placement (immutably) — e.g. rows dropped from another grid
 * (`args.external`) or new rows from `addRow`. Flat data: the rows get the parent id.
 */
export function insertRows<T extends GridRowData>(
  data: readonly T[],
  rows: readonly T[],
  placement: Pick<DropPlacement, 'parentKey' | 'index'>,
  mapping: TreeMapping<T>
): T[] {
  const keyOf = createRowKeyGetter(mapping.rowKey);
  const { childrenField, parentIdField } = mapping;
  if (childrenField) {
    if (placement.parentKey === null) {
      const out = data.slice();
      out.splice(Math.min(placement.index, out.length), 0, ...rows);
      return out;
    }
    const insert = (list: readonly T[]): T[] =>
      list.map((row) => {
        const kids = (row as Record<string, unknown>)[childrenField];
        if (keyOf(row) === placement.parentKey) {
          const next = Array.isArray(kids) ? (kids as T[]).slice() : [];
          next.splice(Math.min(placement.index, next.length), 0, ...rows);
          return { ...row, [childrenField]: next };
        }
        if (Array.isArray(kids) && kids.length) {
          const next = insert(kids as T[]);
          return next.some((r, i) => r !== kids[i]) ? { ...row, [childrenField]: next } : row;
        }
        return row;
      });
    return insert(data);
  }

  // Flat (parentIdField or plain list): order of siblings = order in the array.
  const parentOf = (row: T): RowKey | null => {
    if (!parentIdField) return null;
    const v = (row as Record<string, unknown>)[parentIdField];
    return v === null || v === undefined || v === '' ? null : String(v);
  };
  const rest = data;
  // Write the parent's own id value (number ids stay numbers), not its string row key.
  let parentId: unknown = placement.parentKey;
  if (parentIdField && placement.parentKey !== null && typeof mapping.rowKey !== 'function') {
    const parentRow = rest.find((r) => keyOf(r) === placement.parentKey);
    if (parentRow) parentId = (parentRow as Record<string, unknown>)[mapping.rowKey as string];
  }
  const moved = rows.map((r) => (parentIdField ? ({ ...r, [parentIdField]: parentId } as T) : r));
  // Find the array position of the index-th sibling under the new parent.
  let seen = 0;
  let insertAt = rest.length;
  let lastSiblingPos = -1;
  for (let i = 0; i < rest.length; i++) {
    if (parentOf(rest[i]) !== placement.parentKey) continue;
    if (seen === placement.index) {
      insertAt = i;
      break;
    }
    seen++;
    lastSiblingPos = i;
  }
  if (insertAt === rest.length && lastSiblingPos >= 0) {
    // Append after the last sibling's whole block (keeps flat lists roughly grouped).
    insertAt = lastSiblingPos + 1;
    if (parentIdField) {
      // Skip past the last sibling's descendants: collect its subtree in one O(n) pass.
      const childrenOf = new Map<RowKey, RowKey[]>();
      for (const r of rest) {
        const p = parentOf(r);
        if (p === null) continue;
        const list = childrenOf.get(p);
        if (list) list.push(keyOf(r));
        else childrenOf.set(p, [keyOf(r)]);
      }
      const subtree = new Set<RowKey>();
      const stack = [keyOf(rest[lastSiblingPos])];
      while (stack.length) {
        for (const c of childrenOf.get(stack.pop()!) ?? []) {
          if (!subtree.has(c)) {
            subtree.add(c);
            stack.push(c);
          }
        }
      }
      while (insertAt < rest.length && subtree.has(keyOf(rest[insertAt]))) insertAt++;
    }
  } else if (insertAt === rest.length && placement.parentKey !== null) {
    // No siblings yet: right after the parent.
    const pIdx = rest.findIndex((r) => keyOf(r) === placement.parentKey);
    if (pIdx >= 0) insertAt = pIdx + 1;
  }
  const out = rest.slice();
  out.splice(insertAt, 0, ...moved);
  return out;
}

/**
 * Indent (Syncfusion `indent()`): make the rows children of their previous sibling (appended
 * last). Null when the first row has no previous sibling.
 * `siblingsOf` (the order the user sees) only picks *which* sibling is "previous"; the placement
 * index is in source order (see `resolveDrop`).
 */
export function resolveIndent<T extends GridRowData>(
  model: RowModel<T>,
  keys: readonly RowKey[],
  siblingsOf?: (parentKey: RowKey | null) => readonly RowKey[]
): DropPlacement | null {
  const sources = normalizeSourceKeys(model, keys);
  if (!sources.length) return null;
  const first = model.nodes.get(sources[0])!;
  const sibs = siblingsOf
    ? siblingsOf(first.parentKey)
    : first.parentKey === null
      ? model.rootKeys
      : (model.nodes.get(first.parentKey)?.childKeys ?? []);
  const moving = new Set(sources);
  const at = sibs.indexOf(first.key);
  let prev: RowKey | undefined;
  for (let i = at - 1; i >= 0; i--) {
    if (!moving.has(sibs[i])) {
      prev = sibs[i];
      break;
    }
  }
  if (prev === undefined) return null;
  return resolveDrop(model, sources, prev, 'inside');
}

/** Outdent (Syncfusion `outdent()`): move the rows right after their parent. Null at root. */
export function resolveOutdent<T extends GridRowData>(
  model: RowModel<T>,
  keys: readonly RowKey[],
  _siblingsOf?: (parentKey: RowKey | null) => readonly RowKey[]
): DropPlacement | null {
  const sources = normalizeSourceKeys(model, keys);
  if (!sources.length) return null;
  const parent = model.nodes.get(sources[0])!.parentKey;
  if (parent === null) return null;
  return resolveDrop(model, sources, parent, 'after');
}

/**
 * Placement for rows coming from another grid (not in this model): only the target side is
 * computed. `sourceKeys` are the other grid's keys, passed through. The index is in source order
 * (see `resolveDrop`).
 */
export function resolveExternalDrop<T extends GridRowData>(
  model: RowModel<T>,
  sourceKeys: readonly RowKey[],
  targetKey: RowKey,
  position: DropPosition,
  _siblingsOf?: (parentKey: RowKey | null) => readonly RowKey[]
): DropPlacement | null {
  const target = model.nodes.get(targetKey);
  if (!target) return null;
  const children = (p: RowKey | null) => sourceChildren(model, p);
  if (position === 'inside') {
    return {
      sourceKeys: [...sourceKeys],
      targetKey,
      position,
      parentKey: targetKey,
      index: children(targetKey).length,
    };
  }
  const kids = children(target.parentKey);
  const at = kids.indexOf(targetKey);
  if (at < 0) return null;
  return {
    sourceKeys: [...sourceKeys],
    targetKey,
    position,
    parentKey: target.parentKey,
    index: position === 'before' ? at : at + 1,
  };
}
