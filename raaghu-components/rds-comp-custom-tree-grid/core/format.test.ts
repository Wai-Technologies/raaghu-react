import {
  excelNumFmt,
  formatAggregate,
  getDateFormatter,
  getGridFormatLocale,
  getNumberFormatter,
  parseBooleanText,
  parseLocaleDate,
  parseLocaleNumber,
  parseNumberFormat,
  setGridFormatLocale,
} from './format';
import type { GridColumn } from './types';

beforeEach(() => setGridFormatLocale('en-US'));
afterAll(() => setGridFormatLocale(undefined));

describe('grid format locale', () => {
  it('stores the locale and ignores a repeated value', () => {
    setGridFormatLocale('de-DE');
    expect(getGridFormatLocale()).toBe('de-DE');
    setGridFormatLocale('de-DE');
    expect(getGridFormatLocale()).toBe('de-DE');
    setGridFormatLocale(undefined);
    expect(getGridFormatLocale()).toBeUndefined();
  });

  it('drops cached formatters when the locale changes', () => {
    const col: GridColumn = { field: 'v', numberFormat: 'N2' };
    const us = getNumberFormatter(col)!;
    expect(us.format(1234.5)).toBe('1,234.50');
    setGridFormatLocale('de-DE');
    const de = getNumberFormatter(col)!;
    expect(de).not.toBe(us);
    expect(de.format(1234.5)).toBe('1.234,50');
  });
});

describe('parseLocaleNumber', () => {
  it('parses plain, grouped, signed and currency text', () => {
    expect(parseLocaleNumber('1,234.5')).toBe(1234.5);
    expect(parseLocaleNumber('$2,013.50')).toBe(2013.5);
    expect(parseLocaleNumber('-5')).toBe(-5);
    expect(parseLocaleNumber('+7')).toBe(7);
    expect(parseLocaleNumber('5.')).toBe(5);
    expect(parseLocaleNumber('.5')).toBe(0.5);
    expect(parseLocaleNumber('1 000')).toBe(1000);
    expect(parseLocaleNumber('EUR 12')).toBe(12);
  });

  it('divides a trailing percent by 100', () => {
    expect(parseLocaleNumber('37%')).toBeCloseTo(0.37);
  });

  it('returns null for empty text and NaN for non numbers', () => {
    expect(parseLocaleNumber('')).toBeNull();
    expect(parseLocaleNumber('   ')).toBeNull();
    expect(parseLocaleNumber('abc')).toBeNaN();
    expect(parseLocaleNumber('1.2.3')).toBeNaN();
    expect(parseLocaleNumber('--1')).toBeNaN();
  });

  it('honours the locale decimal mark', () => {
    setGridFormatLocale('de-DE');
    expect(parseLocaleNumber('1.234,5')).toBe(1234.5);
    expect(parseLocaleNumber('12,5%')).toBeCloseTo(0.125);
  });
});

describe('parseLocaleDate', () => {
  const ymd = (d: Date | null) => d && [d.getFullYear(), d.getMonth() + 1, d.getDate()];

  it('parses ISO dates as local calendar days', () => {
    expect(ymd(parseLocaleDate('2026-03-04'))).toEqual([2026, 3, 4]);
    expect(ymd(parseLocaleDate(' 2026-3-4 '))).toEqual([2026, 3, 4]);
  });

  it('rejects overflowing and empty dates', () => {
    expect(parseLocaleDate('2026-02-31')).toBeNull();
    expect(parseLocaleDate('2026-13-01')).toBeNull();
    expect(parseLocaleDate('')).toBeNull();
    expect(parseLocaleDate('   ')).toBeNull();
    expect(parseLocaleDate('not a date')).toBeNull();
  });

  it('parses ISO timestamps', () => {
    expect(parseLocaleDate('2026-03-04T10:00:00Z')?.getTime()).toBe(
      new Date('2026-03-04T10:00:00Z').getTime()
    );
    expect(parseLocaleDate('2026-99-99T00:00:00')).toBeNull();
  });

  it('follows the locale numeric order', () => {
    expect(ymd(parseLocaleDate('11/22/2001'))).toEqual([2001, 11, 22]);
    setGridFormatLocale('en-GB');
    expect(ymd(parseLocaleDate('22/11/2001'))).toEqual([2001, 11, 22]);
    expect(ymd(parseLocaleDate('22.11.01'))).toEqual([2001, 11, 22]);
  });

  it('parses month name forms and keeps the calendar day', () => {
    expect(ymd(parseLocaleDate('Mar 4, 2026'))).toEqual([2026, 3, 4]);
  });
});

