import type { HTMLAttributes, MouseEvent, ReactNode, Ref } from 'react';
import type { GridFeature } from '../features';
import type {
  FilterState,
  FullWidthRowContext,
  GridColumn,
  GridRowData,
  GroupRowContext,
  RowKey,
  SortDescriptor,
  TreeMapping,
  VisibleRow,
} from '../core/types';
import type { ColumnLayout } from '../core/column-layout';
import type { ExportOptions, ExportSnapshot } from '../export';
import type {
  DropPositionArgs,
  DragPreviewContext,
  DropPositionResult,
  RowDragEndArgs,
  RowDropArgs,
} from './drag/RowDragProvider';
import type { BatchSaveArgs, EditEvents, EditSession } from './editing/useEditing';
import type { ToolbarItem, ToolbarVariant } from './GridToolbar';
import type { GridLocaleText } from './locale';
import type { ContextMenuEntry } from './menus/ContextMenu';
import type { FilterValuesSource } from './menus/FilterPanel';
import type { AddRowOptions } from './editing/useEditing';
import type { ResolvedColumn } from '../core/types';
import type { GridDensity } from './view';

export type { GridDensity } from './view';

export type {
  RowDropArgs,
  RowDragEndArgs,
  DragPreviewContext,
  DropPositionArgs,
  DropPositionResult,
} from './drag/RowDragProvider';
export type {
  BatchSaveArgs,
  EditEvents,
  EditSession,
  GridErrorArgs,
  RowSaveArgs,
} from './editing/useEditing';
export type { ToolbarItem, ToolbarItemId, ToolbarVariant } from './GridToolbar';
export type { AddRowOptions, NewRowPosition, PasteEntry } from './editing/useEditing';
export type {
  ContextMenuContext,
  ContextMenuEntry,
  ContextMenuItem,
  ContextMenuItemId,
} from './menus/ContextMenu';
export type { GridLocaleText } from './locale';

/** What the pointer is over, for `tooltip.content`. */
export interface GridTooltipContext<T extends GridRowData> {
  kind: 'header' | 'cell';
  /** Column of the cell (always set for headers; may be absent for a full-width row's cell). */
  column?: GridColumn<T>;
  field: string;
  /** Body cells: the row and its key / element. */
  row?: T;
  rowKey?: RowKey;
  rowElement?: HTMLElement;
  /** Visible text of the cell. */
  text: string;
  /** The text is cut off (wider than its box). */
  truncated: boolean;
  /** Element under the pointer, and the header / body cell holding it. */
  target: Element;
  cell: HTMLElement;
}

export interface GridTooltipOptions<T extends GridRowData> {
  /** Tooltip content for this cell; null / undefined / '' / false = no tooltip. */
  content: (ctx: GridTooltipContext<T>) => ReactNode;
  /** Class for the tooltip element (replaces the default look). */
  className?: string;
  /** Distance from the pointer, px (default 12). */
  offset?: number;
}

/** Context for `rowTemplate` (Syncfusion `rowTemplate`). */
export interface RowTemplateContext<T extends GridRowData> {
  row: T;
  rowKey: RowKey;
  depth: number;
  rowIndex: number;
  expanded: boolean;
  hasChildren: boolean;
  /** Tree lines (see `CellContext.isLastSibling` / `treeGuides`). */
  isLastSibling: boolean;
  treeGuides: number;
  selected: boolean;
  /** Resolved columns (widths / offsets) to line content up with the header. */
  columns: readonly ResolvedColumn<T>[];
  /** Built-in expand toggle (null for leaf rows). */
  toggle: ReactNode;
}

export interface CellAddress {
  rowKey: RowKey;
  field: string;
}

export interface RowEventArgs<T extends GridRowData> {
  row: T;
  rowKey: RowKey;
  rowIndex: number;
  /** Field of the clicked cell, when the event came from a cell. */
  field?: string;
  event: MouseEvent<HTMLElement>;
}

export interface ColumnResizeArgs {
  field: string;
  width: number;
}

export interface RowClassContext<T extends GridRowData> {
  row: T;
  visibleRow: VisibleRow<T>;
  selected: boolean;
}

export interface ActiveCell {
  rowKey: RowKey;
  field: string;
}

