/**
 * State persistence (Syncfusion `enablePersistence`): sort, filter, grouping, paging, column
 * order / visibility / widths, zoom, density and hidden rows are saved to localStorage under
 * `persistKey` and restored on mount (only for state the consumer does not control).
 *
 * Stored state is untrusted: it can be from an older grid version, hand-edited, or refer to
 * columns that no longer exist. Everything is shape-checked on load and unknown columns are
 * dropped, so bad storage can never break the grid; at worst a setting is not restored.
 */
import type {
  ColumnFilter,
  FilterOperator,
  FilterState,
  RowKey,
  SortDescriptor,
} from '../core/types';
import { clampZoom, isDensity, type GridDensity } from './view';

export interface PersistedGridState {
  sort?: SortDescriptor[];
  filter?: FilterState;
  groupBy?: string[];
  page?: number;
  pageSize?: number;
  columnOrder?: string[];
  columnVisibility?: Record<string, boolean>;
  columnWidths?: Record<string, number>;
  zoom?: number;
  density?: GridDensity;
  hiddenRowKeys?: RowKey[];
}

/** Hidden-row keys kept in storage (newest wins); keeps a stray "hide all" from filling storage. */
const MAX_PERSISTED_HIDDEN = 5000;

const PREFIX = 'rtg:';
/** Bump when the stored shape changes incompatibly; older entries are then ignored. */
const VERSION = 1;

const OPERATORS = new Set<FilterOperator>([
  'contains',
  'notContains',
  'equals',
  'notEquals',
  'startsWith',
  'endsWith',
  'gt',
  'gte',
  'lt',
  'lte',
  'between',
  'in',
  'notIn',
  'isEmpty',
  'isNotEmpty',
]);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const intIn = (v: unknown, min: number, max: number): number | undefined =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : undefined;

/** Keep only well-formed entries that refer to current columns. */
export function sanitizeGridState(
  raw: unknown,
  fields: ReadonlySet<string>
): PersistedGridState | null {
  if (!isObject(raw) || raw.v !== VERSION) return null;
  const known = (f: unknown): f is string => typeof f === 'string' && fields.has(f);
  const out: PersistedGridState = {};

  if (Array.isArray(raw.sort)) {
    out.sort = raw.sort.filter(
      (s): s is SortDescriptor =>
        isObject(s) && known(s.field) && (s.direction === 'asc' || s.direction === 'desc')
    );
  }
  if (isObject(raw.filter) && Array.isArray(raw.filter.columns)) {
    const columns = raw.filter.columns.filter(
      (c): c is ColumnFilter =>
        isObject(c) && known(c.field) && OPERATORS.has(c.operator as FilterOperator)
    );
    const search = typeof raw.filter.search === 'string' ? raw.filter.search : undefined;
    out.filter = search === undefined ? { columns } : { columns, search };
  }
  if (Array.isArray(raw.groupBy)) out.groupBy = raw.groupBy.filter(known);
  const page = intIn(raw.page, 1, 1_000_000);
  if (page !== undefined) out.page = page;
  const pageSize = intIn(raw.pageSize, 1, 10_000);
  if (pageSize !== undefined) out.pageSize = pageSize;
  if (Array.isArray(raw.columnOrder)) out.columnOrder = raw.columnOrder.filter(known);
  if (isObject(raw.columnVisibility)) {
    const vis: Record<string, boolean> = {};
    for (const [f, v] of Object.entries(raw.columnVisibility)) {
      if (known(f) && typeof v === 'boolean') vis[f] = v;
    }
    out.columnVisibility = vis;
  }
  if (isObject(raw.columnWidths)) {
    const widths: Record<string, number> = {};
    for (const [f, w] of Object.entries(raw.columnWidths)) {
      if (known(f) && typeof w === 'number' && Number.isFinite(w)) {
        widths[f] = Math.min(5000, Math.max(20, w));
      }
    }
    out.columnWidths = widths;
  }
  if (typeof raw.zoom === 'number' && Number.isFinite(raw.zoom)) out.zoom = clampZoom(raw.zoom);
  if (isDensity(raw.density)) out.density = raw.density;
  if (Array.isArray(raw.hiddenRowKeys)) {
    // Row keys are not checked against the data: rows can load later (paging, lazy children).
    out.hiddenRowKeys = raw.hiddenRowKeys
      .filter((k): k is RowKey => typeof k === 'string')
      .slice(-MAX_PERSISTED_HIDDEN);
  }
  return out;
}

export function loadGridState(
  key: string | undefined,
  fields: ReadonlySet<string>
): PersistedGridState | null {
  if (!key || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? sanitizeGridState(JSON.parse(raw), fields) : null;
  } catch {
    return null;
  }
}

export function saveGridState(key: string | undefined, state: PersistedGridState): void {
  if (!key || typeof window === 'undefined') return;
  const hidden = state.hiddenRowKeys;
  const stored =
    hidden && hidden.length > MAX_PERSISTED_HIDDEN
      ? { ...state, hiddenRowKeys: hidden.slice(-MAX_PERSISTED_HIDDEN) }
      : state;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify({ v: VERSION, ...stored }));
  } catch {
    /* storage full / blocked — persistence is best effort */
  }
}

export function clearGridState(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}
