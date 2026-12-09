import { collectFooterRows, computeFooterAggregates } from './footer';
import { buildRowModel } from './row-model';
import { sourceChildOrder } from './sort';
import type { GridColumn } from './types';

interface Row {
  id: string;
  qty?: number | null;
  parentId?: string | null;
}

const rows: Row[] = [
  { id: 'a', qty: 10, parentId: null },
  { id: 'a1', qty: 4, parentId: 'a' },
  { id: 'a2', qty: 6, parentId: 'a' },
  { id: 'b', qty: 5, parentId: null },
];
const model = buildRowModel(rows, { rowKey: 'id', parentIdField: 'parentId' });
const ids = (r: Row[]) => r.map((x) => x.id);

describe('collectFooterRows', () => {
  const order = sourceChildOrder(model);

  it('collects roots only', () => {
    expect(ids(collectFooterRows(model, order, 'roots'))).toEqual(['a', 'b']);
  });

  it('collects leaves in depth first order', () => {
    expect(ids(collectFooterRows(model, order, 'leaves'))).toEqual(['a1', 'a2', 'b']);
  });

  it('collects every row in depth first order', () => {
    expect(ids(collectFooterRows(model, order, 'all'))).toEqual(['a', 'a1', 'a2', 'b']);
  });

  it('follows a restricted child order (filtered rows)', () => {
    const restricted = sourceChildOrder(model, new Set(['a', 'a2']));
    expect(ids(collectFooterRows(model, restricted, 'leaves'))).toEqual(['a2']);
    expect(ids(collectFooterRows(model, restricted, 'all'))).toEqual(['a', 'a2']);
    expect(ids(collectFooterRows(model, restricted, 'roots'))).toEqual(['a']);
  });

  it('skips keys that are not in the model and handles an empty order', () => {
    const odd = new Map([[null, ['ghost', 'b']]]);
    expect(ids(collectFooterRows(model, odd, 'roots'))).toEqual(['b']);
    expect(ids(collectFooterRows(model, odd, 'all'))).toEqual(['b']);
    expect(collectFooterRows(model, new Map(), 'all')).toEqual([]);
  });
});

describe('computeFooterAggregates', () => {
  const cols: GridColumn<Row>[] = [
    { field: 'id' },
    { field: 'qty', footerAggregate: 'sum' },
    { field: 'avg', valueGetter: (r) => r.qty, footerAggregate: 'avg' },
    { field: 'custom', footerAggregate: (values) => values.length * 100 },
  ];

  it('computes aggregates only for columns with footerAggregate', () => {
    expect(computeFooterAggregates(rows, cols)).toEqual({
      qty: 25,
      avg: 6.25,
      custom: 400,
    });
  });

  it('handles no rows', () => {
    expect(computeFooterAggregates([], cols)).toEqual({ qty: 0, avg: null, custom: 0 });
  });

  it('returns an empty object without footer columns', () => {
    expect(computeFooterAggregates(rows, [{ field: 'qty' }])).toEqual({});
  });
});
