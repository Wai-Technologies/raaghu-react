/**
 * Opt-in feature modules (Syncfusion `<Inject services={[...]}>` equivalent).
 *
 * Each factory carries the implementation of its pipeline stage, so a grid that does not
 * pass e.g. `groupFeature()` never imports the grouping code (tree-shaken out of the bundle).
 *
 *   const features = [sortFeature(), filterFeature(), virtualizationFeature()];
 *   <RdsTreeGrid features={features} ... />
 *
 * Keep the array stable (module constant or useMemo) — a new array re-resolves features.
 */
import { filterRowModel } from '../core/filter';
import { groupRows } from '../core/group';
import { paginateRows, type PageSizeMode } from '../core/paging';
import { DEFAULT_MAX_SCROLL_HEIGHT } from '../core/scroll-scale';
import { sortChildOrder } from '../core/sort';
import type { TreeFilterMode } from '../core/types';
import type { FooterScope } from '../core/footer';
import type { RowDragFeature } from './row-drag';

export { rowDragFeature } from './row-drag';
export type { RowDragAutoScrollOptions, RowDragFeature, RowDragOptions } from './row-drag';

/** `client`: the grid computes the stage. `server`: the grid only emits change events. */
export type DataMode = 'client' | 'server';

export interface SortFeature {
  name: 'sort';
  mode: DataMode;
  multiSort: boolean;
  apply: typeof sortChildOrder;
}

export interface FilterFeature {
  name: 'filter';
  mode: DataMode;
  /** `bar`: input row under the header (Syncfusion FilterBar). Menu filtering comes with `columnMenuFeature`. */
  ui: 'bar' | 'none';
  treeMode: TreeFilterMode;
  /** Expand all ancestors while a filter is active so matches are visible (Syncfusion default). */
  expandOnFilter: boolean;
  apply: typeof filterRowModel;
}

export interface GroupFeature {
  name: 'group';
  /** Show the "drag a column header here to group" panel (Syncfusion `showDropArea`). */
  showGroupPanel: boolean;
  apply: typeof groupRows;
}

export type EditMode = 'row' | 'cell' | 'batch' | 'dialog';

export interface EditingFeature {
  name: 'editing';
  /**
   * `row`: all editable cells of a row (Syncfusion `Row`), Enter saves / Escape cancels.
   * `cell`: one cell at a time (`Cell`), saved on Enter / blur.
   * `batch`: cell edits are collected and saved together (`Batch`) — `saveBatch()`.
   * `dialog`: MUI dialog form (`Dialog`).
   */
  mode: EditMode;
  /** What starts editing besides F2 / Enter / `startEdit()`. */
  trigger: 'doubleClick' | 'click' | 'none';
  allowAdding: boolean;
  allowDeleting: boolean;
  /** Ask before deleting (MUI confirm dialog). */
  confirmDelete: boolean;
  /** Enter on a row starts editing (default false: Enter moves down, F2 edits — Syncfusion). */
  enterStartsEdit: boolean;
  /**
   * Call `onRowSave` even when no field changed (Syncfusion fires `actionBegin` save regardless).
   * Use it when editors keep values outside the grid's draft (e.g. host-owned inputs).
   */
  saveUnchanged: boolean;
}

export interface ColumnMenuFeature {
  name: 'columnMenu';
  /** Menu sections (each also needs its own feature: sort / filter / group / chooser). */
  sort: boolean;
  filter: boolean;
  group: boolean;
  hide: boolean;
}

export interface ColumnReorderFeature {
  name: 'columnReorder';
}

export interface FooterFeature {
  name: 'footer';
  scope: FooterScope;
  /** Summary row under every expanded parent (Syncfusion `showChildSummary`), from `aggregate`. */
  childSummary: boolean;
}

export interface PagingFeature {
  name: 'paging';
  mode: DataMode;
  sizeMode: PageSizeMode;
  pageSize: number;
  pageSizes: number[];
  showPager: boolean;
  apply: typeof paginateRows;
}

export interface VirtualizationFeature {
  name: 'virtualization';
  overscanRows: number;
  overscanColumns: number;
  /** `auto`: virtualize columns only when there are more than 30 center columns. */
  columnVirtualization: boolean | 'auto';
  /** Measure rendered rows (variable heights). Off = fixed `rowHeight` fast path. */
  dynamicRowHeight: boolean;
  /**
   * Tallest scroll area the grid creates (px). Taller row sets (≈ 400k+ rows at 36px) are
   * scroll-scaled so every row stays reachable. Default 15,000,000 — under every browser limit.
   */
  maxScrollHeight: number;
}

export interface ResizeFeature {
  name: 'resize';
}

export interface SelectionFeature {
  name: 'selection';
  mode: 'single' | 'multiple';
  /** Syncfusion `selectionSettings.mode`: select rows, cells / cell ranges, or both. */
  unit: 'row' | 'cell' | 'both';
  /** Checkbox column (Syncfusion `showCheckbox` / checkbox selection). */
  checkbox: boolean;
  /** Checkbox selection follows the tree (Syncfusion `autoCheckHierarchy`). */
  hierarchy: boolean;
  /** A plain click on the only selected row deselects it (Syncfusion `enableToggle`, default true). */
  toggle: boolean;
}

export type GridFeature =
  | SortFeature
  | FilterFeature
  | GroupFeature
  | PagingFeature
  | VirtualizationFeature
  | ResizeFeature
  | SelectionFeature
  | EditingFeature
  | RowDragFeature
  | ColumnMenuFeature
  | ColumnReorderFeature
  | FooterFeature;

