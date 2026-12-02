/**
 * RdsTreeGrid core types — framework-free (no React imports except type-only ReactNode).
 *
 * PORTABILITY: everything under `rds-comp-tree-grid/` may import only `react`, `react-dom`,
 * `@mui/*` and `@dnd-kit/*`. Never import app code (react-core, pages, utils, elements).
 */
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

/** Any row object. Rows are never mutated by the grid. */
export type GridRowData = object;

export type RowKey = string;

export type SortDirection = 'asc' | 'desc';

export interface SortDescriptor {
  field: string;
  direction: SortDirection;
}

export type ColumnDataType = 'string' | 'number' | 'date' | 'boolean';

export type FilterOperator =
  | 'contains'
  | 'notContains'
  | 'equals'
  | 'notEquals'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  /** Value is not in `value` (array). Used by the value list when it shows only some values. */
  | 'notIn'
  | 'isEmpty'
  | 'isNotEmpty';

export interface ColumnFilter {
  field: string;
  operator: FilterOperator;
  value?: unknown;
  /** Upper bound for `between`. */
  value2?: unknown;
}

export interface FilterState {
  /** Column predicates (AND-ed). */
  columns: ColumnFilter[];
  /** Free-text search across searchable columns (OR across columns). */
  search?: string;
}

/**
 * How filtering behaves on tree data.
 * - `ancestors`: keep matches plus their ancestors (Syncfusion TreeGrid "Parent" hierarchy mode).
 * - `ancestorsAndDescendants`: also keep the whole subtree of a match ("Both").
 * - `none`: only matching rows, shown flat (no hierarchy).
 */
export type TreeFilterMode = 'ancestors' | 'ancestorsAndDescendants' | 'none';

export type AggregateType = 'sum' | 'avg' | 'min' | 'max' | 'count';

export type AggregateFn = (values: unknown[]) => unknown;

/** Row node produced by the row model. Synthetic group rows use `kind: 'group'`. */
export interface RowNode<T extends GridRowData = GridRowData> {
  kind: 'data';
  key: RowKey;
  data: T;
  parentKey: RowKey | null;
  depth: number;
  childKeys: RowKey[];
  /** Position in a depth-first walk of the source data (stable sort tie-breaker). */
  sourceIndex: number;
}

export interface GroupNode {
  kind: 'group';
  key: RowKey;
  field: string;
  value: unknown;
  depth: number;
  /** Number of data rows (leaf rows of the grouped level) inside the group. */
  count: number;
  aggregates: Record<string, unknown>;
  parentKey: RowKey | null;
}

export interface RowModel<T extends GridRowData = GridRowData> {
  /** key → node */
  nodes: Map<RowKey, RowNode<T>>;
  /** Root keys in source order. */
  rootKeys: RowKey[];
  /** True when any node has children. */
  isTree: boolean;
  /** Keys whose parent id pointed to a missing row (rendered as roots). */
  orphanKeys: RowKey[];
}

/** Synthetic per-parent summary row (Syncfusion `showChildSummary`). */
export interface SummaryNode {
  kind: 'summary';
  key: RowKey;
  /** Parent whose direct children are aggregated. */
  parentKey: RowKey;
  count: number;
  aggregates: Record<string, unknown>;
}

/** Synthetic detail row rendered under an open data row (`detailRowKeys`). */
export interface DetailNode<T extends GridRowData = GridRowData> {
  kind: 'detail';
  key: RowKey;
  /** Key of the data row that owns this detail row. */
  parentKey: RowKey;
  data: T;
}

/** One rendered row after filter/sort/group/flatten (and before paging/virtualization). */
export interface VisibleRow<T extends GridRowData = GridRowData> {
  key: RowKey;
  node: RowNode<T> | GroupNode | DetailNode<T> | SummaryNode;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  /** 0-based index in the full visible list. */
  index: number;
  /** Last child of its parent in the current view (tree lines: └ instead of ├). */
  lastSibling?: boolean;
  /**
   * Tree-line guides: bit `i` is set when a vertical line passes through this row at level `i`
   * (the ancestor at depth `i + 1` has more children below). See `TreeLines`.
   */
  guides?: number;
}

