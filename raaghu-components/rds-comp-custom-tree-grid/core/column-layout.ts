/**
 * Column layout: resolve widths, pin (frozen) regions, sticky offsets, and the visible
 * window of center columns for horizontal virtualization.
 */
import type { GridColumn, GridRowData, ResolvedColumn } from './types';
import type { VisibleRange } from './virtualizer';

export const DEFAULT_COLUMN_WIDTH = 150;
export const DEFAULT_MIN_COLUMN_WIDTH = 40;

export function clampColumnWidth<T extends GridRowData>(
  column: GridColumn<T>,
  width: number
): number {
  const min = column.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH;
  const max = column.maxWidth ?? Number.POSITIVE_INFINITY;
  return Math.round(Math.min(max, Math.max(min, width)));
}

export interface ColumnLayout<T extends GridRowData = GridRowData> {
  /** All visible columns in render order: left pinned, center, right pinned. */
  columns: ResolvedColumn<T>[];
  left: ResolvedColumn<T>[];
  center: ResolvedColumn<T>[];
  right: ResolvedColumn<T>[];
  leftWidth: number;
  centerWidth: number;
  rightWidth: number;
  totalWidth: number;
  byField: Map<string, ResolvedColumn<T>>;
}

/**
 * Stretch the columns when together they are narrower than the grid, so no blank space is left
 * after the last column. Only the rendered widths change; `baseWidth` (what resizing starts from
 * and what is reported / persisted) keeps the stored value.
 *
 * - `all`: every column × the same factor (an HTML `width: 100%` table — Syncfusion's look).
 * - `center`: pinned columns keep their width; the scrolling ones share the space.
 */
export interface ColumnFill {
  /** Width to fill, in the same px as the rendered widths (after `scale`). */
  width: number;
  mode: 'all' | 'center';
}

/**
 * @param frozenColumns Syncfusion-style count: the first N visible columns are pinned left
 *   (in addition to any column with `frozen: 'left'`).
 * @param widthOverrides Resized widths keyed by field (at 100% zoom).
 * @param scale Zoom factor: rendered widths are the stored widths × scale (`baseWidth` keeps
 *   the unscaled value).
 * @param fill Stretch to this width when the columns are narrower (see `ColumnFill`).
 */
export function resolveColumnLayout<T extends GridRowData>(
  columns: readonly GridColumn<T>[],
  widthOverrides: Readonly<Record<string, number>> = {},
  frozenColumns = 0,
  scale = 1,
  fill?: ColumnFill | null
): ColumnLayout<T> {
  const visible = columns.filter((c) => c.visible !== false);
  const leftCols: GridColumn<T>[] = [];
  const centerCols: GridColumn<T>[] = [];
  const rightCols: GridColumn<T>[] = [];
  visible.forEach((c, i) => {
    if (c.frozen === 'right') rightCols.push(c);
    else if (c.frozen === 'left' || i < frozenColumns) leftCols.push(c);
    else centerCols.push(c);
  });

  const baseOf = (c: GridColumn<T>) =>
    clampColumnWidth(c, widthOverrides[c.field] ?? c.width ?? DEFAULT_COLUMN_WIDTH);
  const scaledOf = scale === 1 ? baseOf : (c: GridColumn<T>) => Math.round(baseOf(c) * scale);
  const widthOf = stretchToFill(leftCols, centerCols, rightCols, scaledOf, fill);

  const all: ResolvedColumn<T>[] = [];
  const left: ResolvedColumn<T>[] = [];
  const center: ResolvedColumn<T>[] = [];
  const right: ResolvedColumn<T>[] = [];

  let x = 0;
  for (const column of leftCols) {
    const r: ResolvedColumn<T> = {
      column,
      index: all.length,
      width: widthOf(column),
      baseWidth: baseOf(column),
      pin: 'left',
      offset: x,
    };
    x += r.width;
    left.push(r);
    all.push(r);
  }
  const leftWidth = x;
  for (const column of centerCols) {
    const r: ResolvedColumn<T> = {
      column,
      index: all.length,
      width: widthOf(column),
      baseWidth: baseOf(column),
      pin: 'center',
      offset: x,
    };
    x += r.width;
    center.push(r);
    all.push(r);
  }
  const centerWidth = x - leftWidth;
  // Right-pinned offsets are measured from the right edge (CSS `right:`).
  const rightResolved = rightCols.map((column) => ({ column, width: widthOf(column) }));
  let fromRight = 0;
  const rightOffsets: number[] = new Array(rightResolved.length);
  for (let i = rightResolved.length - 1; i >= 0; i--) {
    rightOffsets[i] = fromRight;
    fromRight += rightResolved[i].width;
  }
  rightResolved.forEach(({ column, width }, i) => {
    const r: ResolvedColumn<T> = {
      column,
      index: all.length,
      width,
      baseWidth: baseOf(column),
      pin: 'right',
      offset: rightOffsets[i],
    };
    right.push(r);
    all.push(r);
  });
  const rightWidth = fromRight;

  return {
    columns: all,
    left,
    center,
    right,
    leftWidth,
    centerWidth,
    rightWidth,
    totalWidth: leftWidth + centerWidth + rightWidth,
    byField: new Map(all.map((r) => [r.column.field, r])),
  };
}

