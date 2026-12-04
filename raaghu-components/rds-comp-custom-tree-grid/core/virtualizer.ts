/**
 * Row virtualization math (framework-free).
 *
 * Fixed-height fast path is pure arithmetic. Variable heights (edit rows, detail rows,
 * group bands, measured rows) use a prefix-sum array — O(n) to build (~1ms per 100k rows)
 * and O(log n) to look up the row at a scroll offset.
 */

export interface RowLayout {
  count: number;
  totalSize: number;
  offsetOf: (index: number) => number;
  sizeOf: (index: number) => number;
  /** Index of the row containing `y` (clamped to [0, count-1]; -1 when empty). */
  indexAt: (y: number) => number;
}

export function createFixedRowLayout(count: number, rowHeight: number): RowLayout {
  const h = Math.max(1, rowHeight);
  return {
    count,
    totalSize: count * h,
    offsetOf: (i) => i * h,
    sizeOf: () => h,
    indexAt: (y) => (count === 0 ? -1 : Math.min(count - 1, Math.max(0, Math.floor(y / h)))),
  };
}

export function createVariableRowLayout(
  count: number,
  sizeAt: (index: number) => number
): RowLayout {
  const offsets = new Float64Array(count + 1);
  for (let i = 0; i < count; i++) offsets[i + 1] = offsets[i] + Math.max(1, sizeAt(i));
  const totalSize = offsets[count];
  return {
    count,
    totalSize,
    offsetOf: (i) => offsets[Math.min(Math.max(0, i), count)],
    sizeOf: (i) => offsets[i + 1] - offsets[i],
    indexAt: (y) => {
      if (count === 0) return -1;
      if (y <= 0) return 0;
      if (y >= totalSize) return count - 1;
      // Largest i with offsets[i] <= y.
      let lo = 0;
      let hi = count - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >>> 1;
        if (offsets[mid] <= y) lo = mid;
        else hi = mid - 1;
      }
      return lo;
    },
  };
}

export interface VisibleRange {
  /** Inclusive. */
  start: number;
  /** Exclusive. */
  end: number;
}

export const EMPTY_RANGE: VisibleRange = { start: 0, end: 0 };

export function getVisibleRange(
  layout: RowLayout,
  scrollTop: number,
  viewportHeight: number,
  overscan: number
): VisibleRange {
  if (layout.count === 0) return EMPTY_RANGE;
  const first = layout.indexAt(scrollTop);
  const last = layout.indexAt(scrollTop + Math.max(0, viewportHeight) - 1);
  return {
    start: Math.max(0, first - overscan),
    end: Math.min(layout.count, last + 1 + overscan),
  };
}

export function rangesEqual(a: VisibleRange, b: VisibleRange): boolean {
  return a.start === b.start && a.end === b.end;
}
