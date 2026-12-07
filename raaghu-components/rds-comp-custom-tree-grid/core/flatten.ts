import type { ChildOrder } from './sort';
import type { GridRowData, GroupNode, RowKey, RowModel, RowNode, VisibleRow } from './types';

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

export function expansionFromKeys(keys: Iterable<RowKey>): ExpansionState {
  return { defaultExpanded: false, toggled: new Set(keys) };
}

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
  collapsedGroups?: ReadonlySet<RowKey>;
  expandAllOverride?: boolean;
  hasLazyChildren?: (node: RowNode<GridRowData>) => boolean;
}

/** Position of a row key in a row list, built on first lookup. */
export interface RowIndex {
  get: (key: RowKey) => number | undefined;
  has: (key: RowKey) => boolean;
}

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
  const keyStack: RowKey[] = [];
  const depthStack: number[] = [];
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
