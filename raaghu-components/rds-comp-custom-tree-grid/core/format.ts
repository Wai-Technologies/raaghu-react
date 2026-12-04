/**
 * Column number / date formats (Syncfusion `format: 'N2' | 'C2' | 'P1'`). Formatters are cached
 * per column object — creating an Intl formatter per cell is expensive.
 */
import type { GridColumn, GridRowData } from './types';

let NUMBER_CACHE = new WeakMap<object, Intl.NumberFormat | null>();
let DATE_CACHE = new WeakMap<object, Intl.DateTimeFormat | null>();
let EXCEL_FMT_CACHE = new WeakMap<object, string | undefined>();
let locale: string | undefined;
let separators: { group: string; decimal: string } | null = null;
let dateOrder: Array<'year' | 'month' | 'day'> | null = null;

/** Locale for all grid number/date formatting (default: the browser's). */
export function setGridFormatLocale(next: string | undefined): void {
  if (next === locale) return;
  locale = next;
  // Formatters cached for the old locale must not be reused.
  NUMBER_CACHE = new WeakMap();
  DATE_CACHE = new WeakMap();
  EXCEL_FMT_CACHE = new WeakMap();
  separators = null;
  dateOrder = null;
}

/** Locale used for formatting and parsing (undefined = the browser's). */
export function getGridFormatLocale(): string | undefined {
  return locale;
}

function numberSeparators(): { group: string; decimal: string } {
  if (!separators) {
    const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
    separators = {
      group: parts.find((p) => p.type === 'group')?.value ?? ',',
      decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.',
    };
  }
  return separators;
}

/**
 * Parse number text the way the grid displays it in the current locale: group separators,
 * currency symbols and spaces are ignored, the locale's decimal mark is honoured and a trailing
 * "%" divides by 100 ("1.234,5" in de-DE → 1234.5, "$2,013.50" → 2013.5, "37%" → 0.37).
 * Returns null for empty text and NaN when the text is not a number.
 */
export function parseLocaleNumber(text: string): number | null {
  const t = text.trim();
  if (t === '') return null;
  const { group, decimal } = numberSeparators();
  const percent = t.endsWith('%');
  let s = t;
  // Group separators may be a (narrow) no-break space in some locales.
  for (const g of [group, ' ', ' ', ' ']) s = s.split(g).join('');
  if (decimal !== '.') s = s.split(decimal).join('.');
  // Drop currency symbols / codes ("$", "€", "EUR") and anything else that is not part of a number.
  s = s.replace(/[^0-9.+-]/g, '');
  if (!/^[+-]?\d*\.?\d+$|^[+-]?\d+\.?$/.test(s)) return NaN;
  const n = Number(s);
  if (!Number.isFinite(n)) return NaN;
  return percent ? n / 100 : n;
}

function localeDateOrder(): Array<'year' | 'month' | 'day'> {
  if (!dateOrder) {
    dateOrder = new Intl.DateTimeFormat(locale)
      .formatToParts(new Date(2001, 10, 22))
      .map((p) => p.type)
      .filter((t): t is 'year' | 'month' | 'day' => t === 'year' || t === 'month' || t === 'day');
    if (dateOrder.length !== 3) dateOrder = ['month', 'day', 'year'];
  }
  return dateOrder;
}

const localDate = (y: number, m: number, d: number): Date | null => {
  const date = new Date(y, m - 1, d);
  // Reject overflow such as 31 Feb.
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
    ? date
    : null;
};

/**
 * Parse date text as a local calendar date: "YYYY-MM-DD" (date inputs, ISO), full ISO
 * timestamps, the locale's numeric order ("22/11/2001" in en-GB, "11/22/2001" in en-US) and
 * month-name forms such as "Mar 4, 2026". Returns null when the text is not a date.
 */
