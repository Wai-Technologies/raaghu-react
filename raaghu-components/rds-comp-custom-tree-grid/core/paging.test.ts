import { paginateRows } from './paging';
import type { RowNode, VisibleRow } from './types';

const row = (key: string, depth: number, index: number): VisibleRow<{ id: string }> => ({
  key,
  node: { kind: 'data', key, data: { id: key }, parentKey: null, depth, childKeys: [], sourceIndex: index } as RowNode<{ id: string }>,
  depth,
  hasChildren: false,
  expanded: false,
  index,
});

const keys = (rows: VisibleRow<{ id: string }>[]) => rows.map((r) => r.key);

describe('paginateRows (rows mode)', () => {
  const rows = ['a', 'b', 'c', 'd', 'e'].map((k, i) => row(k, 0, i));

  it('slices the requested page', () => {
    const r = paginateRows(rows, { page: 2, pageSize: 2 });
    expect(keys(r.rows)).toEqual(['c', 'd']);
    expect(r).toMatchObject({ page: 2, pageCount: 3, total: 5 });
  });

  it('returns a short last page', () => {
    expect(keys(paginateRows(rows, { page: 3, pageSize: 2 }).rows)).toEqual(['e']);
  });

  it('clamps the page into range', () => {
    expect(paginateRows(rows, { page: 99, pageSize: 2 }).page).toBe(3);
    expect(paginateRows(rows, { page: 0, pageSize: 2 }).page).toBe(1);
    expect(paginateRows(rows, { page: -4, pageSize: 2 }).page).toBe(1);
  });

  it('floors the page size and keeps it at least 1', () => {
    expect(paginateRows(rows, { page: 1, pageSize: 2.9 }).rows).toHaveLength(2);
    expect(paginateRows(rows, { page: 1, pageSize: 0 }).rows).toHaveLength(1);
    expect(paginateRows(rows, { page: 1, pageSize: -5 }).pageCount).toBe(5);
  });

  it('has one empty page for no rows', () => {
    expect(paginateRows([], { page: 1, pageSize: 10 })).toEqual({
      rows: [],
      page: 1,
      pageCount: 1,
      total: 0,
    });
  });
});

describe('paginateRows (roots mode)', () => {
  const rows = [
    row('a', 0, 0),
    row('a1', 1, 1),
    row('a2', 1, 2),
    row('b', 0, 3),
    row('c', 0, 4),
    row('c1', 1, 5),
  ];

  it('counts only top level rows and keeps descendants on the page', () => {
    const p1 = paginateRows(rows, { page: 1, pageSize: 1 }, 'roots');
    expect(keys(p1.rows)).toEqual(['a', 'a1', 'a2']);
    expect(p1).toMatchObject({ page: 1, pageCount: 3, total: 3 });
    expect(keys(paginateRows(rows, { page: 2, pageSize: 1 }, 'roots').rows)).toEqual(['b']);
    expect(keys(paginateRows(rows, { page: 3, pageSize: 1 }, 'roots').rows)).toEqual(['c', 'c1']);
  });

  it('puts several roots on a page and runs to the end on the last page', () => {
    expect(keys(paginateRows(rows, { page: 1, pageSize: 2 }, 'roots').rows)).toEqual([
      'a',
      'a1',
      'a2',
      'b',
    ]);
    expect(keys(paginateRows(rows, { page: 2, pageSize: 2 }, 'roots').rows)).toEqual(['c', 'c1']);
  });

  it('clamps the page and handles no roots', () => {
    expect(paginateRows(rows, { page: 50, pageSize: 2 }, 'roots').page).toBe(2);
    expect(paginateRows(rows, { page: 0, pageSize: 2 }, 'roots').page).toBe(1);
    const none = paginateRows([], { page: 1, pageSize: 5 }, 'roots');
    expect(none).toEqual({ rows: [], page: 1, pageCount: 1, total: 0 });
  });

  it('returns no rows when the first root is beyond the total', () => {
    const onlyDeep = [row('x', 1, 0)];
    expect(paginateRows(onlyDeep, { page: 1, pageSize: 1 }, 'roots')).toEqual({
      rows: [],
      page: 1,
      pageCount: 1,
      total: 0,
    });
  });
});
