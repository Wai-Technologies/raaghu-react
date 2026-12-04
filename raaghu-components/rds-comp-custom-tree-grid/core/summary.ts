/**
 * Per-parent summary rows (Syncfusion `showChildSummary`): after the last visible descendant of
 * every expanded parent, a row with aggregates over that parent's direct children.
 * Uses the columns' `aggregate`. O(visible rows).
 */
import { resolveAggregate } from './group';
import type { ChildOrder } from './sort';
import { getCellValue } from './values';
import type { GridColumn, GridRowData, RowKey, RowModel, SummaryNode, VisibleRow } from './types';

export const SUMMARY_KEY_PREFIX = '\u0000s:';

export function insertChildSummaryRows<T extends GridRowData>(
  rows: VisibleRow<T>[],
  model: RowModel<T>,
  order: ChildOrder,
  columns: readonly GridColumn<T>[]
): VisibleRow<T>[] {
  const aggCols = columns.filter((c) => c.aggregate);
  if (aggCols.length === 0) return rows;
  const out: VisibleRow<T>[] = [];
  const open: Array<{ key: RowKey; depth: number; index: number }> = [];

  const close = (p: { key: RowKey; depth: number; index: number }) => {
    const kids = order.get(p.key) ?? [];
    const data = kids.map((k) => model.nodes.get(k)?.data).filter((d): d is T => d !== undefined);
    const aggregates: Record<string, unknown> = {};
    for (const c of aggCols) {
      aggregates[c.field] = resolveAggregate(c.aggregate!)(data.map((d) => getCellValue(c, d)));
    }
    const node: SummaryNode = {
      kind: 'summary',
      key: SUMMARY_KEY_PREFIX + p.key,
      parentKey: p.key,
      count: data.length,
      aggregates,
    };
    out.push({
      key: node.key,
      node,
      depth: p.depth + 1,
      hasChildren: false,
      expanded: false,
      index: p.index,
    });
  };

  for (const r of rows) {
    // Leaving subtrees: rows at the same or a shallower depth close the open parents.
    if (r.node.kind !== 'detail') {
      while (open.length && open[open.length - 1].depth >= r.depth) close(open.pop()!);
    }
    out.push(r);
    if (r.node.kind === 'data' && r.hasChildren && r.expanded) {
      open.push({ key: r.key, depth: r.depth, index: r.index });
    }
  }
  while (open.length) close(open.pop()!);
  return out;
}

export function isSummaryKey(key: RowKey): boolean {
  return key.startsWith(SUMMARY_KEY_PREFIX);
}