export interface RdsTreeGridProps<T extends GridRowData> extends TreeMapping<T>, EditEvents<T> {
  data: readonly T[];
  /** Memoize! Inline column arrays force re-sorting on every render. */
  columns: readonly GridColumn<T>[];
  /** Memoize! See `features/index.ts`. */
  features?: readonly GridFeature[];
  /**
   * Field of the column that shows the expand/collapse toggle (Syncfusion `treeColumnIndex`).
   * Default: first column for tree data. `null` = no built-in toggle (render your own and call
   * `ref.toggleByKey`, or put `data-rtg-toggle` on your own button).
   */
  treeColumnField?: string | null;
  /** Syncfusion `frozenColumns`: first N visible columns are pinned left. */
  frozenColumns?: number;

  /** Fixed row height (fast path), or an estimate per row when `dynamicRowHeight` is on. */
  rowHeight?: number | ((row: VisibleRow<T>) => number);
  height?: number | string;
  width?: number | string;
  /**
   * The page (or another ancestor) scrolls vertically instead of the grid (Syncfusion
   * `enableStickyHeader`). The grid grows to its content height and keeps horizontal scrolling
   * and frozen columns; the header stays pinned to the top of the scroll parent while the grid
   * passes under it. Leave `height` unset. Row virtualization is turned off in this mode (every
   * row is rendered), and `scrollToRow` / keyboard navigation scroll the page.
   * - `scrollParent`: the vertically scrolling element (default: nearest scrollable ancestor,
   *   else the window).
   * - `stickyTop`: extra px below the scroll parent's top edge (e.g. a fixed page toolbar).
   * - `scrollX: 'parent'`: the scroll parent also scrolls horizontally (the grid does not clip).
   *   Header and frozen columns then use CSS `position: sticky` against it: no scroll-linked JS,
   *   so the header cannot trail the content while scrolling. Default `'grid'`: the grid keeps
   *   its own horizontal scroll and the header follows the page with a translateY.
   */
  externalScroll?:
    | boolean
    | {
        scrollParent?: () => HTMLElement | null;
        stickyTop?: number;
        scrollX?: 'grid' | 'parent';
      };
  /**
   * When the columns together are narrower than the grid, stretch them so the last column ends
   * at the grid's right edge (no blank space after it). Rendered widths only — resizing starts
   * from, and `onColumnWidthsChange` reports, the stored widths.
   * `'all'`: every column grows by the same factor (like a `width: 100%` table).
   * `'center'`: pinned columns keep their width; the scrolling columns share the space.
   * A function is called whenever the grid measures (on resize, before paint), for a mode that
   * follows page state; returning `null` turns the stretch off.
   * Default: off (columns keep their widths).
   */
  fillWidth?: 'all' | 'center' | (() => 'all' | 'center' | null);
  /**
   * Grid-owned tooltip over header and body cells: one tooltip that follows the pointer, content
   * decided per cell by `content` (return nothing for no tooltip). Replaces native `title`
   * tooltips (header labels, `clipMode: 'ellipsisWithTooltip'`) while set.
   */
  tooltip?: GridTooltipOptions<T>;
  /**
   * Horizontal scrollbar that stays in view, for `externalScroll` grids (their own scrollbar is
   * at the bottom of the rows, often off screen). It scrolls the grid — or the page scroller with
   * `scrollX: 'parent'` — and takes horizontal wheel / trackpad gestures over the grid.
   * `container`: element to render it into (e.g. a slot under the page's scroll area); default:
   * at the bottom of the grid, sticky. With `scrollX: 'parent'` pass a `container` outside the
   * scrolling element: the inline fallback sits inside the element it scrolls (not verified for
   * dragging there). `className` styles it (`rtg__hscrollbar--empty` is added while there is
   * nothing to scroll).
   */
  horizontalScrollbar?: boolean | { container?: () => HTMLElement | null; className?: string };
  /**
   * Cells open popups that are not portaled (an inline dropdown / date picker rendered inside the
   * cell). Turns off the CSS containment on the scroller and rows (which clips such popups and
   * makes `position: fixed` relative to the row) and lifts the row that has focus or an open
   * popup (`aria-expanded="true"`) above its neighbours. Costs some scroll performance on very
   * large grids; portaled popups (MUI default) do not need it. Popups still cannot leave the
   * grid's own scroll box at its edges — portal those.
   */
  allowCellPopups?: boolean;
  /** Indentation per tree level in px. */
  indent?: number;
  enableHover?: boolean;

