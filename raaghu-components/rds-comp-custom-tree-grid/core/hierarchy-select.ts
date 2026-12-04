/**
 * Checkbox selection over a tree (Syncfusion `autoCheckHierarchy`): checking a parent checks its
 * whole subtree; a parent is checked when all its children are, half-checked when some are.
 */
import type { GridRowData, RowKey, RowModel } from './types';

export type CheckState = 'checked' | 'indeterminate' | 'unchecked';

function descendants<T extends GridRowData>(model: RowModel<T>, key: RowKey, out: RowKey[]): void {
  const stack = [...(model.nodes.get(key)?.childKeys ?? [])];
  while (stack.length) {
    const k = stack.pop()!;
    out.push(k);
    const kids = model.nodes.get(k)?.childKeys;
    if (kids) for (const c of kids) stack.push(c);
  }
}

/** Toggle one row; with `hierarchy`, cascade down and re-derive every ancestor. */
export function toggleChecked<T extends GridRowData>(
  model: RowModel<T>,
  selected: ReadonlySet<RowKey>,
  key: RowKey,
  checked: boolean,
  hierarchy: boolean
): Set<RowKey> {
  const next = new Set(selected);
  const affected = [key];
  if (hierarchy) descendants(model, key, affected);
  for (const k of affected) {
    if (checked) next.add(k);
    else next.delete(k);
  }
  if (hierarchy) {
    let p = model.nodes.get(key)?.parentKey ?? null;
    while (p !== null) {
      const kids = model.nodes.get(p)?.childKeys ?? [];
      if (kids.length && kids.every((c) => next.has(c))) next.add(p);
      else next.delete(p);
      p = model.nodes.get(p)?.parentKey ?? null;
    }
  }
  return next;
}

/** Ancestors of selected rows that are not selected themselves → shown half-checked. */
export function partialAncestors<T extends GridRowData>(
  model: RowModel<T>,
  selected: ReadonlySet<RowKey>
): Set<RowKey> {
  const out = new Set<RowKey>();
  for (const k of selected) {
    let p = model.nodes.get(k)?.parentKey ?? null;
    while (p !== null && !out.has(p)) {
      if (!selected.has(p)) out.add(p);
      p = model.nodes.get(p)?.parentKey ?? null;
    }
  }
  return out;
}

export function checkStateOf(
  key: RowKey,
  selected: ReadonlySet<RowKey>,
  partial: ReadonlySet<RowKey>
): CheckState {
  if (selected.has(key)) return 'checked';
  return partial.has(key) ? 'indeterminate' : 'unchecked';
}