export interface CellContext<T extends GridRowData = GridRowData> {
  row: T;
  rowKey: RowKey;
  value: unknown;
  column: GridColumn<T>;
  depth: number;
  rowIndex: number;
  expanded: boolean;
  hasChildren: boolean;
  /** Last child of its parent in the current view (for drawing tree lines). */
  isLastSibling: boolean;
  /** Tree-line guides bitmask (see `VisibleRow.guides`); pass to `<TreeLines>`. */
  treeGuides: number;
}

export interface HeaderContext<T extends GridRowData = GridRowData> {
  column: GridColumn<T>;
  sortDirection: SortDirection | null;
  /** 1-based position in a multi-sort, or null. */
  sortIndex: number | null;
}

export interface GroupRowContext {
  group: GroupNode;
  expanded: boolean;
}

/** Context for a full-width row (Syncfusion `detailTemplate` / row-spanning templates). */
export interface FullWidthRowContext<T extends GridRowData = GridRowData> {
  row: T;
  rowKey: RowKey;
  depth: number;
  rowIndex: number;
}

export interface GridColumn<T extends GridRowData = GridRowData> {
  /** Unique column id; also the default data key. */
  field: string;
  headerText?: ReactNode;
  /** Plain-text header for export / aria when `headerText` is not a string. */
  headerLabel?: string;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  visible?: boolean;
  /** Prefer the grid-level `frozenColumns` count for Syncfusion parity. */
  frozen?: 'left' | 'right';
  textAlign?: 'left' | 'center' | 'right';
  type?: ColumnDataType;
  /** Read the value (default: `row[field]`). Used by sort, filter, group, export. */
  valueGetter?: (row: T) => unknown;
  /**
   * Number format (Syncfusion `format`): `'N2'` number, `'C2'` currency (USD; `'C2:EUR'` for
   * others), `'P1'` percent of a 0–1 value, or `Intl.NumberFormatOptions`.
   */
  numberFormat?: string | Intl.NumberFormatOptions;
  /** Date format, e.g. `{ dateStyle: 'medium' }`. */
  dateFormat?: Intl.DateTimeFormatOptions;
  /** Overflow (Syncfusion `clipMode`). `ellipsisWithTooltip` shows the full text on hover. */
  clipMode?: 'clip' | 'ellipsis' | 'ellipsisWithTooltip';
  /** Wrap this column's text; rows grow to fit (see the grid's `textWrap`). */
  wrap?: boolean;
  /** Merge this cell down over N rows (Syncfusion `queryCellInfo` rowSpan). 1 = none. */
  rowSpan?: (ctx: CellContext<T>) => number;
  /** Merge this cell across N columns (Syncfusion `queryCellInfo` colSpan). 1 = none. */
  colSpan?: (ctx: CellContext<T>) => number;
  /**
   * Content may draw over the cells to its right, above them (spreadsheet-style text overflow) —
   * e.g. a section label or an inline form wider than its column. The cell keeps its width and
   * stays pinned (unlike `colSpan`, which widens the cell and so cannot stay sticky while the
   * row scrolls). Make sure the covered cells are empty for that row.
   */
  overflow?: boolean | ((ctx: CellContext<T>) => boolean);
  /**
   * Stacked header (Syncfusion stacked columns): a column with `columns` is a header group;
   * its `field` is only an id. Only leaf columns hold data.
   */
  columns?: GridColumn<T>[];
  /** Display/export text formatter. */
  format?: (value: unknown, row: T) => string;
  /** Value written by Excel/PDF/CSV export (default: numbers/dates raw, else `format` text). */
  exportValue?: (row: T) => string | number | boolean | Date | null | undefined;
  /** Leave out of exports (e.g. action / drag columns). */
  excludeFromExport?: boolean;
  /** Cell template (Syncfusion `template`). */
  cell?: (ctx: CellContext<T>) => ReactNode;
  /** Header template (Syncfusion `headerTemplate`). */
  header?: (ctx: HeaderContext<T>) => ReactNode;
  /** Replaces Syncfusion `queryCellInfo` class mutations. */
  cellClassName?: string | ((ctx: CellContext<T>) => string | undefined);
  /** Replaces `customAttributes` / `queryCellInfo` attribute writes. */
  cellProps?: (ctx: CellContext<T>) => HTMLAttributes<HTMLDivElement> | undefined;
  cellStyle?: CSSProperties | ((ctx: CellContext<T>) => CSSProperties | undefined);
  headerClassName?: string;
  allowSorting?: boolean;
  allowFiltering?: boolean;
  allowResizing?: boolean;
  allowGrouping?: boolean;
  /** Editable when an editing feature is on (default true). Function form decides per row. */
  allowEditing?: boolean | ((row: T) => boolean);
  /** Column chooser may hide it (default true). */
  allowHiding?: boolean;
  /** Header drag may move it (default true). */
  allowReordering?: boolean;
  /** Include in free-text search (default: true for string columns). */
  searchable?: boolean;
  sortComparator?: (a: unknown, b: unknown, rowA: T, rowB: T) => number;
  /** Aggregate shown on group rows. */
  aggregate?: AggregateType | AggregateFn;