  // Expansion (controlled or uncontrolled; kept by row key across data changes)
  /**
   * Controlled expansion: exactly these rows are expanded. Keys of rows that are not in `data`
   * yet are kept, so a row can be listed before its children arrive. Give a new array/Set to
   * change it (the grid compares by reference). `defaultExpandAll` / `defaultExpandedKeys` /
   * `expandedField` only apply when this is not set.
   */
  expandedKeys?: readonly RowKey[] | ReadonlySet<RowKey>;
  /**
   * Every expansion change (toggle, keyboard, expandAll, scrollToRow revealing ancestors, ...)
   * as the full list of expanded keys. Fires in both modes.
   */
  onExpandedKeysChange?: (keys: RowKey[]) => void;
  defaultExpandAll?: boolean;
  defaultExpandedKeys?: Iterable<RowKey>;
  onRowExpanded?: (row: T, rowKey: RowKey) => void;
  onRowCollapsed?: (row: T, rowKey: RowKey) => void;

  // Sort (controlled or uncontrolled)
  sort?: readonly SortDescriptor[];
  defaultSort?: readonly SortDescriptor[];
  onSortChange?: (sort: SortDescriptor[]) => void;

  // Filter
  filter?: FilterState;
  defaultFilter?: FilterState;
  onFilterChange?: (filter: FilterState) => void;

  // Group
  groupBy?: readonly string[];
  defaultGroupBy?: readonly string[];
  onGroupByChange?: (groupBy: string[]) => void;
  groupRowLabel?: (ctx: GroupRowContext) => ReactNode;

  // Paging
  page?: number;
  defaultPage?: number;
  pageSize?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  /** Server paging: total number of counted units on the server. */
  totalCount?: number;

  // Selection
  selectedKeys?: ReadonlySet<RowKey>;
  defaultSelectedKeys?: Iterable<RowKey>;
  onSelectionChange?: (keys: Set<RowKey>) => void;

  // Column sizing / order / visibility (controlled or uncontrolled)
  columnWidths?: Readonly<Record<string, number>>;
  defaultColumnWidths?: Readonly<Record<string, number>>;
  /** Widths changed (resize release, autofit, `setColumnWidth`). Required to control `columnWidths`. */
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  onColumnResizeStart?: (args: ColumnResizeArgs) => void;
  onColumnResize?: (args: ColumnResizeArgs) => void;
  onColumnResizeEnd?: (args: ColumnResizeArgs) => void;
  columnOrder?: readonly string[];
  defaultColumnOrder?: readonly string[];
  onColumnOrderChange?: (order: string[]) => void;
  columnVisibility?: Readonly<Record<string, boolean>>;
  defaultColumnVisibility?: Readonly<Record<string, boolean>>;
  onColumnVisibilityChange?: (visibility: Record<string, boolean>) => void;

  // Detail rows (Syncfusion `detailTemplate`) — full-width row under an open data row
  detailRowKeys?: ReadonlySet<RowKey>;
  defaultDetailRowKeys?: Iterable<RowKey>;
  onDetailRowKeysChange?: (keys: Set<RowKey>) => void;
  renderDetailRow?: (ctx: FullWidthRowContext<T>) => ReactNode;
  /** Height estimate until a detail row is measured (default 200). */
  detailRowHeight?: number;

  // Row drag & drop (rowDragFeature)
  /**
   * Decide the drop position from the pointer yourself (replaces the default 25/50/25% bands):
   * return a position, another target row + position, or null for "no drop here". Use it for
   * custom seams / band ratios; the placement rules still go in `canDrop`.
   */
  dropPosition?: (args: DropPositionArgs<T>) => DropPositionResult;
  /** Return false to show the drop as not allowed (Syncfusion `rowDrag` + `args.cancel`). */
  canDrop?: (args: RowDropArgs<T>) => boolean;
  /** Return false to cancel (Syncfusion `rowDragStart`). */
  onRowDragStart?: (args: { sourceKeys: RowKey[]; sourceRows: T[] }) => boolean | void;
  /** Apply the move to your data — `moveRows(data, args, mapping)` does it (Syncfusion `rowDrop`). */
  onRowDrop?: (args: RowDropArgs<T>) => void;
  /** Drag finished; `reason` says how (dropped / released over a refused target / cancelled). */
  onRowDragEnd?: (args: RowDragEndArgs) => void;
  /**
   * Custom drag preview. `ctx.invalid` is true while the pointer is over no valid drop target.
   * Return `undefined` to use the built-in preview for these rows (`rowDragFeature({ preview })`).
   * With `preview: 'row'` the preview container is unstyled (no chip padding / border).
   */
  renderDragPreview?: (rows: T[], ctx: DragPreviewContext) => ReactNode;
  /**
   * The drop verdict of the current drag changed: `true` while the pointer is over no valid drop
   * target (outside the grid included; false at drag start and while over the dragged rows).
   */
  onDragValidityChange?: (invalid: boolean) => void;

