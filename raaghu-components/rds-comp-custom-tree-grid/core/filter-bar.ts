/** Filter-bar input syntax (framework-free). */
import { parseBooleanText, parseLocaleNumber } from './format';
import type { ColumnFilter, FilterOperator } from './types';

/** Not a usable filter value yet (e.g. "abc" or "1..x" while the user is typing). */
const invalid = (v: unknown) => typeof v === 'number' && !Number.isFinite(v);

/** Parse filter-bar text for a typed column into a column filter (null = no filter). */
export function parseFilterBarInput(
  field: string,
  type: string | undefined,
  raw: string
): ColumnFilter | null {
  const text = raw.trim();
  if (!text) return null;
  if (type === 'boolean') {
    const b = parseBooleanText(text);
    return b === null ? null : { field, operator: 'equals', value: b };
  }
  if (type === 'number' || type === 'date') {
    const conv = (s: string): unknown =>
      type === 'number' ? (parseLocaleNumber(s) ?? Number.NaN) : s.trim();
    const range = /^(.+?)\.\.(.+)$/.exec(text);
    if (range) {
      const [from, to] = [conv(range[1]), conv(range[2])];
      return invalid(from) || invalid(to)
        ? null
        : { field, operator: 'between', value: from, value2: to };
    }
    const m = /^(>=|<=|!=|<>|>|<|=)?\s*(.+)$/.exec(text)!;
    const opMap: Record<string, FilterOperator> = {
      '>=': 'gte',
      '<=': 'lte',
      '!=': 'notEquals',
      '<>': 'notEquals',
      '>': 'gt',
      '<': 'lt',
      '=': 'equals',
    };
    const value = conv(m[2]);
    if (invalid(value)) return null;
    return { field, operator: m[1] ? opMap[m[1]] : 'equals', value };
  }
  if (text.startsWith('=')) return { field, operator: 'equals', value: text.slice(1) };
  if (text.startsWith('!')) return { field, operator: 'notContains', value: text.slice(1) };
  return { field, operator: 'contains', value: text };
}