  // ---- editing (editingFeature)
  /** Built-in editor (default from `type`: number → number, date → date, boolean → checkbox). */
  editType?: EditType;
  /** Options for `editType: 'select'` (also used by the filter value list). */
  editOptions?: ReadonlyArray<{ value: unknown; label: string }>;
  /** Custom editor (Syncfusion `editTemplate`). Call `onChange`; Enter/Escape are handled. */
  editor?: (ctx: EditorContext<T>) => ReactNode;
  /** Build the updated row (default `{ ...row, [field]: value }`). */
  valueSetter?: (row: T, value: unknown) => T;
  /** Return an error message to block saving (Syncfusion `validationRules`). */
  validate?: (value: unknown, row: T) => string | null | undefined;
  required?: boolean;
  /** Initial value for rows created with `addRow`. */
  defaultValue?: unknown;

  // ---- footer (footerFeature)
  /** Footer aggregate (Syncfusion `AggregateColumnDirective`). */
  footerAggregate?: AggregateType | AggregateFn;
  /** Footer template; receives the aggregate value. */
  footer?: (ctx: FooterContext<T>) => ReactNode;
}

export type EditType = 'text' | 'textarea' | 'number' | 'date' | 'boolean' | 'select';

export interface EditorContext<T extends GridRowData = GridRowData> {
  row: T;
  rowKey: RowKey;
  column: GridColumn<T>;
  field: string;
  /** Current draft value. */
  value: unknown;
  onChange: (value: unknown) => void;
  /**
   * Set another field of the row being edited (saved with it; it need not be a column), e.g. a
   * Plan editor that also writes the matching Actual.
   */
  setField: (field: string, value: unknown) => void;
  /** Save (cell mode) / save the row (row mode). */
  commit: () => void;
  cancel: () => void;
  error?: string;
  autoFocus: boolean;
}

export interface FooterContext<T extends GridRowData = GridRowData> {
  column: GridColumn<T>;
  value: unknown;
  /** Rows the aggregate was computed from. */
  rows: readonly T[];
}

/** Normalized column with resolved width and layout position. */
export interface ResolvedColumn<T extends GridRowData = GridRowData> {
  column: GridColumn<T>;
  /** Index into the visible column list. */
  index: number;
  /** Rendered width in px (the column width × zoom). */
  width: number;
  /** Width at 100% zoom: what is stored, persisted, exported and reported in events. */
  baseWidth: number;
  pin: 'left' | 'center' | 'right';
  /** Sticky offset for pinned columns, or absolute x for center columns. */
  offset: number;
}

export interface TreeMapping<T extends GridRowData = GridRowData> {
  rowKey: (keyof T & string) | ((row: T) => RowKey);
  /** Nested children field (Syncfusion `childMapping`). */
  childrenField?: string;
  /** Flat self-referencing parent id field (Syncfusion `parentIdMapping`). */
  parentIdField?: string;
  /** Boolean field that marks a row as initially expanded (Syncfusion `expandStateMapping`). */
  expandedField?: string;
  /**
   * Boolean field: the row has children that are not loaded yet (Syncfusion `hasChildMapping`,
   * load on demand). Expanding it calls `onLoadChildren`.
   */
  hasChildrenField?: string;
}
