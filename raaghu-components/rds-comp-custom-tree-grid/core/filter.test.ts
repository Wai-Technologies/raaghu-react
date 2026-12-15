import { setGridFormatLocale } from './format';
import {
  buildColumnPredicate,
  buildRowPredicate,
  filterRowModel,
  isFilterActive,
} from './filter';
import { buildRowModel } from './row-model';
import type { ColumnFilter, FilterOperator, GridColumn } from './types';

interface Row {
  id: string;
  name?: string | null;
  qty?: number | string | null;
  due?: unknown;
  parentId?: string | null;
}

beforeEach(() => setGridFormatLocale('en-US'));
afterAll(() => setGridFormatLocale(undefined));

const nameCol: GridColumn<Row> = { field: 'name', type: 'string' };
const qtyCol: GridColumn<Row> = { field: 'qty', type: 'number' };
const dueCol: GridColumn<Row> = { field: 'due', type: 'date' };

const pass = (
  op: FilterOperator,
  value: unknown,
  row: Partial<Row>,
  column: GridColumn<Row> | undefined,
  field: string,
  value2?: unknown
) => buildColumnPredicate<Row>({ field, operator: op, value, value2 }, column)({ id: 'x', ...row });

describe('isFilterActive', () => {
  it('is false without columns or search text', () => {
    expect(isFilterActive(null)).toBe(false);
    expect(isFilterActive(undefined)).toBe(false);
    expect(isFilterActive({ columns: [] })).toBe(false);
    expect(isFilterActive({ columns: [], search: '   ' })).toBe(false);
  });

  it('is true with a column filter or search text', () => {
    expect(isFilterActive({ columns: [{ field: 'a', operator: 'isEmpty' }] })).toBe(true);
    expect(isFilterActive({ columns: [], search: 'x' })).toBe(true);
  });
});

describe('text operators', () => {
  it('match case-insensitively', () => {
    expect(pass('contains', 'LPH', { name: 'Alpha' }, nameCol, 'name')).toBe(true);
    expect(pass('contains', 'zz', { name: 'Alpha' }, nameCol, 'name')).toBe(false);
    expect(pass('notContains', 'zz', { name: 'Alpha' }, nameCol, 'name')).toBe(true);
    expect(pass('notContains', 'alp', { name: 'Alpha' }, nameCol, 'name')).toBe(false);
    expect(pass('startsWith', 'AL', { name: 'Alpha' }, nameCol, 'name')).toBe(true);
    expect(pass('startsWith', 'ph', { name: 'Alpha' }, nameCol, 'name')).toBe(false);
    expect(pass('endsWith', 'HA', { name: 'Alpha' }, nameCol, 'name')).toBe(true);
    expect(pass('endsWith', 'al', { name: 'Alpha' }, nameCol, 'name')).toBe(false);
  });

  it('treat missing values as empty text and dates as ISO text', () => {
    expect(pass('contains', '', { name: null }, nameCol, 'name')).toBe(true);
    expect(pass('contains', 'a', { name: undefined }, nameCol, 'name')).toBe(false);
    expect(pass('contains', '2026-03', { due: new Date(Date.UTC(2026, 2, 4)) }, undefined, 'due')).toBe(
      true
    );
  });

  it('read the row field when no column is given', () => {
    expect(pass('contains', 'alp', { name: 'Alpha' }, undefined, 'name')).toBe(true);
  });
});

describe('isEmpty / isNotEmpty', () => {
  it('use the empty value rules', () => {
    for (const v of [null, undefined, '', '  ']) {
      expect(pass('isEmpty', undefined, { name: v }, nameCol, 'name')).toBe(true);
      expect(pass('isNotEmpty', undefined, { name: v }, nameCol, 'name')).toBe(false);
    }
    expect(pass('isEmpty', undefined, { name: 'a' }, nameCol, 'name')).toBe(false);
    expect(pass('isNotEmpty', undefined, { qty: 0 }, qtyCol, 'qty')).toBe(true);
  });
});

describe('in / notIn', () => {
  it('compare lowercased text against an array or a single value', () => {
    expect(pass('in', ['ALPHA', 'beta'], { name: 'alpha' }, nameCol, 'name')).toBe(true);
    expect(pass('in', ['beta'], { name: 'alpha' }, nameCol, 'name')).toBe(false);
    expect(pass('in', 'alpha', { name: 'Alpha' }, nameCol, 'name')).toBe(true);
    expect(pass('notIn', ['beta'], { name: 'alpha' }, nameCol, 'name')).toBe(true);
    expect(pass('notIn', ['Alpha'], { name: 'alpha' }, nameCol, 'name')).toBe(false);
    expect(pass('in', [1, 2], { qty: 2 }, qtyCol, 'qty')).toBe(true);
    expect(pass('in', [''], { name: null }, nameCol, 'name')).toBe(true);
  });
});

