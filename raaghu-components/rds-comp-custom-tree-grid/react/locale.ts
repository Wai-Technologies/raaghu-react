/**
 * Translatable UI text (Syncfusion `locale` + `L10n.load`). Pass any subset as `localeText`;
 * missing keys fall back to English. Number/date formats follow the browser locale (or
 * `setGridFormatLocale`).
 */
import { createContext, useContext } from 'react';

export const DEFAULT_LOCALE_TEXT = {
  noRecords: 'No records to display',
  loading: 'Loading',
  loadingMore: 'Loading more…',
  expandRow: 'Expand row',
  collapseRow: 'Collapse row',
  expandGroup: 'Expand group',
  collapseGroup: 'Collapse group',
  columnMenu: (column: string) => `${column} column menu`,
  resizeColumn: (column: string) => `Resize ${column}`,
  filtered: 'Filtered',
  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
  clearSort: 'Clear sort',
  filterMenu: 'Filter…',
  clearFilter: 'Clear filter',
  groupByColumn: 'Group by this column',
  ungroup: 'Ungroup',
  hideColumn: 'Hide column',
  columnsMenu: 'Columns…',
  autoFit: 'Autofit this column',
  autoFitAll: 'Autofit all columns',
  condition: 'Condition',
  values: 'Values',
  operator: 'Operator',
  value: 'Value',
  from: 'From',
  to: 'To',
  searchValues: 'Search values',
  valuesLoadFailed: 'Could not load the values',
  selectAll: '(Select all)',
  blanks: '(Blanks)',
  apply: 'Apply',
  clear: 'Clear',
  yes: 'Yes',
  no: 'No',
  all: 'All',
  operators: {
    contains: 'Contains',
    notContains: 'Does not contain',
    equals: 'Equals',
    notEquals: 'Does not equal',
    startsWith: 'Starts with',
    endsWith: 'Ends with',
    isEmpty: 'Is empty',
    isNotEmpty: 'Is not empty',
    gt: '>',
    gte: '≥',
    lt: '<',
    lte: '≤',
    between: 'Between',
  } as Record<string, string>,
  numberFilterHint: '>5, 1..9',
  filterColumn: (column: string) => `Filter ${column}`,
  groupPanelHint: 'Drag a column header here to group by that column',
  groupBy: 'Group by',
  findColumn: 'Find column',
  reset: 'Reset',
  done: 'Done',
  // toolbar / context menu
  add: 'Add',
  edit: 'Edit',
  delete: 'Delete',
  update: 'Update',
  cancel: 'Cancel',
  save: 'Save',
  search: 'Search',
  searchGrid: 'Search grid',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  columns: 'Columns',
  excel: 'Excel',
  pdf: 'PDF',
  csv: 'CSV',
  print: 'Print',
  indent: 'Indent',
  outdent: 'Outdent',
  copy: 'Copy',
  copyWithHeaders: 'Copy with headers',
  addAbove: 'Add row above',
  addBelow: 'Add row below',
  addChild: 'Add child row',
  export: 'Export',
  // editing
  addRecord: 'Add record',
  editRecord: 'Edit record',
  none: 'None',
  deleteConfirmTitle: (count: number) =>
    count === 1 ? 'Delete record?' : `Delete ${count} records?`,
  deleteConfirmBody: 'This cannot be undone.',
  required: (column: string) => `${column} is required`,
  enterNumber: 'Enter a number',
  enterDate: 'Enter a valid date',
  enterBoolean: 'Enter yes or no',
  // drag / selection
  dragRow: 'Drag row',
  selectRow: 'Select row',
  selectAllRows: 'Select all rows',
  rowsLabel: 'rows',
  topLevelRowsLabel: 'top-level rows',
  pageOf: (from: number, to: number, total: number | string, unit: string) =>
    `${from}–${to} of ${total} ${unit}`,
  rowsPerPage: 'Rows per page',
  summary: (count: number) => `${count} item${count === 1 ? '' : 's'}`,
  // zoom / density
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetZoom: 'Reset zoom',
  zoomLevel: (percent: number) => `${percent}%`,
  density: 'Density',
  densityCompact: 'Compact',
  densityNormal: 'Standard',
  densityComfortable: 'Comfortable',
  // hidden rows
  hideRow: (count: number) => (count === 1 ? 'Hide row' : `Hide ${count} rows`),
  showAllRows: 'Show all hidden rows',
  hiddenRows: (count: number) => `Hidden rows (${count})`,
  showRow: 'Show',
  noHiddenRows: 'No hidden rows',
};

export type GridLocaleText = typeof DEFAULT_LOCALE_TEXT;

export const GridLocaleContext = createContext<GridLocaleText>(DEFAULT_LOCALE_TEXT);

export function useGridText(): GridLocaleText {
  return useContext(GridLocaleContext);
}

export function mergeLocaleText(partial: Partial<GridLocaleText> | undefined): GridLocaleText {
  if (!partial) return DEFAULT_LOCALE_TEXT;
  return {
    ...DEFAULT_LOCALE_TEXT,
    ...partial,
    operators: { ...DEFAULT_LOCALE_TEXT.operators, ...(partial.operators ?? {}) },
  };
}
