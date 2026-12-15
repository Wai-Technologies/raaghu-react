import {
  createFixedRowLayout,
  createVariableRowLayout,
  EMPTY_RANGE,
  getVisibleRange,
  rangesEqual,
} from './virtualizer';

describe('createFixedRowLayout', () => {
  const layout = createFixedRowLayout(10, 20);

  it('computes sizes and offsets', () => {
    expect(layout.count).toBe(10);
    expect(layout.totalSize).toBe(200);
    expect(layout.offsetOf(3)).toBe(60);
    expect(layout.sizeOf(7)).toBe(20);
  });

  it('finds the row at an offset, clamped to the ends', () => {
    expect(layout.indexAt(0)).toBe(0);
    expect(layout.indexAt(19)).toBe(0);
    expect(layout.indexAt(20)).toBe(1);
    expect(layout.indexAt(-50)).toBe(0);
    expect(layout.indexAt(5000)).toBe(9);
  });

  it('reports -1 for an empty list', () => {
    expect(createFixedRowLayout(0, 20).indexAt(10)).toBe(-1);
  });

  it('keeps the row height at least 1', () => {
    const l = createFixedRowLayout(4, 0);
    expect(l.totalSize).toBe(4);
    expect(l.sizeOf(0)).toBe(1);
  });
});

describe('createVariableRowLayout', () => {
  const sizes = [10, 30, 20, 40];
  const layout = createVariableRowLayout(sizes.length, (i) => sizes[i]);

  it('builds prefix sums', () => {
    expect(layout.totalSize).toBe(100);
    expect([0, 1, 2, 3].map(layout.offsetOf)).toEqual([0, 10, 40, 60]);
    expect([0, 1, 2, 3].map(layout.sizeOf)).toEqual(sizes);
  });

  it('clamps offsetOf to the valid range', () => {
    expect(layout.offsetOf(-3)).toBe(0);
    expect(layout.offsetOf(4)).toBe(100);
    expect(layout.offsetOf(99)).toBe(100);
  });

  it('finds the row containing an offset', () => {
    expect(layout.indexAt(0)).toBe(0);
    expect(layout.indexAt(9)).toBe(0);
    expect(layout.indexAt(10)).toBe(1);
    expect(layout.indexAt(39)).toBe(1);
    expect(layout.indexAt(40)).toBe(2);
    expect(layout.indexAt(59)).toBe(2);
    expect(layout.indexAt(60)).toBe(3);
    expect(layout.indexAt(99)).toBe(3);
  });

  it('clamps offsets outside the list', () => {
    expect(layout.indexAt(-5)).toBe(0);
    expect(layout.indexAt(100)).toBe(3);
    expect(layout.indexAt(1e9)).toBe(3);
  });

  it('gives every row at least 1px', () => {
    const l = createVariableRowLayout(3, () => 0);
    expect(l.totalSize).toBe(3);
  });

  it('handles an empty list', () => {
    const l = createVariableRowLayout(0, () => 10);
    expect(l.totalSize).toBe(0);
    expect(l.indexAt(5)).toBe(-1);
  });
});

describe('getVisibleRange', () => {
  const layout = createFixedRowLayout(100, 10);

  it('returns the rows in view plus overscan', () => {
    expect(getVisibleRange(layout, 100, 50, 0)).toEqual({ start: 10, end: 15 });
    expect(getVisibleRange(layout, 100, 50, 2)).toEqual({ start: 8, end: 17 });
  });

  it('clamps overscan to the list', () => {
    expect(getVisibleRange(layout, 0, 50, 5)).toEqual({ start: 0, end: 10 });
    expect(getVisibleRange(layout, 950, 100, 5)).toEqual({ start: 90, end: 100 });
  });

  it('returns the empty range for an empty list', () => {
    expect(getVisibleRange(createFixedRowLayout(0, 10), 0, 100, 3)).toBe(EMPTY_RANGE);
  });

  it('treats a negative viewport as zero height', () => {
    expect(getVisibleRange(layout, 100, -20, 0)).toEqual({ start: 10, end: 10 });
  });
});

describe('rangesEqual', () => {
  it('compares both bounds', () => {
    expect(rangesEqual({ start: 1, end: 2 }, { start: 1, end: 2 })).toBe(true);
    expect(rangesEqual({ start: 1, end: 2 }, { start: 0, end: 2 })).toBe(false);
    expect(rangesEqual({ start: 1, end: 2 }, { start: 1, end: 3 })).toBe(false);
  });
});
