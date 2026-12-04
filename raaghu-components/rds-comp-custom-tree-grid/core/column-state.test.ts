import { applyColumnState, moveColumn } from './column-state';
import type { GridColumn } from './types';

const cols: GridColumn[] = [
  { field: 'a' },
  { field: 'b', visible: false },
  { field: 'c' },
  { field: 'd' },
];
const fields = (c: readonly GridColumn[]) => c.map((x) => x.field);

describe('applyColumnState', () => {
  it('returns the same array for an empty state', () => {
    expect(applyColumnState(cols, {})).toBe(cols);
    expect(applyColumnState(cols, { order: [], visibility: {} })).toBe(cols);
  });

  it('reorders listed columns into the slots they occupied', () => {
    expect(fields(applyColumnState(cols, { order: ['d', 'a'] }))).toEqual(['d', 'b', 'c', 'a']);
  });

  it('ignores unknown fields in the order', () => {
    expect(fields(applyColumnState(cols, { order: ['zzz', 'c', 'a'] }))).toEqual([
      'c',
      'b',
      'a',
      'd',
    ]);
  });

  it('overrides visibility only where it differs', () => {
    const out = applyColumnState(cols, { visibility: { a: false, b: true, c: true } });
    expect(out[0]).toEqual({ field: 'a', visible: false });
    expect(out[1]).toEqual({ field: 'b', visible: true });
    expect(out[2]).toBe(cols[2]);
    expect(out[3]).toBe(cols[3]);
  });

  it('applies order and visibility together without touching the input', () => {
    const out = applyColumnState(cols, { order: ['c', 'a'], visibility: { c: false } });
    expect(fields(out)).toEqual(['c', 'b', 'a', 'd']);
    expect(out[0].visible).toBe(false);
    expect(cols[2].visible).toBeUndefined();
  });

  it('applies visibility alone', () => {
    const out = applyColumnState(cols, { visibility: { d: false } });
    expect(fields(out)).toEqual(['a', 'b', 'c', 'd']);
    expect(out[3].visible).toBe(false);
  });
});

describe('moveColumn', () => {
  const order = ['a', 'b', 'c', 'd'];

  it('moves a field before another', () => {
    expect(moveColumn(order, 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
    expect(moveColumn(order, 'a', 'c')).toEqual(['b', 'a', 'c', 'd']);
  });

  it('moves to the end for a null or unknown target', () => {
    expect(moveColumn(order, 'a', null)).toEqual(['b', 'c', 'd', 'a']);
    expect(moveColumn(order, 'a', 'zzz')).toEqual(['b', 'c', 'd', 'a']);
  });

  it('adds a field that was not in the order', () => {
    expect(moveColumn(['a', 'b'], 'x', 'b')).toEqual(['a', 'x', 'b']);
  });

  it('does not mutate the input', () => {
    moveColumn(order, 'a', null);
    expect(order).toEqual(['a', 'b', 'c', 'd']);
  });
});
