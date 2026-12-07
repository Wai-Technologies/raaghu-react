import { setGridFormatLocale } from './format';
import {
  compareComparable,
  formatCellValue,
  getCellValue,
  isEmptyValue,
  toComparable,
} from './values';
import type { GridColumn } from './types';

beforeEach(() => setGridFormatLocale('en-US'));
afterAll(() => setGridFormatLocale(undefined));

describe('getCellValue', () => {
  it('reads the field or uses valueGetter', () => {
    const row = { a: 1, b: 2 };
    expect(getCellValue({ field: 'a' }, row)).toBe(1);
    expect(getCellValue({ field: 'x', valueGetter: (r: typeof row) => r.a + r.b }, row)).toBe(3);
  });
});

describe('isEmptyValue', () => {
  it('flags null, undefined, blank text and NaN only', () => {
    for (const v of [null, undefined, '', '   ', Number.NaN]) expect(isEmptyValue(v)).toBe(true);
    for (const v of [0, false, 'a', new Date(), []]) expect(isEmptyValue(v)).toBe(false);
  });
});

describe('formatCellValue', () => {
  const row = {};

  it('prefers the column format function', () => {
    const col: GridColumn = { field: 'v', format: (v) => `<${String(v)}>` };
    expect(formatCellValue(col, null, row)).toBe('<null>');
  });

  it('renders nullish as empty text', () => {
    expect(formatCellValue({ field: 'v' }, null, row)).toBe('');
    expect(formatCellValue({ field: 'v' }, undefined, row)).toBe('');
  });

  it('formats numbers with numberFormat, else plain', () => {
    expect(formatCellValue({ field: 'v', numberFormat: 'N2' }, 1234.5, row)).toBe('1,234.50');
    expect(formatCellValue({ field: 'v' }, 1234.5, row)).toBe('1234.5');
  });

  it('formats dates and date strings with dateFormat', () => {
    const col: GridColumn = { field: 'v', dateFormat: { dateStyle: 'medium', timeZone: 'UTC' } };
    expect(formatCellValue(col, new Date(Date.UTC(2026, 2, 4, 12)), row)).toBe('Mar 4, 2026');
    expect(formatCellValue(col, '2026-03-04T12:00:00Z', row)).toBe('Mar 4, 2026');
  });

  it('falls back to text for unparsable dates', () => {
    const col: GridColumn = { field: 'v', dateFormat: { dateStyle: 'medium' } };
    expect(formatCellValue(col, 'soon', row)).toBe('soon');
    expect(formatCellValue(col, new Date(Number.NaN), row)).toBe('');
  });

  it('uses the locale date for Dates without dateFormat', () => {
    const d = new Date(2026, 2, 4);
    expect(formatCellValue({ field: 'v' }, d, row)).toBe(d.toLocaleDateString('en-US'));
    expect(formatCellValue({ field: 'v' }, new Date(Number.NaN), row)).toBe('');
  });

  it('stringifies everything else', () => {
    expect(formatCellValue({ field: 'v' }, true, row)).toBe('true');
    expect(formatCellValue({ field: 'v' }, 'x', row)).toBe('x');
  });
});

describe('toComparable', () => {
  it('maps empties to null', () => {
    expect(toComparable(null)).toBeNull();
    expect(toComparable('  ')).toBeNull();
    expect(toComparable(Number.NaN)).toBeNull();
  });

  it('maps dates, numbers and booleans to numbers', () => {
    const d = new Date(2026, 0, 1);
    expect(toComparable(d)).toBe(d.getTime());
    expect(toComparable(5)).toBe(5);
    expect(toComparable(true)).toBe(1);
    expect(toComparable(false)).toBe(0);
  });

  it('coerces text by column type', () => {
    expect(toComparable('12', 'number')).toBe(12);
    expect(toComparable('x', 'number')).toBeNull();
    expect(toComparable('2026-01-01T00:00:00Z', 'date')).toBe(Date.UTC(2026, 0, 1));
    expect(toComparable('x', 'date')).toBeNull();
    expect(toComparable('12')).toBe('12');
    expect(toComparable('12', 'string')).toBe('12');
    expect(toComparable({ toString: () => 'obj' })).toBe('obj');
  });
});

describe('compareComparable', () => {
  it('orders equal, null, number and text values', () => {
    expect(compareComparable(1, 1)).toBe(0);
    expect(compareComparable(null, null)).toBe(0);
    expect(compareComparable(null, 1)).toBe(1);
    expect(compareComparable(1, null)).toBe(-1);
    expect(compareComparable(1, 3)).toBe(-2);
    expect(compareComparable('a', 'b')).toBeLessThan(0);
    expect(compareComparable('a', 'A')).toBe(0);
    expect(compareComparable('item2', 'item10')).toBeLessThan(0);
    expect(compareComparable(2, '10')).toBeLessThan(0);
  });
});
