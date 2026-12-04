/**
 * Column filters + free-text search, tree-aware.
 * Returns the set of row keys to keep, or `null` when no filter is active (fast path).
 */
import { parseLocaleDate } from './format';
import {
  formatCellValue,
  getCellValue,
  isEmptyValue,
  toComparable,
  compareComparable,
} from './values';
import type {
  ColumnFilter,
  FilterState,
  GridColumn,
  GridRowData,
  RowKey,
  RowModel,
  TreeFilterMode,
} from './types';

export function isFilterActive(filter: FilterState | null | undefined): boolean {
  if (!filter) return false;
  return filter.columns.length > 0 || Boolean(filter.search && filter.search.trim());
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  return String(value).toLowerCase();
}

/** Build a predicate for one column filter. Exported for unit tests and server-side reuse. */
export function buildColumnPredicate<T extends GridRowData>(
  filter: ColumnFilter,
  column: GridColumn<T> | undefined
): (row: T) => boolean {
  const read = (row: T) =>
    column ? getCellValue(column, row) : (row as Record<string, unknown>)[filter.field];
  const type = column?.type;
  const { operator } = filter;

  if (operator === 'isEmpty') return (row) => isEmptyValue(read(row));
  if (operator === 'isNotEmpty') return (row) => !isEmptyValue(read(row));

  if (operator === 'in' || operator === 'notIn') {
    const set = new Set(
      (Array.isArray(filter.value) ? filter.value : [filter.value]).map((v) => toText(v))
    );
    return operator === 'in'
      ? (row) => set.has(toText(read(row)))
      : (row) => !set.has(toText(read(row)));
  }

  if (
    operator === 'contains' ||
    operator === 'notContains' ||
    operator === 'startsWith' ||
    operator === 'endsWith'
  ) {
    const needle = toText(filter.value);
    return (row) => {
      const hay = toText(read(row));
      switch (operator) {
        case 'contains':
          return hay.includes(needle);
        case 'notContains':
          return !hay.includes(needle);
        case 'startsWith':
          return hay.startsWith(needle);
        default:
          return hay.endsWith(needle);
      }
    };
  }

  if (type === 'date') return buildDatePredicate(operator, filter, read);

  const target = toComparable(filter.value, type);
  const target2 = toComparable(filter.value2, type);
  return (row) => {
    const v = toComparable(read(row), type);
    if (operator === 'equals') {
      return typeof v === 'string' && typeof target === 'string'
        ? v.toLowerCase() === target.toLowerCase()
        : v === target;
    }
    if (operator === 'notEquals') {
      return typeof v === 'string' && typeof target === 'string'
        ? v.toLowerCase() !== target.toLowerCase()
        : v !== target;
    }
    if (v === null) return false;
    const c = compareComparable(v, target);
    switch (operator) {
      case 'gt':
        return target !== null && c > 0;
      case 'gte':
        return target !== null && c >= 0;
      case 'lt':
        return target !== null && c < 0;
      case 'lte':
        return target !== null && c <= 0;
      case 'between':
        return target !== null && target2 !== null && c >= 0 && compareComparable(v, target2) <= 0;
      default:
        return true;
    }
  };
}

/** Local calendar day as a sortable number (yyyymmdd), or null when the value is not a date. */
function toDayKey(value: unknown): number | null {
  if (isEmptyValue(value)) return null;
  const d =
    value instanceof Date
      ? value
      : typeof value === 'number'
        ? new Date(value)
        : parseLocaleDate(String(value));
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

/**
 * Date filters compare whole local calendar days, so "equals 5 Jan" matches any time on 5 Jan
 * and "between 1 Jan and 5 Jan" includes all of 5 Jan, whatever the user's time zone.
 * ("YYYY-MM-DD" text would otherwise be read as UTC midnight and shift by the zone offset.)
 */
function buildDatePredicate<T extends GridRowData>(
  operator: ColumnFilter['operator'],
  filter: ColumnFilter,
  read: (row: T) => unknown
): (row: T) => boolean {
  const target = toDayKey(filter.value);
  const target2 = toDayKey(filter.value2);
  return (row) => {
    const v = toDayKey(read(row));
    switch (operator) {
      case 'equals':
        return v !== null && v === target;
      case 'notEquals':
        return v !== target;
      case 'gt':
        return v !== null && target !== null && v > target;
      case 'gte':
        return v !== null && target !== null && v >= target;
      case 'lt':
        return v !== null && target !== null && v < target;
      case 'lte':
        return v !== null && target !== null && v <= target;
      case 'between':
        return v !== null && target !== null && target2 !== null && v >= target && v <= target2;
      default:
        return true;
    }
  };
}

export function buildRowPredicate<T extends GridRowData>(
  filter: FilterState,
  columns: readonly GridColumn<T>[]
): (row: T) => boolean {
  const byField = new Map(columns.map((c) => [c.field, c]));
  const predicates = filter.columns.map((f) => buildColumnPredicate(f, byField.get(f.field)));
  const search = filter.search?.trim().toLowerCase();
  const searchColumns = search
    ? columns.filter((c) => c.searchable ?? (c.type === undefined || c.type === 'string'))
    : [];

  return (row: T) => {
    for (const p of predicates) if (!p(row)) return false;
    if (search) {
      let hit = false;
      for (const c of searchColumns) {
        if (formatCellValue(c, getCellValue(c, row), row).toLowerCase().includes(search)) {
          hit = true;
          break;
        }
      }
      if (!hit) return false;
    }
    return true;
  };
}

export interface FilterResult {
  /** Rows to keep (matches + context rows per tree mode). */
  included: Set<RowKey>;
  /** Rows that matched the predicate themselves (for highlighting). */
  matched: Set<RowKey>;
}

export function filterRowModel<T extends GridRowData>(
  model: RowModel<T>,
  filter: FilterState | null | undefined,
  columns: readonly GridColumn<T>[],
  mode: TreeFilterMode = 'ancestors'
): FilterResult | null {
  if (!filter || !isFilterActive(filter)) return null;
  const predicate = buildRowPredicate(filter, columns);
  const matched = new Set<RowKey>();
  for (const node of model.nodes.values()) {
    if (predicate(node.data)) matched.add(node.key);
  }
  const included = new Set<RowKey>(matched);
  if (mode === 'none' || !model.isTree) return { included, matched };

  for (const key of matched) {
    // Ancestors: stop early once we hit an already-included ancestor chain.
    let parent = model.nodes.get(key)!.parentKey;
    while (parent !== null && !included.has(parent)) {
      included.add(parent);
      parent = model.nodes.get(parent)?.parentKey ?? null;
    }
  }
  if (mode === 'ancestorsAndDescendants') {
    // Each node is expanded at most once, even when matched subtrees overlap.
    const walked = new Set<RowKey>();
    const stack: RowKey[] = [...matched];
    while (stack.length > 0) {
      const k = stack.pop()!;
      if (walked.has(k)) continue;
      walked.add(k);
      included.add(k);
      for (const c of model.nodes.get(k)!.childKeys) stack.push(c);
    }
  }
  return { included, matched };
}
