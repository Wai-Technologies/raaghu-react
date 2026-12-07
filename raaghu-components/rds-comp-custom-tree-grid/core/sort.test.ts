import { buildRowModel } from './row-model';
import { sortChildOrder, sourceChildOrder } from './sort';
import type { GridColumn, SortDescriptor } from './types';

interface Row {
  id: string;
  name?: string | null;
  qty?: number | null;
  when?: string | null;
  mixed?: number | string | null;
  parentId?: string | null;
}

const flatRows: Row[] = [
  { id: '1', name: 'banana', qty: 3, when: '2026-03-01', mixed: 2 },
  { id: '2', name: 'Apple', qty: 1, when: '2026-01-01', mixed: 'b' },
  { id: '3', name: null, qty: null, when: null, mixed: null },
  { id: '4', name: 'cherry', qty: 3, when: '2026-02-01', mixed: 1 },
  { id: '5', name: 'apple', qty: 2, when: 'bad', mixed: 'a' },
];

const columns: GridColumn<Row>[] = [
  { field: 'name' },
  { field: 'qty', type: 'number' },
  { field: 'when', type: 'date' },
  { field: 'mixed' },
];

const flatModel = buildRowModel(flatRows, { rowKey: 'id' });
const rootOf = (o: ReturnType<typeof sourceChildOrder>) => o.get(null)!;
const sortBy = (sort: SortDescriptor[], cols = columns) =>
  rootOf(sortChildOrder(flatModel, sourceChildOrder(flatModel), sort, cols));

describe('sourceChildOrder', () => {
  const rows: Row[] = [
    { id: 'a', parentId: null },
    { id: 'a1', parentId: 'a' },
    { id: 'a2', parentId: 'a' },
    { id: 'b', parentId: null },
  ];
  const model = buildRowModel(rows, { rowKey: 'id', parentIdField: 'parentId' });

  it('returns source order without restrictions', () => {
    const o = sourceChildOrder(model);
    expect(o.get(null)).toBe(model.rootKeys);
    expect(o.get('a')).toEqual(['a1', 'a2']);
    expect(o.has('b')).toBe(false);
  });

  it('keeps the shared arrays for an empty excluded set', () => {
    expect(sourceChildOrder(model, null, new Set()).get(null)).toBe(model.rootKeys);
  });

  it('restricts to included keys', () => {
    const o = sourceChildOrder(model, new Set(['a', 'a2']));
    expect(o.get(null)).toEqual(['a']);
    expect(o.get('a')).toEqual(['a2']);
  });

  it('drops excluded keys', () => {
    const o = sourceChildOrder(model, null, new Set(['a1', 'b']));
    expect(o.get(null)).toEqual(['a']);
    expect(o.get('a')).toEqual(['a2']);
  });
});