  // Editing extras (events come from EditEvents)
  editDialogTitle?: (session: EditSession<T>) => ReactNode;

  /** Built-in toolbar items and/or your own nodes (Syncfusion `toolbar`). */
  toolbar?: readonly ToolbarItem[];
  /**
   * `text`: each built-in toolbar button shows its icon and name. `icon`: icon only, with the
   * name in a tooltip on hover / focus (and kept as the button's accessible name).
   * @default 'text'
   */
  toolbarVariant?: ToolbarVariant;
  /** Defaults for toolbar exports (file name, title, scope). */
  exportOptions?: ExportOptions;

  /** Arrow-key cell navigation, F2 edit, Enter next row, Space select/toggle (default true). */
  keyboardNavigation?: boolean;
  onActiveCellChange?: (cell: ActiveCell | null) => void;

  // Events (Syncfusion parity names in comments)
  onRowClick?: (args: RowEventArgs<T>) => void;
  /** Syncfusion `recordDoubleClick`. */
  onRowDoubleClick?: (args: RowEventArgs<T>) => void;
  /** Syncfusion `dataBound`: fires after the rendered row set changes. */
  onDataBound?: (rows: readonly VisibleRow<T>[]) => void;

  /** Replaces `rowDataBound` / `queryCellInfo` row-level class mutations. */
  getRowClassName?: (ctx: RowClassContext<T>) => string | undefined;
  getRowProps?: (ctx: RowClassContext<T>) => HTMLAttributes<HTMLDivElement> | undefined;

  /**
   * Full-width rows (detail panels, inline forms): rows for which this returns true render
   * `renderFullWidthRow` in one cell that stays pinned to the visible viewport width while the
   * grid scrolls horizontally. They are measured, so they can be any height.
   */
  isFullWidthRow?: (row: T) => boolean;
  renderFullWidthRow?: (ctx: FullWidthRowContext<T>) => ReactNode;

  // ---------------------------------------------------------------- look & layout
  /** Translated UI text (Syncfusion `locale` + `L10n.load`); missing keys stay English. */
  localeText?: Partial<GridLocaleText>;
  /** Right-to-left layout (Syncfusion `enableRtl`). */
  enableRtl?: boolean;
  /** Default overflow for all columns (Syncfusion `clipMode`). Columns can override. */
  clipMode?: 'clip' | 'ellipsis' | 'ellipsisWithTooltip';
  /** Wrap text (Syncfusion `allowTextWrap` + `textWrapSettings.wrapMode`); rows grow to fit. */
  textWrap?: 'none' | 'content' | 'header' | 'both';
  /** Zebra rows (Syncfusion `enableAltRow`). */
  enableAltRow?: boolean;
  /** Cell borders (Syncfusion `gridLines`). */
  gridLines?: 'default' | 'both' | 'horizontal' | 'vertical' | 'none';
  /** Keep the first N rows of the view fixed under the header (Syncfusion `frozenRows`). */
  frozenRows?: number;
  /** Card layout for narrow screens (Syncfusion `rowRenderingMode: 'Vertical'`). */
  rowRenderingMode?: 'horizontal' | 'vertical';
  /**
   * Connector lines in the tree column (│ ├ └, and a drop under expanded parents). To draw them
   * in another column, use `<TreeLines>` in a cell template with `ctx.isLastSibling` /
   * `ctx.treeGuides`.
   */
  treeLines?: boolean | 'dashed' | 'solid';
  /** Replace the markup of every data row (Syncfusion `rowTemplate`). */
  rowTemplate?: (ctx: RowTemplateContext<T>) => ReactNode;

