import { createContext, useContext, type CSSProperties } from 'react';
import { columnOffsetVar, columnWidthVar, type ColumnLayout } from '../core/column-layout';
import type { GridRowData, ResolvedColumn } from '../core/types';
import type { VisibleRange } from '../core/virtualizer';

/** Right-to-left layout (Syncfusion `enableRtl`): "left"-pinned columns stick to the right. */
export const GridRtlContext = createContext(false);
export const useGridRtl = () => useContext(GridRtlContext);

/** Full width of the column layout (row / header / body width). */
export const TOTAL_WIDTH_VAR = 'var(--rtg-w-total)';

/**
 * Width and sticky offset of a cell. Values are CSS variables set on the grid root
 * (`columnCssVars`), so resizing a column never re-renders rows.
 */
export function cellPositionStyle<T extends GridRowData>(
  rc: ResolvedColumn<T>,
  rtl = false
): CSSProperties {
  const w = columnWidthVar(rc.index);
  const style: CSSProperties = { width: w, minWidth: w, maxWidth: w };
  // "left" = start side, "right" = end side; physical sides swap in RTL.
  if (rc.pin === 'left') style[rtl ? 'right' : 'left'] = columnOffsetVar(rc.index);
  else if (rc.pin === 'right') style[rtl ? 'left' : 'right'] = columnOffsetVar(rc.index);
  return style;
}

/** Width of a run of adjacent columns (stacked header groups). */
export function columnsWidthStyle(indexes: readonly number[]): string {
  if (indexes.length === 1) return columnWidthVar(indexes[0]);
  return `calc(${indexes.map(columnWidthVar).join(' + ')})`;
}

export function cellPinClass<T extends GridRowData>(
  rc: ResolvedColumn<T>,
  layout: ColumnLayout<T>
): string {
  if (rc.pin === 'left') {
    return rc === layout.left[layout.left.length - 1]
      ? 'rtg__cell--pinned-left rtg__cell--pinned-left-last'
      : 'rtg__cell--pinned-left';
  }
  if (rc.pin === 'right') {
    return rc === layout.right[0]
      ? 'rtg__cell--pinned-right rtg__cell--pinned-right-first'
      : 'rtg__cell--pinned-right';
  }
  return '';
}

/**
 * Center-column window plus spacer widths that keep pinned/sticky geometry correct.
 * `before` / `after` (px) decide whether a spacer is rendered; `beforeStyle` / `afterStyle` are
 * the same widths as CSS so they follow a live column resize.
 */
export function centerWindow<T extends GridRowData>(
  layout: ColumnLayout<T>,
  range: VisibleRange
): {
  cols: ResolvedColumn<T>[];
  before: number;
  after: number;
  beforeStyle: CSSProperties;
  afterStyle: CSSProperties;
} {
  const cols = layout.center.slice(range.start, range.end);
  if (cols.length === 0) {
    return {
      cols,
      before: 0,
      after: layout.centerWidth,
      beforeStyle: {},
      afterStyle: { width: 'var(--rtg-w-center)' },
    };
  }
  const first = cols[0];
  const last = cols[cols.length - 1];
  const before = first.offset - layout.leftWidth;
  const after = layout.leftWidth + layout.centerWidth - (last.offset + last.width);
  return {
    cols,
    before,
    after,
    beforeStyle: { width: `calc(${columnOffsetVar(first.index)} - var(--rtg-w-left))` },
    afterStyle: {
      width:
        `calc(var(--rtg-w-left) + var(--rtg-w-center) - ` +
        `${columnOffsetVar(last.index)} - ${columnWidthVar(last.index)})`,
    },
  };
}

export function joinClasses(...parts: Array<string | false | null | undefined>): string {
  let out = '';
  for (const p of parts) if (p) out = out ? `${out} ${p}` : p;
  return out;
}
