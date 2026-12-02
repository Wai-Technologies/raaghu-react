/** Editing rules (framework-free): editability, editor type, parsing, validation, row update. */
import { parseBooleanText, parseLocaleDate, parseLocaleNumber } from './format';
import { getCellValue, isEmptyValue } from './values';
import type { EditType, GridColumn, GridRowData } from './types';

export function isColumnEditable<T extends GridRowData>(column: GridColumn<T>, row: T): boolean {
  const flag = column.allowEditing;
  if (typeof flag === 'function') return flag(row);
  return flag !== false && column.visible !== false;
}

export function resolveEditType<T extends GridRowData>(column: GridColumn<T>): EditType {
  if (column.editType) return column.editType;
  if (column.editOptions) return 'select';
  switch (column.type) {
    case 'number':
      return 'number';
    case 'date':
      return 'date';
    case 'boolean':
      return 'boolean';
    default:
      return 'text';
  }
}

const pad2 = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/**
 * Convert editor or pasted input into the stored value. Text is parsed the way the grid
 * displays it in the current locale (`setGridFormatLocale`), so a copied cell pastes back to the
 * same value. Unparsable text is kept as-is so validation can flag it instead of storing a guess.
 * - number: '' → null; "1.234,5" (de-DE) → 1234.5; "$2,013.50" → 2013.5; "37%" → 0.37
 * - boolean: true/false, yes/no, 1/0, on/off
 * - date: local calendar dates; keeps the original's shape (Date, "YYYY-MM-DD" or ISO timestamp)
 */
export function parseEditorValue(type: EditType, raw: unknown, original?: unknown): unknown {
  if (type === 'number') {
    if (raw === '' || raw === null || raw === undefined) return null;
    if (typeof raw === 'number') return raw;
    const n = parseLocaleNumber(String(raw));
    return n === null ? null : Number.isFinite(n) ? n : raw;
  }
  if (type === 'boolean') {
    if (typeof raw === 'boolean') return raw;
    if (raw === null || raw === undefined || raw === '') return false;
    if (typeof raw === 'number') return raw !== 0;
    const b = parseBooleanText(String(raw));
    return b === null ? raw : b;
  }
  if (type === 'date') {
    if (raw === '' || raw === null || raw === undefined) return null;
    if (raw instanceof Date) return raw;
    const date = parseLocaleDate(String(raw));
    if (!date) return raw;
    if (original instanceof Date) return date;
    // String date columns (and new rows) keep the string shape: an ISO timestamp when the
    // existing value is one, otherwise "YYYY-MM-DD".
    return typeof original === 'string' && original.length > 10 ? date.toISOString() : isoDay(date);
  }
  return raw;
}

/** Parse every draft field with its column's editor type. */
export function parseDraft<T extends GridRowData>(
  columns: readonly GridColumn<T>[],
  row: T,
  draft: Readonly<Record<string, unknown>>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const col of columns) {
    if (!(col.field in draft)) continue;
    out[col.field] = col.editor
      ? draft[col.field]
      : parseEditorValue(resolveEditType(col), draft[col.field], getCellValue(col, row));
  }
  // Fields without a column (written by a custom editor via `ctx.setField`) pass through as is.
  for (const field of extraFields(columns, draft)) out[field] = draft[field];
  return out;
}

/** Draft keys that are not a column field (e.g. a hidden "Actual" a Plan editor also sets). */
function extraFields<T extends GridRowData>(
  columns: readonly GridColumn<T>[],
  draft: Readonly<Record<string, unknown>>
): string[] {
  const keys = Object.keys(draft);
  if (!keys.length) return keys;
  const known = new Set(columns.map((c) => c.field));
  return keys.filter((k) => !known.has(k));
}

/** Value shown in an editor input. */
export function toEditorInput(type: EditType, value: unknown): string | boolean {
  if (type === 'boolean') return Boolean(value);
  if (value === null || value === undefined) return '';
  if (type === 'date') {
    const d = value instanceof Date ? value : new Date(String(value));
    if (!Number.isNaN(d.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
  }
  return String(value);
}

/** Built-in validation messages (translatable through the grid's `localeText`). */
export interface ValidationMessages {
  required: (column: string) => string;
  enterNumber: string;
  enterDate?: string;
  enterBoolean?: string;
}

const DEFAULT_MESSAGES: Required<ValidationMessages> = {
  required: (column) => `${column} is required`,
  enterNumber: 'Enter a number',
  enterDate: 'Enter a valid date',
  enterBoolean: 'Enter yes or no',
};

export function validateValue<T extends GridRowData>(
  column: GridColumn<T>,
  value: unknown,
  row: T,
  messages: ValidationMessages = DEFAULT_MESSAGES
): string | undefined {
  if (column.required && isEmptyValue(value)) {
    return messages.required(
      column.headerLabel ??
        (typeof column.headerText === 'string' ? column.headerText : column.field)
    );
  }
  const type = resolveEditType(column);
  if (!isEmptyValue(value)) {
    if (type === 'number' && typeof value !== 'number') return messages.enterNumber;
    if (type === 'boolean' && typeof value !== 'boolean')
      return messages.enterBoolean ?? DEFAULT_MESSAGES.enterBoolean;
    // A date that failed to parse is still the typed text (or an unparsable string).
    if (type === 'date' && !(value instanceof Date) && !parseLocaleDate(String(value)))
      return messages.enterDate ?? DEFAULT_MESSAGES.enterDate;
  }
  return column.validate?.(value, row) ?? undefined;
}

/** Validate every field of a draft; returns field → message (empty = valid). */
export function validateDraft<T extends GridRowData>(
  columns: readonly GridColumn<T>[],
  draft: Readonly<Record<string, unknown>>,
  row: T,
  messages?: ValidationMessages
): Record<string, string> {
  const errors: Record<string, string> = {};
  const next = applyDraft(columns, row, draft);
  for (const col of columns) {
    if (!(col.field in draft)) continue;
    const msg = validateValue(col, draft[col.field], next, messages);
    if (msg) errors[col.field] = msg;
  }
  return errors;
}

/** Build the updated row from a draft, honoring `valueSetter`. */
export function applyDraft<T extends GridRowData>(
  columns: readonly GridColumn<T>[],
  row: T,
  draft: Readonly<Record<string, unknown>>
): T {
  let next = row;
  for (const col of columns) {
    if (!(col.field in draft)) continue;
    const value = draft[col.field];
    next = col.valueSetter ? col.valueSetter(next, value) : ({ ...next, [col.field]: value } as T);
  }
  const extras = extraFields(columns, draft);
  if (extras.length) {
    next = { ...next } as T;
    for (const field of extras) (next as Record<string, unknown>)[field] = draft[field];
  }
  return next;
}

/** Fields whose draft value differs from the row's current value. */
export function changedFields<T extends GridRowData>(
  columns: readonly GridColumn<T>[],
  row: T,
  draft: Readonly<Record<string, unknown>>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const col of columns) {
    if (!(col.field in draft)) continue;
    if (!Object.is(getCellValue(col, row), draft[col.field])) out[col.field] = draft[col.field];
  }
  for (const field of extraFields(columns, draft)) {
    if (!Object.is((row as Record<string, unknown>)[field], draft[field]))
      out[field] = draft[field];
  }
  return out;
}
