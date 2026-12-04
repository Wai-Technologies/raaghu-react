/**
 * Merged cells (Syncfusion `queryCellInfo` rowSpan / colSpan) for the rendered window.
 * A spanning cell is drawn larger on its origin row; cells it covers are hidden. Rows above the
 * window whose spans reach into it are rendered too (`extraRows`).
 */
import type { ColumnLayout } from '../core/column-layout';
import type { RowLayout } from '../core/virtualizer';
import type {
  CellContext,
  GridColumn,
  GridRowData,
  ResolvedColumn,
  VisibleRow,
} from '../core/types';
import { getCellValue } from '../core/values';

export interface CellSpan {
  rowSpan: number;
  colSpan: number;
  /** Pixel size of the merged cell. */
  height?: number;
  width?: number;
}

export type RowSpans = Map<string, CellSpan | 'covered'>;

const LOOKBACK = 100;

export function hasSpanColumns<T extends GridRowData>(columns: readonly GridColumn<T>[]): boolean {
  return columns.some((c) => c.rowSpan || c.colSpan);
}

export function computeSpans<T extends GridRowData>(
  rows: readonly VisibleRow<T>[],
  start: number,
  end: number,
  layout: ColumnLayout<T>,
  rowLayout: RowLayout
): { spans: Map<number, RowSpans>; extraRows: number[] } {
  const spans = new Map<number, RowSpans>();
  const extra = new Set<number>();
  const spanCols = layout.columns.filter((rc) => rc.column.rowSpan || rc.column.colSpan);
  if (!spanCols.length) return { spans, extraRows: [] };
  const regionCols = (rc: ResolvedColumn<T>) =>
    rc.pin === 'left' ? layout.left : rc.pin === 'right' ? layout.right : layout.center;

  const rowSpansAt = (i: number) => {
    let m = spans.get(i);
    if (!m) spans.set(i, (m = new Map()));
    return m;
  };

  const from = Math.max(0, start - LOOKBACK);
  for (let i = from; i < end; i++) {
    const vr = rows[i];
    if (!vr || vr.node.kind !== 'data') continue;
    for (const rc of spanCols) {
      if (spans.get(i)?.get(rc.column.field) === 'covered') continue;
      const ctx: CellContext<T> = {
        row: vr.node.data,
        rowKey: vr.key,
        value: getCellValue(rc.column, vr.node.data),
        column: rc.column,
        depth: vr.depth,
        rowIndex: vr.index,
        expanded: vr.expanded,
        hasChildren: vr.hasChildren,
        isLastSibling: vr.lastSibling ?? false,
        treeGuides: vr.guides ?? 0,
      };
      let rs = Math.max(1, Math.floor(rc.column.rowSpan?.(ctx) ?? 1));
      let cs = Math.max(1, Math.floor(rc.column.colSpan?.(ctx) ?? 1));
      // Stay inside the rows that exist and the column's pin region.
      rs = Math.min(rs, rows.length - i);
      const region = regionCols(rc);
      const at = region.indexOf(rc);
      cs = Math.min(cs, region.length - at);
      if (rs === 1 && cs === 1) continue;
      const covered = region.slice(at, at + cs);
      // Origin row above the window whose span reaches into it.
      if (i < start && i + rs <= start) continue;
      if (i < start) extra.add(i);
      const span: CellSpan = {
        rowSpan: rs,
        colSpan: cs,
        height: rs > 1 ? rowLayout.offsetOf(i + rs) - rowLayout.offsetOf(i) : undefined,
        width: cs > 1 ? covered.reduce((s, c) => s + c.width, 0) : undefined,
      };
      rowSpansAt(i).set(rc.column.field, span);
      for (let r = i; r < i + rs; r++) {
        for (const c of covered) {
          if (r === i && c === rc) continue;
          rowSpansAt(r).set(c.column.field, 'covered');
        }
      }
    }
  }
  return { spans, extraRows: [...extra].sort((a, b) => a - b) };
}