describe('number operators', () => {
  it('equals / notEquals', () => {
    expect(pass('equals', 5, { qty: 5 }, qtyCol, 'qty')).toBe(true);
    expect(pass('equals', '5', { qty: 5 }, qtyCol, 'qty')).toBe(true);
    expect(pass('equals', 5, { qty: 6 }, qtyCol, 'qty')).toBe(false);
    expect(pass('notEquals', 5, { qty: 6 }, qtyCol, 'qty')).toBe(true);
    expect(pass('notEquals', 5, { qty: 5 }, qtyCol, 'qty')).toBe(false);
    expect(pass('notEquals', 5, { qty: null }, qtyCol, 'qty')).toBe(true);
    expect(pass('equals', null, { qty: null }, qtyCol, 'qty')).toBe(true);
  });

  it('gt / gte / lt / lte', () => {
    expect(pass('gt', 5, { qty: 6 }, qtyCol, 'qty')).toBe(true);
    expect(pass('gt', 5, { qty: 5 }, qtyCol, 'qty')).toBe(false);
    expect(pass('gte', 5, { qty: 5 }, qtyCol, 'qty')).toBe(true);
    expect(pass('gte', 5, { qty: 4 }, qtyCol, 'qty')).toBe(false);
    expect(pass('lt', 5, { qty: 4 }, qtyCol, 'qty')).toBe(true);
    expect(pass('lt', 5, { qty: 5 }, qtyCol, 'qty')).toBe(false);
    expect(pass('lte', 5, { qty: 5 }, qtyCol, 'qty')).toBe(true);
    expect(pass('lte', 5, { qty: 6 }, qtyCol, 'qty')).toBe(false);
  });

  it('never match empty cells or empty targets with a comparison', () => {
    expect(pass('gt', 5, { qty: null }, qtyCol, 'qty')).toBe(false);
    expect(pass('lt', 5, { qty: '' }, qtyCol, 'qty')).toBe(false);
    for (const op of ['gt', 'gte', 'lt', 'lte'] as const) {
      expect(pass(op, null, { qty: 5 }, qtyCol, 'qty')).toBe(false);
    }
    expect(pass('between', null, { qty: 5 }, qtyCol, 'qty', 9)).toBe(false);
    expect(pass('between', 1, { qty: 5 }, qtyCol, 'qty', null)).toBe(false);
  });

  it('between is inclusive', () => {
    expect(pass('between', 1, { qty: 1 }, qtyCol, 'qty', 9)).toBe(true);
    expect(pass('between', 1, { qty: 9 }, qtyCol, 'qty', 9)).toBe(true);
    expect(pass('between', 1, { qty: 10 }, qtyCol, 'qty', 9)).toBe(false);
    expect(pass('between', 1, { qty: 0 }, qtyCol, 'qty', 9)).toBe(false);
  });

  it('parses numeric strings on number columns', () => {
    expect(pass('gt', '5', { qty: '7' }, qtyCol, 'qty')).toBe(true);
  });

  it('is permissive for an unknown operator', () => {
    expect(pass('bogus' as FilterOperator, 1, { qty: 5 }, qtyCol, 'qty')).toBe(true);
  });
});

describe('string comparisons without a column type', () => {
  it('equals ignores case, notEquals mirrors it', () => {
    expect(pass('equals', 'ALPHA', { name: 'alpha' }, undefined, 'name')).toBe(true);
    expect(pass('equals', 'beta', { name: 'alpha' }, undefined, 'name')).toBe(false);
    expect(pass('notEquals', 'ALPHA', { name: 'alpha' }, undefined, 'name')).toBe(false);
    expect(pass('notEquals', 'beta', { name: 'alpha' }, undefined, 'name')).toBe(true);
  });

  it('orders text for gt / lt', () => {
    expect(pass('gt', 'b', { name: 'c' }, undefined, 'name')).toBe(true);
    expect(pass('lt', 'b', { name: 'a' }, undefined, 'name')).toBe(true);
  });
});

