/**
 * RdsTreeGrid public API. Import from this barrel only.
 * Portable: depends on react, @mui/material and @dnd-kit/core (row drag, opt-in); exceljs /
 * jspdf / jspdf-autotable are loaded on demand by the export functions.
 * Every component carries `// million-ignore`, so host apps running the Million.js compiler
 * leave the grid alone (enforced by tools/check-portability.mjs).
 */
export {
  RdsTreeGrid,
  DRAG_COLUMN_FIELD,
  CHECKBOX_COLUMN_FIELD,
  default,
} from './react/RdsTreeGrid';
export type {
  RdsTreeGridProps,
  TreeGridApi,
  RowEventArgs,
  ColumnResizeArgs,
  RowClassContext,
  ActiveCell,
  RowDropArgs,
  RowDragEndArgs,
  DragPreviewContext,
  DropPositionArgs,
  DropPositionResult,
  RowSaveArgs,
  BatchSaveArgs,
  GridErrorArgs,
  EditEvents,
  EditSession,
  ToolbarItem,
  ToolbarItemId,
  ToolbarVariant,
  RowTemplateContext,
  CellAddress,
  AddRowOptions,
  NewRowPosition,
  PasteEntry,
  ContextMenuContext,
  ContextMenuEntry,
  ContextMenuItem,
  ContextMenuItemId,
  GridLocaleText,
  GridTooltipContext,
  GridTooltipOptions,
  GridDensity,
} from './react/types';
export type { HiddenRowEntry } from './react/GridToolbar';
export { DEFAULT_LOCALE_TEXT } from './react/locale';
export { ZOOM_MIN, ZOOM_MAX, ZOOM_STEP, DENSITY_SCALE, clampZoom } from './react/view';
export { DEFAULT_MAX_SCROLL_HEIGHT, createScrollScale } from './core/scroll-scale';
export type { ScrollScale } from './core/scroll-scale';
export { commandColumn } from './react/columns';
export type { CommandButton } from './react/BuiltInCells';
export type { FilterValue, FilterValuesSource } from './react/menus/FilterPanel';
export { clearGridState } from './react/persistence';

// Features (opt-in, tree-shaken)
export {
  sortFeature,
  filterFeature,
  groupFeature,
  pagingFeature,
  virtualizationFeature,
  resizeFeature,
  selectionFeature,
  editingFeature,
  rowDragFeature,
  columnMenuFeature,
  columnReorderFeature,
  footerFeature,
} from './features';
export type {
  GridFeature,
  FeatureName,
  DataMode,
  EditMode,
  RowDragAutoScrollOptions,
  RowDragOptions,
} from './features';

// Building blocks for custom templates
export { RowDragHandle } from './react/drag/RowDragHandle';
export type { RowDragHandleProps } from './react/drag/RowDragHandle';
export { TreeLines } from './react/TreeLines';
export type { TreeLinesProps } from './react/TreeLines';

// Types
export type {
  GridColumn,
  GridRowData,
  RowKey,
  SortDescriptor,
  SortDirection,
  FilterState,
  ColumnFilter,
  FilterOperator,
  TreeFilterMode,
  CellContext,
  HeaderContext,
  GroupRowContext,
  FullWidthRowContext,
  EditorContext,
  EditType,
  FooterContext,
  VisibleRow,
  RowNode,
  GroupNode,
  DetailNode,
  SummaryNode,
  AggregateType,
  ColumnDataType,
} from './core/types';

// Pure helpers
export { isGroupKey } from './core/group';
export { isDetailKey } from './core/detail';
export { getCellValue, formatCellValue } from './core/values';
export { buildRowPredicate } from './core/filter';
export {
  moveRows,
  insertRows,
  resolveDrop,
  resolveIndent,
  resolveOutdent,
  resolveExternalDrop,
} from './core/tree-move';
export type { DropPlacement, DropPosition } from './core/tree-move';
export { moveColumn } from './core/column-state';
export { columnCssVars } from './core/column-layout';
export type { FooterScope } from './core/footer';
export { setGridFormatLocale, parseNumberFormat } from './core/format';
export { toTsv, parseTsv } from './core/clipboard';
export { flattenColumns } from './core/stacked-columns';
export { toggleChecked } from './core/hierarchy-select';
export type { CheckState } from './core/hierarchy-select';
export { parseFilterBarInput } from './core/filter-bar';

// Export (heavy libraries load on demand)
export { exportToExcel, exportToPdf, exportToCsv, toCsv, printGrid, toPrintHtml } from './export';
export type { ExportOptions, ExportSnapshot, ExportRow, ExportColumn } from './export';
