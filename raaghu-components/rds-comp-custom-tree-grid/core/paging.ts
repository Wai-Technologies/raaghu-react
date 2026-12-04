/**
 * Client-side paging over the visible row list.
 * - `rows`: every visible row counts (Syncfusion TreeGrid `pageSizeMode: 'All'`).
 * - `roots`: only top-level rows count; their visible descendants stay on the same page
 *   (Syncfusion `pageSizeMode: 'Root'`).
 */
import type { GridRowData, VisibleRow } from './types';

export type PageSizeMode = 'rows' | 'roots';

export interface PageState {
  /** 1-based. */
  page: number;
  pageSize: number;
}

export interface PageResult<T extends GridRowData> {
  rows: VisibleRow<T>[];
  page: number;
  pageCount: number;
  /** Number of counted units (rows or roots). */
  total: number;
}

export function paginateRows<T extends GridRowData>(
  rows: VisibleRow<T>[],
  state: PageState,
  mode: PageSizeMode = 'rows'
): PageResult<T> {
  const pageSize = Math.max(1, Math.floor(state.pageSize));
  if (mode === 'rows') {
    const total = rows.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(1, state.page), pageCount);
    const start = (page - 1) * pageSize;
    return { rows: rows.slice(start, start + pageSize), page, pageCount, total };
  }

  // Root mode: locate root boundaries.
  const rootStarts: number[] = [];
  for (let i = 0; i < rows.length; i++) if (rows[i].depth === 0) rootStarts.push(i);
  const total = rootStarts.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, state.page), pageCount);
  const firstRoot = (page - 1) * pageSize;
  if (firstRoot >= total) return { rows: [], page, pageCount, total };
  const start = rootStarts[firstRoot];
  const endRoot = firstRoot + pageSize;
  const end = endRoot < total ? rootStarts[endRoot] : rows.length;
  return { rows: rows.slice(start, end), page, pageCount, total };
}