describe('date operators', () => {
  const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h);

  it('compare whole local days', () => {
    expect(pass('equals', '2026-01-05', { due: at(2026, 1, 5, 23) }, dueCol, 'due')).toBe(true);
    expect(pass('equals', at(2026, 1, 5, 3), { due: '2026-01-05' }, dueCol, 'due')).toBe(true);
    expect(pass('equals', '2026-01-05', { due: '2026-01-06' }, dueCol, 'due')).toBe(false);
    expect(pass('equals', '2026-01-05', { due: null }, dueCol, 'due')).toBe(false);
  });

  it('accepts epoch numbers and locale text', () => {
    expect(pass('equals', '2026-01-05', { due: at(2026, 1, 5, 9).getTime() }, dueCol, 'due')).toBe(
      true
    );
    expect(pass('equals', '1/5/2026', { due: '2026-01-05' }, dueCol, 'due')).toBe(true);
  });

  it('notEquals keeps empty and unparsable cells', () => {
    expect(pass('notEquals', '2026-01-05', { due: '2026-01-06' }, dueCol, 'due')).toBe(true);
    expect(pass('notEquals', '2026-01-05', { due: '2026-01-05' }, dueCol, 'due')).toBe(false);
    expect(pass('notEquals', '2026-01-05', { due: null }, dueCol, 'due')).toBe(true);
    expect(pass('notEquals', '2026-01-05', { due: 'garbage' }, dueCol, 'due')).toBe(true);
  });

  it('gt / gte / lt / lte', () => {
    expect(pass('gt', '2026-01-05', { due: '2026-01-06' }, dueCol, 'due')).toBe(true);
    expect(pass('gt', '2026-01-05', { due: '2026-01-05' }, dueCol, 'due')).toBe(false);
    expect(pass('gte', '2026-01-05', { due: '2026-01-05' }, dueCol, 'due')).toBe(true);
    expect(pass('lt', '2026-01-05', { due: '2025-12-31' }, dueCol, 'due')).toBe(true);
    expect(pass('lt', '2026-01-05', { due: '2026-01-05' }, dueCol, 'due')).toBe(false);
    expect(pass('lte', '2026-01-05', { due: '2026-01-05' }, dueCol, 'due')).toBe(true);
    expect(pass('gt', 'garbage', { due: '2026-01-06' }, dueCol, 'due')).toBe(false);
    expect(pass('lte', '2026-01-05', { due: null }, dueCol, 'due')).toBe(false);
  });

  it('between includes both end days', () => {
    expect(pass('between', '2026-01-01', { due: at(2026, 1, 5, 22) }, dueCol, 'due', '2026-01-05')).toBe(
      true
    );
    expect(pass('between', '2026-01-01', { due: '2026-01-06' }, dueCol, 'due', '2026-01-05')).toBe(
      false
    );
    expect(pass('between', '2026-01-01', { due: '2026-01-03' }, dueCol, 'due', null)).toBe(false);
    expect(pass('between', '2026-01-01', { due: null }, dueCol, 'due', '2026-01-05')).toBe(false);
  });

  it('is permissive for an unknown operator', () => {
    expect(pass('bogus' as FilterOperator, '2026-01-05', { due: null }, dueCol, 'due')).toBe(true);
  });

  it('still supports text operators on a date column', () => {
    expect(pass('isEmpty', undefined, { due: null }, dueCol, 'due')).toBe(true);
  });
});