  // ---------------------------------------------------------------- zoom & density
  /**
   * Zoom factor, 0.5–2 (controlled). Scales column widths, row heights, text and padding;
   * stored column widths stay at 100%. Toolbar item `'zoom'` or `ref.zoomIn()` change it.
   */
  zoom?: number;
  /** Starting zoom when uncontrolled (default 1). */
  defaultZoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** Ctrl/⌘ + mouse wheel over the grid zooms in 10% steps (default false). */
  wheelZoom?: boolean;
  /** Row height and padding: compact (28px rows), normal (36px), comfortable (44px). */
  density?: GridDensity;
  defaultDensity?: GridDensity;
  onDensityChange?: (density: GridDensity) => void;

  // ---------------------------------------------------------------- hidden rows
  /**
   * Rows the user hid (controlled). A hidden row takes its subtree with it and leaves the view,
   * selection, select-all, footer totals and view exports until shown again. Keys that are not
   * in `data` (yet) are kept.
   */
  hiddenRowKeys?: ReadonlySet<RowKey>;
  defaultHiddenRowKeys?: Iterable<RowKey>;
  onHiddenRowKeysChange?: (keys: Set<RowKey>) => void;

  // ---------------------------------------------------------------- behaviour
  /** Right-click menu (Syncfusion `contextMenuItems`): built-in ids and/or custom items with sub-menus. */
  contextMenuItems?: ReadonlyArray<ContextMenuEntry<T>>;
  /** Ctrl+C includes the header row (Syncfusion `copyHierarchyMode` / `clipboard` headers). */
  copyHeaders?: boolean;
  onCopy?: (args: { text: string; rows: number; cells: number }) => void;
  /** Save sort, filter, grouping, paging and column layout in localStorage (Syncfusion `enablePersistence`). */
  persistKey?: string;
  /** Filter value list from the server (Excel-style filter). */
  getFilterValues?: (field: string) => FilterValuesSource;
  /** Load children on expand (rows flagged by `hasChildrenField`); add them to `data`. */
  onLoadChildren?: (row: T, rowKey: RowKey) => void | Promise<void>;
  /** Infinite scrolling: called near the bottom while `hasMore` (append rows to `data`). */
  onLoadMore?: () => void | Promise<void>;
  hasMore?: boolean;
  /** Rows were dropped into another grid of the same `dropGroup`. */
  onRowDragOut?: (args: RowDropArgs<T>) => void;

  emptyMessage?: ReactNode;
  loading?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
  ref?: Ref<TreeGridApi<T>>;
}