/** Rendered-width function with the `fill` stretch applied (or `widthOf` when none applies). */
function stretchToFill<T extends GridRowData>(
  leftCols: readonly GridColumn<T>[],
  centerCols: readonly GridColumn<T>[],
  rightCols: readonly GridColumn<T>[],
  widthOf: (c: GridColumn<T>) => number,
  fill: ColumnFill | null | undefined
): (c: GridColumn<T>) => number {
  if (!fill || !(fill.width > 0)) return widthOf;
  const sum = (cols: readonly GridColumn<T>[]) => cols.reduce((s, c) => s + widthOf(c), 0);
  const pinned = sum(leftCols) + sum(rightCols);
  const center = sum(centerCols);
  const total = pinned + center;
  if (!(total > 0) || total >= fill.width) return widthOf;

  const stretched = new Map<GridColumn<T>, number>();
  if (fill.mode === 'center' && center > 0) {
    const factor = (fill.width - pinned) / center;
    centerCols.forEach((c) => stretched.set(c, widthOf(c) * factor));
  } else {
    const factor = fill.width / total;
    [...leftCols, ...centerCols, ...rightCols].forEach((c) =>
      stretched.set(c, widthOf(c) * factor)
    );
  }
  return (c) => stretched.get(c) ?? widthOf(c);
}

/**
 * Column geometry as CSS custom properties, set once on the grid root. Cells, spacers and rows
 * read widths and sticky offsets through `var(...)`, so a column resize only rewrites these
 * properties (no React re-render of rows while the user drags).
 *
 * Names use the layout index (fields can hold characters that are not valid in CSS names):
 * `--rtg-cw-N` width, `--rtg-co-N` sticky offset (pinned) or x position (center),
 * `--rtg-w-left` / `--rtg-w-center` / `--rtg-w-total` region widths.
 */
export function columnCssVars<T extends GridRowData>(
  layout: ColumnLayout<T>
): Record<string, string> {
  const vars: Record<string, string> = {
    '--rtg-w-left': `${layout.leftWidth}px`,
    '--rtg-w-center': `${layout.centerWidth}px`,
    '--rtg-w-total': `${layout.totalWidth}px`,
  };
  for (const rc of layout.columns) {
    vars[`--rtg-cw-${rc.index}`] = `${rc.width}px`;
    vars[`--rtg-co-${rc.index}`] = `${rc.offset}px`;
  }
  return vars;
}

/** `var(--rtg-cw-N)` for a resolved column. */
export const columnWidthVar = (index: number) => `var(--rtg-cw-${index})`;
/** `var(--rtg-co-N)` for a resolved column. */
export const columnOffsetVar = (index: number) => `var(--rtg-co-${index})`;

/**
 * Visible window over `layout.center` for a horizontal scroll position.
 * Pinned regions cover part of the viewport, so only the middle strip counts.
 */
export function getVisibleColumnRange<T extends GridRowData>(
  layout: ColumnLayout<T>,
  scrollLeft: number,
  viewportWidth: number,
  overscan = 2
): VisibleRange {
  const n = layout.center.length;
  if (n === 0) return { start: 0, end: 0 };
  const viewStart = layout.leftWidth + scrollLeft;
  const viewEnd = scrollLeft + Math.max(0, viewportWidth) - layout.rightWidth;
  // Binary search first center column whose right edge passes viewStart.
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const c = layout.center[mid];
    if (c.offset + c.width <= viewStart) lo = mid + 1;
    else hi = mid;
  }
  const first = lo;
  let last = first;
  while (last + 1 < n && layout.center[last + 1].offset < viewEnd) last++;
  return { start: Math.max(0, first - overscan), end: Math.min(n, last + 1 + overscan) };
}
