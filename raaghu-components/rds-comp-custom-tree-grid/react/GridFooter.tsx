/** Sticky footer row with column aggregates (Syncfusion aggregate footer). */
import { memo, type ReactNode } from 'react';
import type { ColumnLayout } from '../core/column-layout';
import { formatAggregate } from '../core/format';
import type { GridRowData, ResolvedColumn } from '../core/types';
import type { VisibleRange } from '../core/virtualizer';
import {
  cellPinClass,
  cellPositionStyle,
  centerWindow,
  joinClasses,
  TOTAL_WIDTH_VAR,
  useGridRtl,
} from './cell-layout';

export interface GridFooterProps<T extends GridRowData> {
  layout: ColumnLayout<T>;
  colRange: VisibleRange;
  aggregates: Readonly<Record<string, unknown>>;
  rows: readonly T[];
}

// million-ignore
function GridFooterInner<T extends GridRowData>({
  layout,
  colRange,
  aggregates,
  rows,
}: GridFooterProps<T>) {
  const rtl = useGridRtl();
  const { cols, before, after, beforeStyle, afterStyle } = centerWindow(layout, colRange);
  const cell = (rc: ResolvedColumn<T>) => {
    const { column } = rc;
    const value = aggregates[column.field];
    let content: ReactNode = null;
    if (column.footer) content = column.footer({ column, value, rows });
    else if (value !== undefined)
      content = formatAggregate(column, value, column.footerAggregate ?? column.aggregate);
    return (
      <div
        key={column.field}
        role="gridcell"
        data-field={column.field}
        className={joinClasses(
          'rtg__cell',
          'rtg__footer-cell',
          cellPinClass(rc, layout),
          column.textAlign && `rtg__cell--${column.textAlign}`
        )}
        style={cellPositionStyle(rc, rtl)}
      >
        {content}
      </div>
    );
  };
  return (
    <div className="rtg__footer" role="rowgroup">
      <div className="rtg__row rtg__footer-row" role="row" style={{ width: TOTAL_WIDTH_VAR }}>
        {layout.left.map(cell)}
        {before > 0 && <div className="rtg__spacer" style={beforeStyle} />}
        {cols.map(cell)}
        {after > 0 && <div className="rtg__spacer" style={afterStyle} />}
        {layout.right.map(cell)}
      </div>
    </div>
  );
}

export const GridFooter = memo(GridFooterInner) as typeof GridFooterInner;