export function parseLocaleDate(text: string): Date | null {
  const t = text.trim();
  if (t === '') return null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (iso) return localDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  if (/^\d{4}-\d{2}-\d{2}T/.test(t)) {
    const d = new Date(t);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const nums = t.match(/\d+/g);
  if (nums && nums.length === 3 && /^[\d\s./-]+$/.test(t)) {
    const order = localeDateOrder();
    const v: Record<string, number> = {};
    order.forEach((type, i) => (v[type] = Number(nums[i])));
    if (v.year < 100) v.year += 2000;
    return localDate(v.year, v.month, v.day);
  }
  // Month-name forms ("Mar 4, 2026"); keep only the calendar day.
  const d = new Date(t);
  return Number.isNaN(d.getTime())
    ? null
    : localDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

const TRUE_TEXT = new Set(['true', 'yes', 'y', '1', 'on']);
const FALSE_TEXT = new Set(['false', 'no', 'n', '0', 'off']);

/** Parse boolean text ("true"/"false", "yes"/"no", "1"/"0", "on"/"off"); null if it is neither. */
export function parseBooleanText(text: string): boolean | null {
  const t = text.trim().toLowerCase();
  if (TRUE_TEXT.has(t)) return true;
  if (FALSE_TEXT.has(t)) return false;
  return null;
}

/** `'N2'` → 2 decimals, `'C2:EUR'` → euro currency, `'P1'` → percent with 1 decimal. */
export function parseNumberFormat(
  spec: string | Intl.NumberFormatOptions
): Intl.NumberFormatOptions {
  if (typeof spec !== 'string') return spec;
  const m = /^([NCP])(\d*)(?::([A-Z]{3}))?$/i.exec(spec.trim());
  if (!m) return {};
  const digits = m[2] === '' ? undefined : Number(m[2]);
  const frac =
    digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits };
  switch (m[1].toUpperCase()) {
    case 'C':
      return { style: 'currency', currency: (m[3] ?? 'USD').toUpperCase(), ...frac };
    case 'P':
      return { style: 'percent', ...frac };
    default:
      return frac;
  }
}

export function getNumberFormatter<T extends GridRowData>(
  column: GridColumn<T>
): Intl.NumberFormat | null {
  if (!column.numberFormat) return null;
  let f = NUMBER_CACHE.get(column);
  if (f === undefined) {
    try {
      f = new Intl.NumberFormat(locale, parseNumberFormat(column.numberFormat));
    } catch {
      f = null;
    }
    NUMBER_CACHE.set(column, f);
  }
  return f;
}

export function getDateFormatter<T extends GridRowData>(
  column: GridColumn<T>
): Intl.DateTimeFormat | null {
  if (!column.dateFormat) return null;
  let f = DATE_CACHE.get(column);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat(locale, column.dateFormat);
    } catch {
      f = null;
    }
    DATE_CACHE.set(column, f);
  }
  return f;
}

let plainAggregate: Intl.NumberFormat | null = null;
let plainAggregateLocale: string | undefined;

/**
 * Text for an aggregate value (group rows, child-summary rows, footer, exports). Uses the
 * column's `numberFormat` so a currency column totals as currency; `count` stays a plain number.
 */
export function formatAggregate<T extends GridRowData>(
  column: GridColumn<T>,
  value: unknown,
  aggregate: unknown = column.aggregate
): string {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'number') return String(value);
  if (aggregate !== 'count') {
    const nf = getNumberFormatter(column);
    if (nf) return nf.format(value);
  }
  if (!plainAggregate || plainAggregateLocale !== locale) {
    plainAggregate = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
    plainAggregateLocale = locale;
  }
  return plainAggregate.format(value);
}

/** Excel number format for a column (keeps numbers numeric in the sheet). Cached per column. */
export function excelNumFmt<T extends GridRowData>(column: GridColumn<T>): string | undefined {
  if (EXCEL_FMT_CACHE.has(column)) return EXCEL_FMT_CACHE.get(column);
  const fmt = computeExcelNumFmt(column);
  EXCEL_FMT_CACHE.set(column, fmt);
  return fmt;
}

function computeExcelNumFmt<T extends GridRowData>(column: GridColumn<T>): string | undefined {
  if (!column.numberFormat) return column.type === 'date' ? 'yyyy-mm-dd' : undefined;
  const o = parseNumberFormat(column.numberFormat);
  const d = o.maximumFractionDigits ?? (o.style === 'currency' ? 2 : o.style === 'percent' ? 0 : 2);
  const dec = d > 0 ? `.${'0'.repeat(d)}` : '';
  if (o.style === 'percent') return `0${dec}%`;
  if (o.style === 'currency') {
    const symbol =
      new Intl.NumberFormat('en', { style: 'currency', currency: o.currency ?? 'USD' })
        .formatToParts(0)
        .find((p) => p.type === 'currency')?.value ?? '$';
    return `"${symbol}"#,##0${dec}`;
  }
  return `#,##0${dec}`;
}