describe('parseBooleanText', () => {
  it('maps common words and numbers', () => {
    for (const t of ['true', 'YES', ' y ', '1', 'On']) expect(parseBooleanText(t)).toBe(true);
    for (const t of ['false', 'No', 'n', '0', 'OFF']) expect(parseBooleanText(t)).toBe(false);
    expect(parseBooleanText('maybe')).toBeNull();
    expect(parseBooleanText('')).toBeNull();
  });
});

describe('parseNumberFormat', () => {
  it('reads Syncfusion style specs', () => {
    expect(parseNumberFormat('N2')).toEqual({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
    expect(parseNumberFormat('n')).toEqual({});
    expect(parseNumberFormat('C2')).toEqual({
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    expect(parseNumberFormat('C0:eur')).toMatchObject({ style: 'currency', currency: 'EUR' });
    expect(parseNumberFormat('P1')).toEqual({
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    expect(parseNumberFormat('P')).toEqual({ style: 'percent' });
  });

  it('returns options untouched and ignores unknown specs', () => {
    const o = { style: 'percent' } as const;
    expect(parseNumberFormat(o)).toBe(o);
    expect(parseNumberFormat('bogus')).toEqual({});
  });
});

describe('formatters', () => {
  it('returns null without a format and caches per column', () => {
    expect(getNumberFormatter({ field: 'v' })).toBeNull();
    expect(getDateFormatter({ field: 'v' })).toBeNull();
    const col: GridColumn = { field: 'v', numberFormat: 'P0', dateFormat: { dateStyle: 'short' } };
    expect(getNumberFormatter(col)).toBe(getNumberFormatter(col));
    expect(getDateFormatter(col)).toBe(getDateFormatter(col));
    expect(getNumberFormatter(col)!.format(0.5)).toBe('50%');
  });

  it('returns null for options Intl rejects', () => {
    const bad: GridColumn = {
      field: 'v',
      numberFormat: { style: 'currency' },
      dateFormat: { timeZone: 'Not/AZone' },
    };
    expect(getNumberFormatter(bad)).toBeNull();
    expect(getNumberFormatter(bad)).toBeNull();
    expect(getDateFormatter(bad)).toBeNull();
    expect(getDateFormatter(bad)).toBeNull();
  });
});

describe('formatAggregate', () => {
  it('formats nullish, text and numbers', () => {
    const col: GridColumn = { field: 'v', numberFormat: 'C2', aggregate: 'sum' };
    expect(formatAggregate(col, null)).toBe('');
    expect(formatAggregate(col, undefined)).toBe('');
    expect(formatAggregate(col, 'abc')).toBe('abc');
    expect(formatAggregate(col, 1234.5)).toBe('$1,234.50');
  });

  it('keeps count plain and rounds unformatted numbers to 2 decimals', () => {
    const col: GridColumn = { field: 'v', numberFormat: 'C2', aggregate: 'count' };
    expect(formatAggregate(col, 1234)).toBe('1,234');
    expect(formatAggregate({ field: 'v' }, 1.23456)).toBe('1.23');
    expect(formatAggregate({ field: 'v', numberFormat: 'C2' }, 5, 'count')).toBe('5');
  });

  it('follows the locale', () => {
    expect(formatAggregate({ field: 'v' }, 1234.5)).toBe('1,234.5');
    setGridFormatLocale('de-DE');
    expect(formatAggregate({ field: 'v' }, 1234.5)).toBe('1.234,5');
  });
});

describe('excelNumFmt', () => {
  it('has no format without numberFormat, except dates', () => {
    expect(excelNumFmt({ field: 'v' })).toBeUndefined();
    expect(excelNumFmt({ field: 'v', type: 'date' })).toBe('yyyy-mm-dd');
  });

  it('maps number, percent and currency formats', () => {
    expect(excelNumFmt({ field: 'v', numberFormat: 'N2' })).toBe('#,##0.00');
    expect(excelNumFmt({ field: 'v', numberFormat: 'N0' })).toBe('#,##0');
    expect(excelNumFmt({ field: 'v', numberFormat: 'N' })).toBe('#,##0.00');
    expect(excelNumFmt({ field: 'v', numberFormat: 'P1' })).toBe('0.0%');
    expect(excelNumFmt({ field: 'v', numberFormat: 'P' })).toBe('0%');
    expect(excelNumFmt({ field: 'v', numberFormat: 'C' })).toBe('"$"#,##0.00');
    expect(excelNumFmt({ field: 'v', numberFormat: 'C0:EUR' })).toBe('"€"#,##0');
    expect(excelNumFmt({ field: 'v', numberFormat: { style: 'currency', currency: 'GBP' } })).toBe(
      '"£"#,##0.00'
    );
  });

  it('caches per column', () => {
    const col: GridColumn = { field: 'v', numberFormat: 'N1' };
    expect(excelNumFmt(col)).toBe('#,##0.0');
    expect(excelNumFmt(col)).toBe('#,##0.0');
  });
});