/** Imperative API — covers the Syncfusion TreeGrid methods used by the bowler grids. */
export interface TreeGridApi<T extends GridRowData> {
  // tree
  expandByKey: (key: RowKey) => void;
  collapseByKey: (key: RowKey) => void;
  toggleByKey: (key: RowKey) => void;
  expandAll: () => void;
  collapseAll: () => void;
  isExpanded: (key: RowKey) => boolean;
  getExpandedKeys: () => RowKey[];
  // records
  /** Data of the rows currently in the view (after filter/sort/page). */
  getCurrentViewRecords: () => T[];
  getVisibleRows: () => readonly VisibleRow<T>[];
  getRowByKey: (key: RowKey) => T | undefined;
  getParentKey: (key: RowKey) => RowKey | null;
  /** Index in the current view, or -1 (Syncfusion `getRowIndexByPrimaryKey`). */
  getRowIndexByKey: (key: RowKey) => number;
  getRowElement: (key: RowKey) => HTMLElement | null;
  // scroll
  scrollToRow: (key: RowKey, align?: 'start' | 'center' | 'end' | 'nearest') => void;
  scrollToTop: () => void;
  getScrollState: () => { top: number; left: number };
  restoreScroll: (state: { top: number; left: number }) => void;
  // columns
  getColumnByField: (field: string) => GridColumn<T> | undefined;
  getColumnLayout: () => ColumnLayout<T>;
  getColumnWidths: () => Record<string, number>;
  setColumnWidth: (field: string, width: number) => void;
  resetColumnWidths: () => void;
  getColumnOrder: () => string[];
  setColumnOrder: (order: readonly string[]) => void;
  setColumnVisible: (field: string, visible: boolean) => void;
  /** Reset order, visibility and widths to the `columns` prop. */
  resetColumns: () => void;
  openColumnChooser: (anchor?: HTMLElement) => void;
  // data ops
  setSort: (sort: SortDescriptor[]) => void;
  clearSort: () => void;
  setFilter: (filter: FilterState) => void;
  clearFilter: () => void;
  /** Free-text search (Syncfusion `search(text)`). */
  search: (text: string) => void;
  setGroupBy: (groupBy: string[]) => void;
  setPage: (page: number, pageSize?: number) => void;
  // selection
  /** Select by row key, or by row index in the current view (Syncfusion `selectRow(index)`). */
  selectRow: (keyOrIndex: RowKey | number, additive?: boolean) => void;
  selectAll: () => void;
  clearSelection: () => void;
  getSelectedKeys: () => RowKey[];
  getSelectedRecords: () => T[];
  // keyboard focus
  getActiveCell: () => ActiveCell | null;
  focusCell: (rowKey: RowKey, field?: string) => void;
  // detail rows
  toggleDetailRow: (key: RowKey, open?: boolean) => void;
  getDetailRowKeys: () => RowKey[];
  // editing (editingFeature)
  startEdit: (key: RowKey, field?: string) => void;
  /** Save the open edit (Syncfusion `endEdit`). Resolves false when validation/save failed. */
  endEdit: () => Promise<boolean>;
  cancelEdit: () => void;
  isEditing: () => boolean;
  /**
   * Add a row (Syncfusion `addRecord` + `newRowPosition`): edited inline at `position` in
   * row / cell / batch mode, in the dialog in dialog mode.
   */
  addRow: (defaults?: Partial<T>, options?: AddRowOptions) => void;
  /** Delete rows (asks first when `confirmDelete`); batch mode marks them for `saveBatch`. */
  deleteRows: (keys: readonly RowKey[]) => void;
  saveBatch: () => Promise<boolean>;
  cancelBatch: () => void;
  getBatchChanges: () => BatchSaveArgs<T>;
  // export (libraries load on first use)
  exportToExcel: (options?: ExportOptions) => Promise<Blob>;
  exportToPdf: (options?: ExportOptions) => Promise<Blob>;
  exportToCsv: (options?: ExportOptions) => Promise<Blob>;
  getExportSnapshot: (options?: ExportOptions) => ExportSnapshot<T>;
  /** Print every row (Syncfusion `print()`). */
  print: (options?: ExportOptions) => Promise<void>;
  // layout
  /** Fit columns to their content (Syncfusion `autoFitColumns`). Default: all columns. */
  autoFitColumns: (fields?: readonly string[]) => void;
  /** Expand every row at this depth (0 = roots) — Syncfusion `expandAtLevel`. */
  expandAtLevel: (level: number) => void;
  collapseAtLevel: (level: number) => void;
  /** Expand rows above `level`, collapse the rest. */
  expandToLevel: (level: number) => void;
  // tree editing
  /** Make the rows children of their previous sibling (Syncfusion `indent`). Default: selection. */
  indentRows: (keys?: readonly RowKey[]) => boolean;
  /** Move the rows after their parent (Syncfusion `outdent`). */
  outdentRows: (keys?: readonly RowKey[]) => boolean;
  // cells & clipboard
  getSelectedCells: () => CellAddress[];
  selectCells: (from: CellAddress, to?: CellAddress) => void;
  /** Copy the selected cells (or rows) as TSV (Syncfusion `copy`). */
  copySelection: (withHeaders?: boolean) => Promise<string>;
  /** Paste TSV at the active cell (Syncfusion paste in batch mode). Returns cells applied. */
  paste: (text: string) => Promise<number>;
  /** Forget the persisted state (`persistKey`). */
  clearPersistedState: () => void;
  // zoom & density
  getZoom: () => number;
  /** Set the zoom (clamped to 0.5–2). The first visible row stays in place. */
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  getDensity: () => GridDensity;
  setDensity: (density: GridDensity) => void;
  // hidden rows
  /** Hide rows (default: the selected rows in view, else the active row). */
  hideRows: (keys?: readonly RowKey[]) => void;
  showRows: (keys: readonly RowKey[]) => void;
  showAllRows: () => void;
  getHiddenRowKeys: () => RowKey[];
  isRowHidden: (key: RowKey) => boolean;
  // misc
  /** Force a re-render (data is normally reactive; kept for Syncfusion `refresh()` call sites). */
  refresh: () => void;
  getElement: () => HTMLDivElement | null;
}
