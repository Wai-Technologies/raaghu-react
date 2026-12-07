import { GROUP_KEY_PREFIX, groupRows, isGroupKey, resolveAggregate } from './group';
import { buildRowModel } from './row-model';
import { sourceChildOrder } from './sort';
import type { GridColumn, GroupNode } from './types';

interface Row {
  id: string;
  team?: string | null;
  city?: string;
  qty?: number | string | null;
  when?: Date | string | null;
}

describe('isGroupKey', () => {
  it('recognises the group prefix', () => {
    expect(isGroupKey(`${GROUP_KEY_PREFIX}|a=b`)).toBe(true);
    expect(isGroupKey('plain')).toBe(false);
  });
});

describe('resolveAggregate', () => {
  it('counts every value, including empty ones', () => {
    expect(resolveAggregate('count')([1, null, '', 'x'])).toBe(4);
  });

  it('sums numbers and numeric text, skipping empties and non numbers', () => {
    const sum = resolveAggregate('sum');
    expect(sum([1, '2', null, undefined, '', 'abc', Number.NaN, 3])).toBe(6);
    expect(sum([])).toBe(0);
  });

  it('averages only the cells that have a value', () => {
    const avg = resolveAggregate('avg');
    expect(avg([2, 4, null, ''])).toBe(3);
    expect(avg([null, 'x'])).toBeNull();
  });

  it('finds min and max over numbers, dates and text', () => {
    const min = resolveAggregate('min');
    const max = resolveAggregate('max');
    expect(min([3, 1, 2])).toBe(1);
    expect(max([3, 1, 2])).toBe(3);
    expect(min([null, 5, ''])).toBe(5);
    expect(max([])).toBeNull();
    expect(min([])).toBeNull();
    expect(min(['pear', 'apple'])).toBe('apple');
    expect(max(['pear', 'apple'])).toBe('pear');
    expect(max([new Date(2026, 0, 1), new Date(2026, 5, 1)])).toBe(new Date(2026, 5, 1).getTime());
  });

  it('returns a custom function as is', () => {
    const fn = () => 42;
    expect(resolveAggregate(fn)).toBe(fn);
  });
});

describe('groupRows', () => {
  const rows: Row[] = [
    { id: '1', team: 'red', city: 'x', qty: 1 },
    { id: '2', team: 'blue', city: 'x', qty: 2 },
    { id: '3', team: 'red', city: 'y', qty: 3 },
    { id: '4', team: null, city: 'y', qty: 4 },
    { id: '5', team: '', city: 'x', qty: 5 },
  ];
  const columns: GridColumn<Row>[] = [
    { field: 'team' },
    { field: 'city' },
    { field: 'qty', type: 'number', aggregate: 'sum' },
  ];
  const model = buildRowModel(rows, { rowKey: 'id' });
  const order = sourceChildOrder(model);
  const groupList = (groups: Map<string, GroupNode>) => [...groups.values()];

  it('returns the order untouched when no group field matches a column', () => {
    const r = groupRows(model, order, [], columns);
    expect(r.order).toBe(order);
    expect(r.groups.size).toBe(0);
    expect(groupRows(model, order, ['nope'], columns).order).toBe(order);
  });

  it('groups by one field with counts, aggregates and sorted values (empties last)', () => {
    const r = groupRows(model, order, ['team'], columns);
    const top = r.order.get(null)!;
    expect(top.every(isGroupKey)).toBe(true);
    const nodes = top.map((k) => r.groups.get(k)!);
    expect(nodes.map((g) => g.value)).toEqual(['blue', 'red', null]);
    expect(nodes.map((g) => g.count)).toEqual([1, 2, 2]);
    expect(nodes.map((g) => g.aggregates.qty)).toEqual([2, 4, 9]);
    expect(nodes.every((g) => g.depth === 0 && g.parentKey === null && g.field === 'team')).toBe(
      true
    );
    expect(r.order.get(nodes[1].key)).toEqual(['1', '3']);
  });

  it('puts empty values in one bucket', () => {
    const rowsWithEmpties: Row[] = [
      { id: 'a', team: null },
      { id: 'b', team: '' },
      { id: 'c', team: 'x' },
    ];
    const m = buildRowModel(rowsWithEmpties, { rowKey: 'id' });
    const r = groupRows(m, sourceChildOrder(m), ['team'], columns);
    expect(groupList(r.groups).map((g) => g.count)).toEqual([1, 2]);
  });

  it('reverses the group order (empty group first) when the field is sorted descending', () => {
    const r = groupRows(model, order, ['team'], columns, [{ field: 'team', direction: 'desc' }]);
    const values = r.order.get(null)!.map((k) => r.groups.get(k)!.value);
    expect(values).toEqual([null, 'red', 'blue']);
  });

  it('nests levels for multiple group fields', () => {
    const r = groupRows(model, order, ['team', 'city'], columns);
    const red = groupList(r.groups).find((g) => g.value === 'red')!;
    const kids = r.order.get(red.key)!;
    expect(kids.every(isGroupKey)).toBe(true);
    const sub = kids.map((k) => r.groups.get(k)!);
    expect(sub.map((g) => g.value)).toEqual(['x', 'y']);
    expect(sub.every((g) => g.depth === 1 && g.parentKey === red.key && g.field === 'city')).toBe(
      true
    );
    expect(r.order.get(sub[0].key)).toEqual(['1']);
    expect(r.order.get(sub[1].key)).toEqual(['3']);
  });

  it('groups by date values and valueGetter fields', () => {
    const dated: Row[] = [
      { id: 'a', when: new Date(2026, 0, 2) },
      { id: 'b', when: new Date(2026, 0, 1) },
      { id: 'c', when: new Date(2026, 0, 2) },
    ];
    const m = buildRowModel(dated, { rowKey: 'id' });
    const cols: GridColumn<Row>[] = [{ field: 'when', type: 'date' }];
    const r = groupRows(m, sourceChildOrder(m), ['when'], cols);
    const nodes = r.order.get(null)!.map((k) => r.groups.get(k)!);
    expect(nodes.map((g) => g.count)).toEqual([1, 2]);
    expect(r.order.get(nodes[1].key)).toEqual(['a', 'c']);
  });

  it('keeps number and string values with the same text apart', () => {
    const mixed: Row[] = [
      { id: 'a', qty: 1 },
      { id: 'b', qty: '1' },
    ];
    const m = buildRowModel(mixed, { rowKey: 'id' });
    const r = groupRows(m, sourceChildOrder(m), ['qty'], [{ field: 'qty' }]);
    expect(r.groups.size).toBe(2);
  });

  it('uses custom aggregate functions and group row values', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'team' },
      { field: 'qty', aggregate: (values) => values.join('+') },
    ];
    const r = groupRows(model, order, ['team'], cols);
    const red = groupList(r.groups).find((g) => g.value === 'red')!;
    expect(red.aggregates.qty).toBe('1+3');
  });

  it('keeps subtrees with their root rows and aggregates root rows only', () => {
    const tree: Array<Row & { parentId?: string }> = [
      { id: 'p', team: 'red', qty: 10 },
      { id: 'c', team: 'blue', qty: 5, parentId: 'p' },
      { id: 'q', team: 'red', qty: 1 },
    ];
    const m = buildRowModel(tree, { rowKey: 'id', parentIdField: 'parentId' });
    const r = groupRows(m, sourceChildOrder(m), ['team'], columns);
    expect(groupList(r.groups).map((g) => [g.value, g.count, g.aggregates.qty])).toEqual([
      ['red', 2, 11],
    ]);
    expect(r.order.get('p')).toEqual(['c']);
  });
});
