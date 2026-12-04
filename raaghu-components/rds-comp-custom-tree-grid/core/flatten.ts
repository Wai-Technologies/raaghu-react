/**
 * Flatten the ordered tree into the visible row list, honoring expansion.
 * Iterative DFS; cost is O(visible rows), not O(all rows), because collapsed
 * subtrees are never walked.
 */
import type { ChildOrder } from './sort';
import type { GridRowData, GroupNode, RowKey, RowModel, RowNode, VisibleRow } from './types';

/**
 * Expansion = default + toggled exceptions. `expandAll`/`collapseAll` are O(1):
 * flip `defaultExpanded` and clear `toggled`.
 */
export interface ExpansionState {
  defaultExpanded: boolean;
  toggled: ReadonlySet<RowKey>;
}

export const COLLAPSED_ALL: ExpansionState = { defaultExpanded: false, toggled: new Set() };
export const EXPANDED_ALL: ExpansionState = { defaultExpanded: true, toggled: new Set() };

export function isKeyExpanded(state: ExpansionState, key: RowKey): boolean {
  return state.defaultExpanded !== state.toggled.has(key);
}

export function setKeyExpanded(
  state: ExpansionState,
  key: RowKey,
  expanded: boolean
): ExpansionState {
  if (isKeyExpanded(state, key) === expanded) return state;
  const toggled = new Set(state.toggled);
  if (toggled.has(key)) toggled.delete(key);
  else toggled.add(key);
  return { defaultExpanded: state.defaultExpanded, toggled };
}

/** Expansion state where exactly `keys` are expanded (the shape of a controlled `expandedKeys`). */
export function expansionFromKeys(keys: Iterable<RowKey>): ExpansionState {
  return { defaultExpanded: false, toggled: new Set(keys) };
}

/**
 * The expanded keys of `state` as a plain list, the inverse of `expansionFromKeys`.
 * When nothing is expanded by default this is just the toggled set, so keys of rows that are not
 * in the data yet (children still loading) are kept. After `expandAll` it lists every
 * `expandableKeys` entry that was not collapsed again.
 */
export function expandedKeyList(
  state: ExpansionState,
  expandableKeys: () => Iterable<RowKey>
): RowKey[] {
  if (!state.defaultExpanded) return [...state.toggled];
  const out: RowKey[] = [];
  for (const key of expandableKeys()) if (!state.toggled.has(key)) out.push(key);
  return out;
}

export function setKeysExpanded(
  state: ExpansionState,
  keys: Iterable<RowKey>,
  expanded: boolean
): ExpansionState {
  let toggled: Set<RowKey> | null = null;
  for (const key of keys) {
    if (isKeyExpanded(state, key) === expanded) continue;
    toggled ??= new Set(state.toggled);
    if (toggled.has(key)) toggled.delete(key);
    else toggled.add(key);
  }
  return toggled ? { defaultExpanded: state.defaultExpanded, toggled } : state;
}

export interface FlattenOptions {
  rowExpansion: ExpansionState;
  /** Groups default to expanded; this set holds collapsed group keys. */
  collapsedGroups?: ReadonlySet<RowKey>;
  /** Force-expand everything (e.g. while a filter is active, to show matches). */
  expandAllOverride?: boolean;
  /** Rows whose children are not loaded yet still show a toggle (load on demand). */
  hasLazyChildren?: (node: RowNode<GridRowData>) => boolean;
}

/** Position of a row key in a row list, built on first lookup. */
export interface RowIndex {
  get: (key: RowKey) => number | undefined;
  has: (key: RowKey) => boolean;
}

/**
 * Lazy key → position index. Building a Map over 1M rows costs ~0.4s, and most renders never
 * look a row up (no active cell, no range, no pending scroll), so it is built on first use.
 */
export function createRowIndex(rows: ReadonlyArray<{ key: RowKey }>): RowIndex {
  let map: Map<RowKey, number> | null = null;
  const build = () => {
    if (!map) {
      map = new Map();
      for (let i = 0; i < rows.length; i++) map.set(rows[i].key, i);
    }
    return map;
  };
  return { get: (key) => build().get(key), has: (key) => build().has(key) };
}

export function flattenVisibleRows<T extends GridRowData>(
  model: RowModel<T>,
  order: ChildOrder,
  groups: ReadonlyMap<RowKey, GroupNode>,
  options: FlattenOptions
): VisibleRow<T>[] {
  const out: VisibleRow<T>[] = [];
  const collapsedGroups = options.collapsedGroups;
  const roots = order.get(null) ?? [];
  // Two parallel stacks (key, depth) instead of one [key, depth] tuple per row: no per-row
  // allocation, which matters at 1M rows. Children are pushed in reverse to keep order.
  const keyStack: RowKey[] = [];
  const depthStack: number[] = [];
  // Tree-line data, also as plain numbers: 1 = last child; guides = see VisibleRow.guides.
  const lastStack: number[] = [];
  const guideStack: number[] = [];
  for (let i = roots.length - 1; i >= 0; i--) {
    keyStack.push(roots[i]);
    depthStack.push(0);
    lastStack.push(i === roots.length - 1 ? 1 : 0);
    guideStack.push(0);
  }

  while (keyStack.length > 0) {
    const key = keyStack.pop()!;
    const depth = depthStack.pop()!;
    const lastSibling = lastStack.pop() === 1;
    const guides = guideStack.pop()!;
    const group = groups.get(key);
    const node = group ?? model.nodes.get(key);
    if (!node) continue;
    const children = order.get(key);
    const hasChildren =
      Boolean(children && children.length > 0) ||
      (!group &&
        options.hasLazyChildren !== undefined &&
        options.hasLazyChildren(node as RowNode<GridRowData>));
    const expanded =
      hasChildren &&
      (options.expandAllOverride ||
        (group ? !collapsedGroups?.has(key) : isKeyExpanded(options.rowExpansion, key)));
    out.push({ key, node, depth, hasChildren, expanded, index: out.length, lastSibling, guides });
    if (expanded && children) {
      // Children see a line at this row's level while this row has later siblings (roots draw
      // no level-0 line between themselves). Levels past 30 are not drawn.
      const childGuides =
        depth === 0 || lastSibling || depth > 31 ? guides : guides | (1 << (depth - 1));
      for (let i = children.length - 1; i >= 0; i--) {
        keyStack.push(children[i]);
        depthStack.push(depth + 1);
        lastStack.push(i === children.length - 1 ? 1 : 0);
        guideStack.push(childGuides);
      }
    }
  }
  return out;
}