export type FeatureName = GridFeature['name'];

export interface ResolvedFeatures {
  sort?: SortFeature;
  filter?: FilterFeature;
  group?: GroupFeature;
  paging?: PagingFeature;
  virtualization?: VirtualizationFeature;
  resize?: ResizeFeature;
  selection?: SelectionFeature;
  editing?: EditingFeature;
  rowDrag?: RowDragFeature;
  columnMenu?: ColumnMenuFeature;
  columnReorder?: ColumnReorderFeature;
  footer?: FooterFeature;
}

export function resolveFeatures(features: readonly GridFeature[] | undefined): ResolvedFeatures {
  const out: ResolvedFeatures = {};
  for (const f of features ?? []) {
    (out as Record<string, GridFeature>)[f.name] = f;
  }
  return out;
}

export function sortFeature(options: { mode?: DataMode; multiSort?: boolean } = {}): SortFeature {
  return {
    name: 'sort',
    mode: options.mode ?? 'client',
    multiSort: options.multiSort ?? true,
    apply: sortChildOrder,
  };
}

export function filterFeature(
  options: {
    mode?: DataMode;
    ui?: 'bar' | 'none';
    treeMode?: TreeFilterMode;
    expandOnFilter?: boolean;
  } = {}
): FilterFeature {
  return {
    name: 'filter',
    mode: options.mode ?? 'client',
    ui: options.ui ?? 'none',
    treeMode: options.treeMode ?? 'ancestors',
    expandOnFilter: options.expandOnFilter ?? true,
    apply: filterRowModel,
  };
}

export function groupFeature(options: { showGroupPanel?: boolean } = {}): GroupFeature {
  return { name: 'group', showGroupPanel: options.showGroupPanel ?? false, apply: groupRows };
}

export function editingFeature(
  options: {
    mode?: EditMode;
    trigger?: EditingFeature['trigger'];
    allowAdding?: boolean;
    allowDeleting?: boolean;
    confirmDelete?: boolean;
    enterStartsEdit?: boolean;
    saveUnchanged?: boolean;
  } = {}
): EditingFeature {
  return {
    name: 'editing',
    mode: options.mode ?? 'row',
    trigger: options.trigger ?? 'doubleClick',
    allowAdding: options.allowAdding ?? false,
    allowDeleting: options.allowDeleting ?? false,
    confirmDelete: options.confirmDelete ?? true,
    enterStartsEdit: options.enterStartsEdit ?? false,
    saveUnchanged: options.saveUnchanged ?? false,
  };
}

export function columnMenuFeature(
  options: { sort?: boolean; filter?: boolean; group?: boolean; hide?: boolean } = {}
): ColumnMenuFeature {
  return {
    name: 'columnMenu',
    sort: options.sort ?? true,
    filter: options.filter ?? true,
    group: options.group ?? true,
    hide: options.hide ?? true,
  };
}

export function columnReorderFeature(): ColumnReorderFeature {
  return { name: 'columnReorder' };
}

/** `scope`: which tree levels the totals include (default `roots`; flat data = all rows). */
export function footerFeature(
  options: { scope?: FooterScope; childSummary?: boolean } = {}
): FooterFeature {
  return {
    name: 'footer',
    scope: options.scope ?? 'roots',
    childSummary: options.childSummary ?? false,
  };
}

export function pagingFeature(
  options: {
    mode?: DataMode;
    sizeMode?: PageSizeMode;
    pageSize?: number;
    pageSizes?: number[];
    showPager?: boolean;
  } = {}
): PagingFeature {
  return {
    name: 'paging',
    mode: options.mode ?? 'client',
    sizeMode: options.sizeMode ?? 'rows',
    pageSize: options.pageSize ?? 50,
    pageSizes: options.pageSizes ?? [20, 50, 100, 500],
    showPager: options.showPager ?? true,
    apply: paginateRows,
  };
}

export function virtualizationFeature(
  options: {
    overscanRows?: number;
    overscanColumns?: number;
    columnVirtualization?: boolean | 'auto';
    dynamicRowHeight?: boolean;
    maxScrollHeight?: number;
  } = {}
): VirtualizationFeature {
  return {
    name: 'virtualization',
    overscanRows: options.overscanRows ?? 8,
    overscanColumns: options.overscanColumns ?? 2,
    columnVirtualization: options.columnVirtualization ?? 'auto',
    dynamicRowHeight: options.dynamicRowHeight ?? false,
    maxScrollHeight: options.maxScrollHeight ?? DEFAULT_MAX_SCROLL_HEIGHT,
  };
}

export function resizeFeature(): ResizeFeature {
  return { name: 'resize' };
}

export function selectionFeature(
  options: {
    mode?: 'single' | 'multiple';
    unit?: 'row' | 'cell' | 'both';
    checkbox?: boolean;
    hierarchy?: boolean;
    toggle?: boolean;
  } = {}
): SelectionFeature {
  const checkbox = options.checkbox ?? false;
  return {
    name: 'selection',
    // Checkbox selection is multi-select by nature.
    mode: options.mode ?? (checkbox ? 'multiple' : 'single'),
    unit: options.unit ?? 'row',
    checkbox,
    hierarchy: options.hierarchy ?? checkbox,
    toggle: options.toggle ?? true,
  };
}