describe('buildRowPredicate', () => {
  const columns: GridColumn<Row>[] = [
    { field: 'name', type: 'string' },
    { field: 'qty', type: 'number', format: (v) => `${String(v)} pcs` },
    { field: 'due', type: 'date', searchable: true, format: (v) => String(v) },
    { field: 'id' },
  ];

  it('ANDs column predicates', () => {
    const p = buildRowPredicate<Row>(
      {
        columns: [
          { field: 'name', operator: 'contains', value: 'a' },
          { field: 'qty', operator: 'gt', value: 1 },
        ],
      },
      columns
    );
    expect(p({ id: '1', name: 'alpha', qty: 2 })).toBe(true);
    expect(p({ id: '2', name: 'alpha', qty: 1 })).toBe(false);
    expect(p({ id: '3', name: 'zzz', qty: 5 })).toBe(false);
  });

  it('ignores filters for unknown columns by reading the raw field', () => {
    const p = buildRowPredicate<Row>(
      { columns: [{ field: 'name', operator: 'equals', value: 'Beta' }] },
      []
    );
    expect(p({ id: '1', name: 'beta' })).toBe(true);
  });

  it('searches formatted text of string, untyped and searchable columns only', () => {
    const p = buildRowPredicate<Row>({ columns: [], search: '  ALP ' }, columns);
    expect(p({ id: '1', name: 'Alpha' })).toBe(true);
    expect(p({ id: 'alp-1', name: 'Zed' })).toBe(true);
    expect(p({ id: '2', name: 'Zed', due: 'alpine' })).toBe(true);
    expect(p({ id: '3', name: 'Zed', qty: 5 })).toBe(false);
    const q = buildRowPredicate<Row>({ columns: [], search: 'pcs' }, columns);
    expect(q({ id: '1', name: 'x', qty: 5 })).toBe(false);
  });

  it('combines search with column filters', () => {
    const p = buildRowPredicate<Row>(
      { columns: [{ field: 'qty', operator: 'gt', value: 1 }], search: 'alp' },
      columns
    );
    expect(p({ id: '1', name: 'Alpha', qty: 2 })).toBe(true);
    expect(p({ id: '1', name: 'Alpha', qty: 0 })).toBe(false);
    expect(p({ id: '1', name: 'Beta', qty: 2 })).toBe(false);
  });

  it('accepts everything without filters', () => {
    expect(buildRowPredicate<Row>({ columns: [] }, columns)({ id: '1' })).toBe(true);
  });

  it('honours searchable: false', () => {
    const p = buildRowPredicate<Row>(
      { columns: [], search: 'alp' },
      [{ field: 'name', searchable: false }]
    );
    expect(p({ id: '1', name: 'alpha' })).toBe(false);
  });
});

describe('filterRowModel', () => {
  const rows: Row[] = [
    { id: 'a', name: 'root a', parentId: null },
    { id: 'a1', name: 'alpha child', parentId: 'a' },
    { id: 'a1x', name: 'deep', parentId: 'a1' },
    { id: 'a2', name: 'other', parentId: 'a' },
    { id: 'b', name: 'root b', parentId: null },
    { id: 'b1', name: 'alpha two', parentId: 'b' },
  ];
  const tree = buildRowModel(rows, { rowKey: 'id', parentIdField: 'parentId' });
  const columns: GridColumn<Row>[] = [{ field: 'name' }];
  const filter = { columns: [{ field: 'name', operator: 'contains', value: 'alpha' }] as ColumnFilter[] };
  const sorted = (s: Set<string>) => [...s].sort();

  it('returns null when no filter is active', () => {
    expect(filterRowModel(tree, null, columns)).toBeNull();
    expect(filterRowModel(tree, undefined, columns)).toBeNull();
    expect(filterRowModel(tree, { columns: [] }, columns)).toBeNull();
  });

  it('keeps matches and their ancestors by default', () => {
    const r = filterRowModel(tree, filter, columns)!;
    expect(sorted(r.matched)).toEqual(['a1', 'b1']);
    expect(sorted(r.included)).toEqual(['a', 'a1', 'b', 'b1']);
  });

  it('adds whole subtrees of matches in ancestorsAndDescendants mode', () => {
    const r = filterRowModel(tree, filter, columns, 'ancestorsAndDescendants')!;
    expect(sorted(r.included)).toEqual(['a', 'a1', 'a1x', 'b', 'b1']);
    expect(sorted(r.matched)).toEqual(['a1', 'b1']);
  });

  it('walks overlapping matched subtrees once', () => {
    const f = { columns: [{ field: 'name', operator: 'contains', value: 'a' }] as ColumnFilter[] };
    const r = filterRowModel(tree, f, columns, 'ancestorsAndDescendants')!;
    expect(sorted(r.included)).toEqual(['a', 'a1', 'a1x', 'a2', 'b', 'b1']);
  });

  it('shows only matches in none mode', () => {
    const r = filterRowModel(tree, filter, columns, 'none')!;
    expect(sorted(r.included)).toEqual(['a1', 'b1']);
  });

  it('adds no context rows for flat data', () => {
    const flatModel = buildRowModel(rows, { rowKey: 'id' });
    const r = filterRowModel(flatModel, filter, columns)!;
    expect(sorted(r.included)).toEqual(['a1', 'b1']);
  });

  it('adds a shared ancestor once', () => {
    const f = { columns: [{ field: 'name', operator: 'contains', value: 'a' }] as ColumnFilter[] };
    const r = filterRowModel(tree, f, columns)!;
    expect(sorted(r.included)).toEqual(['a', 'a1', 'b', 'b1']);
  });
});
