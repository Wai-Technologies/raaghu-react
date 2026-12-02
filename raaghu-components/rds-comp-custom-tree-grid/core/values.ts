import { getDateFormatter, getGridFormatLocale, getNumberFormatter } from './format';
import type { GridColumn, GridRowData } from './types';

export function getCellValue<T extends GridRowData>(column: GridColumn<T>, row: T): unknown {
  if (column.valueGetter) return column.valueGetter(row);
  return (row as Record<string, unknown>)[column.field];
}

export function isEmptyValue(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (typeof value === 'string' && value.trim() === '') ||
    (typeof value === 'number' && Number.isNaN(value))
  );
}

export function formatCellValue<T extends GridRowData>(
  column: GridColumn<T>,
  value: unknown,
  row: T
): string {
  if (column.format) return column.format(value, row);
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    const nf = getNumberFormatter(column);
    if (nf) return nf.format(value);
  }
  if (column.dateFormat && (value instanceof Date || typeof value === 'string')) {
    const d = value instanceof Date ? value : new Date(value);
    const df = getDateFormatter(column);
    if (df && !Number.isNaN(d.getTime())) return df.format(d);
  }
  // Same locale as parsing (parseLocaleDate), so a copied date pastes back to the same day.
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? '' : value.toLocaleDateString(getGridFormatLocale());
  return String(value);
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Coerce to a comparable primitive. Dates → epoch ms; numeric strings stay strings unless typed. */
export function toComparable(value: unknown, type?: GridColumn['type']): number | string | null {
  if (isEmptyValue(value)) return null;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (type === 'number') {
    const n = Number(value);
    return Number.isNaN(n) ? null : n;
  }
  if (type === 'date') {
    const t = new Date(value as string).getTime();
    return Number.isNaN(t) ? null : t;
  }
  return String(value);
}

/** Total order; empty values sort last in ascending order. */
export function compareComparable(a: number | string | null, b: number | string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}
