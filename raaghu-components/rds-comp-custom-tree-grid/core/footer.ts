/**
 * Footer aggregates (Syncfusion `AggregatesDirective`). Computed over the filtered rows, so
 * the totals follow the current filter. `scope` decides which tree levels count — summing
 * parents and children together would double count rolled-up values.
 */
import type { ChildOrder } from './sort';
import { resolveAggregate } from './group';
import { getCellValue } from './values';
import type { GridColumn, GridRowData, RowKey, RowModel } from './types';

export type FooterScope = 'roots' | 'leaves' | 'all';

export function collectFooterRows<T extends GridRowData>(
  model: RowModel<T>,
  order: ChildOrder,
  scope: FooterScope
): T[] {
  const out: T[] = [];
  const roots = order.get(null) ?? [];
  if (scope === 'roots') {
    for (const k of roots) {
      const n = model.nodes.get(k);
      if (n) out.push(n.data);
    }
    return out;
  }
  const stack: RowKey[] = roots.slice().reverse();
  while (stack.length) {
    const key = stack.pop()!;
    const node = model.nodes.get(key);
    if (!node) continue;
    const kids = order.get(key);
    const isLeaf = !kids || kids.length === 0;
    if (scope === 'all' || isLeaf) out.push(node.data);
    if (kids) for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
  }
  return out;
}

export function computeFooterAggregates<T extends GridRowData>(
  rows: readonly T[],
  columns: readonly GridColumn<T>[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const col of columns) {
    if (!col.footerAggregate) continue;
    const fn = resolveAggregate(col.footerAggregate);
    out[col.field] = fn(rows.map((r) => getCellValue(col, r)));
  }
  return out;
}