describe('sortChildOrder', () => {
  it('returns the same order when no sort column exists', () => {
    const order = sourceChildOrder(flatModel);
    expect(sortChildOrder(flatModel, order, [], columns)).toBe(order);
    expect(sortChildOrder(flatModel, order, [{ field: 'nope', direction: 'asc' }], columns)).toBe(
      order
    );
  });

  it('sorts numbers ascending with empties last and a stable tie order', () => {
    expect(sortBy([{ field: 'qty', direction: 'asc' }])).toEqual(['2', '5', '1', '4', '3']);
  });

  it('keeps empties last when sorting numbers descending', () => {
    expect(sortBy([{ field: 'qty', direction: 'desc' }])).toEqual(['1', '4', '5', '2', '3']);
  });

  it('keeps ties of empties in source order', () => {
    const rows: Row[] = [
      { id: 'x', qty: null },
      { id: 'y', qty: 1 },
      { id: 'z', qty: null },
    ];
    const m = buildRowModel(rows, { rowKey: 'id' });
    const o = sortChildOrder(m, sourceChildOrder(m), [{ field: 'qty', direction: 'asc' }], columns);
    expect(o.get(null)).toEqual(['y', 'x', 'z']);
  });

  it('sorts text naturally and case-insensitively', () => {
    expect(sortBy([{ field: 'name', direction: 'asc' }])).toEqual(['2', '5', '1', '4', '3']);
    expect(sortBy([{ field: 'name', direction: 'desc' }])).toEqual(['4', '1', '2', '5', '3']);
  });

  it('puts empty text last in both directions', () => {
    expect(sortBy([{ field: 'name', direction: 'asc' }]).at(-1)).toBe('3');
    expect(sortBy([{ field: 'name', direction: 'desc' }]).at(-1)).toBe('3');
  });

  it('sorts date columns, unparsable dates last', () => {
    expect(sortBy([{ field: 'when', direction: 'asc' }])).toEqual(['2', '4', '1', '3', '5']);
    expect(sortBy([{ field: 'when', direction: 'desc' }])).toEqual(['1', '4', '2', '3', '5']);
  });

  it('sorts a column mixing numbers and text', () => {
    const asc = sortBy([{ field: 'mixed', direction: 'asc' }]);
    expect(asc.at(-1)).toBe('3');
    expect(asc.indexOf('4')).toBeLessThan(asc.indexOf('1'));
  });

  it('supports multi-column sort with mixed directions', () => {
    expect(
      sortBy([
        { field: 'qty', direction: 'desc' },
        { field: 'name', direction: 'desc' },
      ])
    ).toEqual(['4', '1', '5', '2', '3']);
    expect(
      sortBy([
        { field: 'qty', direction: 'asc' },
        { field: 'name', direction: 'asc' },
      ])
    ).toEqual(['2', '5', '1', '4', '3']);
  });

  it('falls back to source order when all sort keys tie', () => {
    const rows: Row[] = [
      { id: 'p', name: 'same', qty: 1 },
      { id: 'q', name: 'same', qty: 1 },
      { id: 'r', name: 'same', qty: 1 },
    ];
    const m = buildRowModel(rows, { rowKey: 'id' });
    const o = sortChildOrder(
      m,
      sourceChildOrder(m),
      [
        { field: 'name', direction: 'desc' },
        { field: 'qty', direction: 'asc' },
      ],
      columns
    );
    expect(o.get(null)).toEqual(['p', 'q', 'r']);
  });

  it('uses a custom comparator, honouring direction and falling through on ties', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'name', sortComparator: (a, b) => String(a).length - String(b).length },
      { field: 'qty', type: 'number' },
    ];
    const rows: Row[] = [
      { id: 'a', name: 'ccc', qty: 1 },
      { id: 'b', name: 'a', qty: 2 },
      { id: 'c', name: 'bb', qty: 3 },
      { id: 'd', name: 'a', qty: 1 },
    ];
    const m = buildRowModel(rows, { rowKey: 'id' });
    const order = sourceChildOrder(m);
    expect(
      sortChildOrder(m, order, [{ field: 'name', direction: 'asc' }], cols).get(null)
    ).toEqual(['b', 'd', 'c', 'a']);
    expect(
      sortChildOrder(m, order, [{ field: 'name', direction: 'desc' }], cols).get(null)
    ).toEqual(['a', 'c', 'b', 'd']);
    expect(
      sortChildOrder(
        m,
        order,
        [
          { field: 'name', direction: 'asc' },
          { field: 'qty', direction: 'asc' },
        ],
        cols
      ).get(null)
    ).toEqual(['d', 'b', 'c', 'a']);
  });

  it('uses valueGetter for sort values', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'calc', type: 'number', valueGetter: (r) => -(r.qty ?? 0) },
    ];
    const o = sortChildOrder(
      flatModel,
      sourceChildOrder(flatModel),
      [{ field: 'calc', direction: 'asc' }],
      cols
    );
    expect(o.get(null)!.slice(0, 2)).toEqual(['1', '4']);
  });

  describe('tree data', () => {
    const rows: Row[] = [
      { id: 'a', name: 'b', parentId: null },
      { id: 'a1', name: 'z', parentId: 'a' },
      { id: 'a2', name: 'y', parentId: 'a' },
      { id: 'c', name: 'a', parentId: null },
      { id: 'c1', name: 'only', parentId: 'c' },
    ];
    const model = buildRowModel(rows, { rowKey: 'id', parentIdField: 'parentId' });

    it('sorts children within their own parent', () => {
      const o = sortChildOrder(
        model,
        sourceChildOrder(model),
        [{ field: 'name', direction: 'asc' }],
        columns
      );
      expect(o.get(null)).toEqual(['c', 'a']);
      expect(o.get('a')).toEqual(['a2', 'a1']);
      expect(o.get('c')).toEqual(['c1']);
    });
  });
});
