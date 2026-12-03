/**
 * RdsTreeGrid — in-house replacement for Syncfusion TreeGrid.
 * Lightweight, virtualized, tree-aware data grid built on React 19 (+ MUI for menus/dialogs/
 * pager, dnd-kit for row drag).
 *
 * See ../README.md for usage and ../FEATURE-PARITY.md for the Syncfusion feature map.
 */
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { toTsv, parseTsv } from '../core/clipboard';
import {
  clampColumnWidth,
  columnCssVars,
  resolveColumnLayout,
  type ColumnFill,
} from '../core/column-layout';
import { applyColumnState, moveColumn } from '../core/column-state';
import { applyDraft, isColumnEditable } from '../core/edit';
import {
  COLLAPSED_ALL,
  createRowIndex,
  EXPANDED_ALL,
  expandedKeyList,
  expansionFromKeys,
  flattenVisibleRows,
  type RowIndex,
  isKeyExpanded,
  setKeyExpanded,
  setKeysExpanded,
  type ExpansionState,
} from '../core/flatten';
import { checkStateOf, partialAncestors, toggleChecked } from '../core/hierarchy-select';
import { collectAncestorKeys } from '../core/row-model';
import { buildHeaderGroupRows, flattenColumns } from '../core/stacked-columns';
import { resolveIndent, resolveOutdent, type DropPlacement } from '../core/tree-move';
import type {
  ColumnFilter,
  FilterState,
  GridColumn,
  GridRowData,
  RowKey,
  RowNode,
  SortDescriptor,
  VisibleRow,
} from '../core/types';
import { formatCellValue, getCellValue } from '../core/values';
import { createFixedRowLayout, createVariableRowLayout } from '../core/virtualizer';
import { resolveFeatures } from '../features';
import type { ExportOptions, ExportRow, ExportSnapshot } from '../export';
import { SelectAllCheckbox, RowCheckbox } from './BuiltInCells';
import { GridRtlContext, joinClasses, TOTAL_WIDTH_VAR } from './cell-layout';
import { cellId, DRAG_COLUMN_FIELD } from './constants';
import { ConfirmDeleteDialog, EditDialog } from './editing/EditDialog';
import {
  isNewRowKey,
  NEW_ROW_KEY,
  useEditing,
  type BatchSaveArgs,
  type NewRowPlacement,
  type NewRowPosition,
} from './editing/useEditing';
import {
  GridCheckboxContext,
  GridEditContext,
  type GridCheckboxContextValue,
} from './grid-context';
import { GridFooter } from './GridFooter';
import { GridHeader } from './GridHeader';
import { GridTooltipLayer } from './GridTooltip';
import { GridHScrollbar } from './GridHScrollbar';
import { GridPager } from './GridPager';
import { GridRow, type RowEditView } from './GridRow';
import { GridToolbar } from './GridToolbar';
import {
  AddIcon,
  AutoFitIcon,
  ClearIcon,
  CollapseAllIcon,
  CopyIcon,
  CsvIcon,
  DeleteIcon,
  EditIcon,
  ExcelIcon,
  ExpandAllIcon,
  HideIcon,
  IndentIcon,
  OutdentIcon,
  PdfIcon,
  PrintIcon,
  SaveIcon,
  ShowIcon,
  SortAscIcon,
  SortDescIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './icons';
import { GridLocaleContext, mergeLocaleText } from './locale';
import { ColumnChooser } from './menus/ColumnChooser';
import { ColumnMenu } from './menus/ColumnMenu';
import {
  ContextMenu,
  type ContextMenuContext,
  type ContextMenuEntry,
  type ContextMenuItem,
} from './menus/ContextMenu';
import { FilterBar } from './menus/FilterBar';
import { GroupPanel } from './menus/GroupPanel';
import { clearGridState, loadGridState, saveGridState } from './persistence';
import { computeSpans, hasSpanColumns } from './spans';
import type { ActiveCell, CellAddress, RdsTreeGridProps, TreeGridApi } from './types';
import { useControllableState } from './useControllableState';
import { useGridPipeline } from './useGridPipeline';
import { useRowMeasurer } from './useRowMeasurer';
import { useVirtualRanges } from './useVirtualRanges';
import { clampZoom, DENSITY_SCALE, scalePx, ZOOM_STEP, type GridDensity } from './view';
import '../styles/rds-comp-tree-grid.scss';

const EMPTY_SORT: readonly SortDescriptor[] = [];
const EMPTY_FILTER: FilterState = { columns: [] };
const EMPTY_GROUP: readonly string[] = [];
const EMPTY_KEYS: ReadonlySet<RowKey> = new Set();
const EMPTY_WIDTHS: Readonly<Record<string, number>> = {};
const EMPTY_ORDER: readonly string[] = [];
const EMPTY_VISIBILITY: Readonly<Record<string, boolean>> = {};
const EMPTY_KEY_LIST: RowKey[] = [];
/** Call a consumer callback now (synchronously) and turn a throw or rejection into a rejection. */
function callSafely(fn: () => unknown): Promise<unknown> {
  try {
    return Promise.resolve(fn());
  } catch (error) {
    return Promise.reject(error);
  }
}

const DEFAULT_ROW_HEIGHT = 36;
const DEFAULT_DETAIL_HEIGHT = 200;
/** Field of the built-in checkbox column (selectionFeature({ checkbox: true })). */
export const CHECKBOX_COLUMN_FIELD = '__rtgCheck';
export { DRAG_COLUMN_FIELD };
const isSyntheticField = (f: string) => f === DRAG_COLUMN_FIELD || f === CHECKBOX_COLUMN_FIELD;

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Insert unsaved new rows (inline add / pending batch adds) at their positions. */
function insertNewRows<T extends GridRowData>(
  rows: VisibleRow<T>[],
  pending: ReadonlyArray<{ key: RowKey; row: T; placement: NewRowPlacement }>,
  model: { nodes: Map<RowKey, RowNode<T>> }
): VisibleRow<T>[] {
  if (!pending.length) return rows;
  let out = rows.slice();
  for (const p of pending) {
    const { position, targetKey, parentKey } = p.placement;
    const targetIdx = targetKey === null ? -1 : out.findIndex((r) => r.key === targetKey);
    const target = targetIdx >= 0 ? out[targetIdx] : undefined;
    let at = 0;
    let depth = parentKey === null ? 0 : (model.nodes.get(parentKey)?.depth ?? -1) + 1;
    if (position === 'bottom') at = out.length;
    else if (position === 'above' && target) {
      at = targetIdx;
      depth = target.depth;
    } else if (position === 'below' && target) {
      at = targetIdx + 1;
      while (at < out.length && out[at].depth > target.depth) at++;
      depth = target.depth;
    } else if (position === 'child' && target) {
      at = targetIdx + 1;
      depth = target.depth + 1;
    }
    const node: RowNode<T> = {
      kind: 'data',
      key: p.key,
      data: p.row,
      parentKey,
      depth: Math.max(0, depth),
      childKeys: [],
      sourceIndex: -1,
    };
    const vr: VisibleRow<T> = {
      key: p.key,
      node,
      depth: node.depth,
      hasChildren: false,
      expanded: false,
      index: target?.index ?? 0,
    };
    out = [...out.slice(0, at), vr, ...out.slice(at)];
  }
  return out;
}

// million-ignore
export function RdsTreeGrid<T extends GridRowData>(props: RdsTreeGridProps<T>) {
  const {
    data,
    columns,
    rowKey,
    childrenField,
    parentIdField,
    expandedField,
    hasChildrenField,
    frozenColumns = 0,
    rowHeight: baseRowHeight = DEFAULT_ROW_HEIGHT,
    height = '100%',
    width = '100%',
    indent: baseIndent = 16,
    enableHover = true,
    loading = false,
    keyboardNavigation = true,
    enableRtl = false,
    clipMode = 'ellipsis',
    textWrap = 'none',
    gridLines = 'default',
    persistKey,
  } = props;
  const rtl = enableRtl;
  const vertical = props.rowRenderingMode === 'vertical';
  const locale = useMemo(() => mergeLocaleText(props.localeText), [props.localeText]);
  const emptyMessage = props.emptyMessage ?? locale.noRecords;

  const features = useMemo(() => resolveFeatures(props.features), [props.features]);
  /** The page scrolls vertically (see `externalScroll`): every row is rendered, no windowing. */
  const externalScroll = Boolean(props.externalScroll);
  /** `externalScroll.scrollX: 'parent'`: header / frozen columns are CSS-sticky to the page. */
  const externalScrollXParent =
    typeof props.externalScroll === 'object' && props.externalScroll.scrollX === 'parent';
  const virt = externalScroll ? undefined : features.virtualization;
  const paging = features.paging;
  const editingFeature = features.editing;
  const rowDrag = features.rowDrag;
  const selection = features.selection;
  const selectionMode = selection?.mode;
  const cellUnit = selection?.unit === 'cell' || selection?.unit === 'both';
  const rowUnit = selection ? selection.unit !== 'cell' : false;

  // Keep latest props for stable callbacks / imperative API.
  const propsRef = useRef(props);
  propsRef.current = props;
  const reactId = useId();
  const idPrefix = props.id ?? `rtg${reactId.replace(/[^a-zA-Z0-9]/g, '')}`;

  // ---------------------------------------------------------------- state
  // Saved state is validated against the current columns; a restored value wins over the
  // default* props (those are the starting point when nothing was saved).
  const [persisted] = useState(() =>
    loadGridState(persistKey, new Set(flattenColumns(props.columns).leaves.map((c) => c.field)))
  );
  // Expansion: controlled through `expandedKeys`, otherwise internal. Every change is reported
  // through `onExpandedKeysChange` as a plain key list.
  const [internalExpansion, setInternalExpansion] = useState<ExpansionState>(() => {
    // million-ignore
    const base = props.defaultExpandAll ? EXPANDED_ALL : COLLAPSED_ALL;
    return props.defaultExpandedKeys
      ? setKeysExpanded(base, props.defaultExpandedKeys, true)
      : base;
  });
  const controlledExpandedKeys = props.expandedKeys;
  const isExpansionControlled = controlledExpandedKeys !== undefined;
  const controlledExpansion = useMemo(
    () => (controlledExpandedKeys ? expansionFromKeys(controlledExpandedKeys) : null),
    [controlledExpandedKeys]
  );
  const expansion = controlledExpansion ?? internalExpansion;
  /** Latest expansion, also updated by setExpansion so several updates in one tick compose. */
  const latestExpansion = useRef(expansion);
  latestExpansion.current = expansion;
  /** Keys that can expand (parents and lazy-load rows), for reporting after expandAll. */
  const expandableKeysRef = useRef<() => Iterable<RowKey>>(() => []);
  const expansionControlledRef = useRef(isExpansionControlled);
  expansionControlledRef.current = isExpansionControlled;
  // Stable like a useState setter: the imperative API and toggleRow capture it.
  const setExpansion = useCallback(
    (next: ExpansionState | ((prev: ExpansionState) => ExpansionState)) => {
      const prev = latestExpansion.current;
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (resolved === prev) return;
      latestExpansion.current = resolved;
      if (!expansionControlledRef.current) setInternalExpansion(resolved);
      const onChange = propsRef.current.onExpandedKeysChange;
      if (onChange) onChange(expandedKeyList(resolved, expandableKeysRef.current));
    },
    []
  );
  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<RowKey>>(EMPTY_KEYS);

  const [sort, setSort] = useControllableState<readonly SortDescriptor[]>(
    props.sort,
    persisted?.sort ?? props.defaultSort ?? EMPTY_SORT,
    (s) => propsRef.current.onSortChange?.([...s])
  );
  const [filter, setFilterState] = useControllableState<FilterState>(
    props.filter,
    persisted?.filter ?? props.defaultFilter ?? EMPTY_FILTER,
    (f) => propsRef.current.onFilterChange?.(f)
  );
  const [groupBy, setGroupBy] = useControllableState<readonly string[]>(
    props.groupBy,
    persisted?.groupBy ?? props.defaultGroupBy ?? EMPTY_GROUP,
    (g) => propsRef.current.onGroupByChange?.([...g])
  );
  const featurePageSize = paging?.pageSize;
  const [pageSize, setPageSize] = useState(
    () => props.pageSize ?? persisted?.pageSize ?? featurePageSize ?? 50
  );
  // Paging turned on (or its pageSize changed) after mount: use the feature's page size.
  const [seenFeaturePageSize, setSeenFeaturePageSize] = useState(featurePageSize);
  if (seenFeaturePageSize !== featurePageSize) {
    setSeenFeaturePageSize(featurePageSize);
    if (featurePageSize !== undefined) setPageSize(featurePageSize);
  }
  const effectivePageSize = props.pageSize ?? pageSize;
  const [page, setPageState] = useControllableState<number>(
    props.page,
    persisted?.page ?? props.defaultPage ?? 1,
    (p) => propsRef.current.onPageChange?.(p, pageSizeRef.current)
  );
  const pageSizeRef = useRef(effectivePageSize);
  pageSizeRef.current = effectivePageSize;

  const [selectedKeys, setSelectedKeys] = useControllableState<ReadonlySet<RowKey>>(
    props.selectedKeys,
    () => (props.defaultSelectedKeys ? new Set(props.defaultSelectedKeys) : EMPTY_KEYS),
    (k) => propsRef.current.onSelectionChange?.(new Set(k))
  );
  const [widths, setWidths] = useControllableState<Readonly<Record<string, number>>>(
    props.columnWidths,
    persisted?.columnWidths ?? props.defaultColumnWidths ?? EMPTY_WIDTHS,
    (w) => propsRef.current.onColumnWidthsChange?.({ ...w })
  );
  const [columnOrder, setColumnOrder] = useControllableState<readonly string[]>(
    props.columnOrder,
    persisted?.columnOrder ?? props.defaultColumnOrder ?? EMPTY_ORDER,
    (o) => propsRef.current.onColumnOrderChange?.([...o])
  );
  const [columnVisibility, setColumnVisibility] = useControllableState<
    Readonly<Record<string, boolean>>
  >(
    props.columnVisibility,
    persisted?.columnVisibility ?? props.defaultColumnVisibility ?? EMPTY_VISIBILITY,
    (v) => propsRef.current.onColumnVisibilityChange?.({ ...v })
  );
  const [detailKeys, setDetailKeys] = useControllableState<ReadonlySet<RowKey>>(
    props.detailRowKeys,
    () => (props.defaultDetailRowKeys ? new Set(props.defaultDetailRowKeys) : EMPTY_KEYS),
    (k) => propsRef.current.onDetailRowKeysChange?.(new Set(k))
  );
  const [zoomState, setZoomState] = useControllableState<number>(
    props.zoom === undefined ? undefined : clampZoom(props.zoom),
    () => clampZoom(persisted?.zoom ?? props.defaultZoom ?? 1),
    (z) => propsRef.current.onZoomChange?.(z)
  );
  const zoom = clampZoom(zoomState);
  const setZoom = useCallback(
    (next: number | ((prev: number) => number)) =>
      setZoomState((prev) => clampZoom(typeof next === 'function' ? next(prev) : next)),
    [setZoomState]
  );
  const [density, setDensity] = useControllableState<GridDensity>(
    props.density,
    persisted?.density ?? props.defaultDensity ?? 'normal',
    (d) => propsRef.current.onDensityChange?.(d)
  );
  const [hiddenKeys, setHiddenKeys] = useControllableState<ReadonlySet<RowKey>>(
    props.hiddenRowKeys,
    () =>
      persisted?.hiddenRowKeys
        ? new Set(persisted.hiddenRowKeys)
        : props.defaultHiddenRowKeys
          ? new Set(props.defaultHiddenRowKeys)
          : EMPTY_KEYS,
    (k) => propsRef.current.onHiddenRowKeysChange?.(new Set(k))
  );
  /** Row height / indent factor: zoom × density (column widths only follow zoom). */
  const rowScale = zoom * DENSITY_SCALE[density];
  const rowHeight = useMemo(
    () =>
      typeof baseRowHeight === 'function'
        ? (vr: VisibleRow<T>) => scalePx(baseRowHeight(vr), rowScale)
        : scalePx(baseRowHeight, rowScale),
    [baseRowHeight, rowScale]
  );
  const indent = Math.round(baseIndent * zoom);
  const [active, setActive] = useState<ActiveCell | null>(null);
  const [cellSel, setCellSel] = useState<{ anchor: CellAddress; focus: CellAddress } | null>(null);
  const [menu, setMenu] = useState<{ field: string; anchor: HTMLElement } | null>(null);
  const [chooserAnchor, setChooserAnchor] = useState<HTMLElement | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    ctx: ContextMenuContext<T>;
  } | null>(null);
  const [loadingKeys, setLoadingKeys] = useState<ReadonlySet<RowKey>>(EMPTY_KEYS);
  /** Rows whose children are being loaded right now (sync guard; state updates are async). */
  const loadingChildren = useRef(new Set<RowKey>());
  const [loadingMore, setLoadingMore] = useState(false);
  const [, forceRender] = useReducer((x: number) => x + 1, 0);

  // Persistence (Syncfusion enablePersistence).
  useEffect(() => {
    if (!persistKey) return;
    saveGridState(persistKey, {
      sort: [...sort],
      filter,
      groupBy: [...groupBy],
      page,
      pageSize: effectivePageSize,
      columnOrder: [...columnOrder],
      columnVisibility: { ...columnVisibility },
      columnWidths: { ...widths },
      zoom,
      density,
      hiddenRowKeys: [...hiddenKeys],
    });
  }, [
    persistKey,
    sort,
    filter,
    groupBy,
    page,
    effectivePageSize,
    columnOrder,
    columnVisibility,
    widths,
    zoom,
    density,
    hiddenKeys,
  ]);

  // ------------------------------------------------------------- columns
  const flat = useMemo(() => flattenColumns(columns), [columns]);
  const stateColumns = useMemo(
    () => applyColumnState(flat.leaves, { order: columnOrder, visibility: columnVisibility }),
    [flat, columnOrder, columnVisibility]
  );
  const DragHandle = rowDrag?.handleColumn ? rowDrag.Handle : null;
  const dragColumnWidth = rowDrag?.handleColumnWidth ?? 32;
  const canDragRow = rowDrag?.canDragRow;
  const handleIcon = rowDrag?.handleIcon;
  const checkboxCol = Boolean(selection?.checkbox);
  const gridColumns = useMemo<readonly GridColumn<T>[]>(() => {
    const synthetic: GridColumn<T>[] = [];
    const base: Partial<GridColumn<T>> = {
      frozen: 'left',
      allowSorting: false,
      allowResizing: false,
      allowEditing: false,
      allowHiding: false,
      allowReordering: false,
      allowFiltering: false,
      allowGrouping: false,
      searchable: false,
      excludeFromExport: true,
      textAlign: 'center',
      valueGetter: () => null,
    };
    if (DragHandle) {
      synthetic.push({
        ...base,
        field: DRAG_COLUMN_FIELD,
        headerText: '',
        headerLabel: 'Drag',
        width: dragColumnWidth,
        minWidth: dragColumnWidth,
        cellClassName: 'rtg__cell--drag',
        // `canDragRow` false: no handle (the drag is refused too, see onRowDragStart below).
        cell: (ctx) =>
          isNewRowKey(ctx.rowKey) || (canDragRow && !canDragRow(ctx.row)) ? null : (
            <DragHandle rowKey={ctx.rowKey}>{handleIcon}</DragHandle>
          ),
      });
    }
    if (checkboxCol) {
      synthetic.push({
        ...base,
        field: CHECKBOX_COLUMN_FIELD,
        headerText: '',
        headerLabel: 'Select',
        width: 40,
        minWidth: 40,
        cellClassName: 'rtg__cell--check',
        header: () => <SelectAllCheckbox />,
        cell: (ctx) => (isNewRowKey(ctx.rowKey) ? null : <RowCheckbox rowKey={ctx.rowKey} />),
      });
    }
    return synthetic.length ? [...synthetic, ...stateColumns] : stateColumns;
  }, [DragHandle, dragColumnWidth, checkboxCol, stateColumns, canDragRow, handleIcon]);

  // Row drag: `canDragRow` also refuses drags that carry a non-draggable row (e.g. selection).
  const onRowDragStartGated = useCallback(
    (args: { sourceKeys: RowKey[]; sourceRows: T[] }) => {
      if (canDragRow && args.sourceRows.some((row) => !canDragRow(row))) return false;
      return propsRef.current.onRowDragStart?.(args);
    },
    [canDragRow]
  );
  const syntheticCount = (DragHandle ? 1 : 0) + (checkboxCol ? 1 : 0);
  const effectiveFrozen = syntheticCount ? frozenColumns + syntheticCount : frozenColumns;

  // ------------------------------------------------------------- pipeline
  const hasLazyChildren = useMemo(
    () =>
      hasChildrenField
        ? (n: RowNode<GridRowData>) =>
            (n.data as Record<string, unknown>)[hasChildrenField] === true
        : undefined,
    [hasChildrenField]
  );
  const pipeline = useGridPipeline<T>({
    data,
    mapping: { rowKey, childrenField, parentIdField },
    columns: gridColumns,
    features,
    sort,
    filter,
    groupBy,
    expansion,
    collapsedGroups,
    page,
    pageSize: effectivePageSize,
    detailKeys,
    hasLazyChildren,
    hiddenKeys,
  });
  const { model, groups, includedKeys } = pipeline;
  expandableKeysRef.current = function* expandableKeys() {
    for (const node of model.nodes.values()) {
      if (node.childKeys.length > 0 || hasLazyChildren?.(node)) yield node.key;
    }
  };
  /**
   * Selected rows that pass the current filter. Selection survives filtering, but bulk actions
   * (Delete, toolbar Edit, select-all state) only ever act on rows the user can see.
   */
  const selectedInView = useMemo(
    () =>
      [...selectedKeys].filter((k) => (includedKeys ? includedKeys.has(k) : model.nodes.has(k))),
    [selectedKeys, includedKeys, model]
  );

  // expandedField (Syncfusion expandStateMapping): expand flagged rows the first time we see them.
  const seenExpandFlags = useRef(new Set<RowKey>());
  useEffect(() => {
    if (!expandedField || isExpansionControlled) return;
    const keys: RowKey[] = [];
    for (const node of model.nodes.values()) {
      if (seenExpandFlags.current.has(node.key)) continue;
      seenExpandFlags.current.add(node.key);
      if ((node.data as Record<string, unknown>)[expandedField] === true) keys.push(node.key);
    }
    if (keys.length) setExpansion((prev) => setKeysExpanded(prev, keys, true));
  }, [model, expandedField, isExpansionControlled, setExpansion]);

  // `fillWidth`: width + mode the columns fill, measured with the scroller (see the effect after
  // `writeColumnVars`). Null: no stretch.
  const [columnFill, setColumnFill] = useState<ColumnFill | null>(null);
  const hasFillWidth = Boolean(props.fillWidth);
  const colLayout = useMemo(
    () => resolveColumnLayout(gridColumns, widths, effectiveFrozen, zoom, columnFill),
    [gridColumns, widths, effectiveFrozen, zoom, columnFill]
  );
  /** Column geometry as CSS variables on the root (cells read widths through var()). */
  const colVars = useMemo(() => columnCssVars(colLayout), [colLayout]);
  /** Navigable / editable fields in display order (no synthetic columns). */
  const navFields = useMemo(
    () => colLayout.columns.map((rc) => rc.column.field).filter((f) => !isSyntheticField(f)),
    [colLayout]
  );
  const groupRows = useMemo(
    () => (flat.depth ? buildHeaderGroupRows(colLayout, flat.groupsOf, flat.depth) : undefined),
    [colLayout, flat]
  );

  const treeColumnField =
    props.treeColumnField === null
      ? undefined
      : (props.treeColumnField ??
        (model.isTree || groups.size > 0 || hasChildrenField ? navFields[0] : undefined));

  // --------------------------------------------------------------- editing
  const latestRef = useRef<{
    model: typeof model;
    rows: VisibleRow<T>[];
    colLayout: typeof colLayout;
    navFields: string[];
    rowIndexByKey: RowIndex;
    pendingRows: Map<RowKey, T>;
  }>(null!);

  const resolvePlacement = (
    position: NewRowPosition,
    targetKey: RowKey | null
  ): NewRowPlacement | null => {
    const L = latestRef.current;
    // Source (data) order: the consumer inserts at `index` into its own data, which still holds
    // filtered-out and hidden rows.
    const kids = (p: RowKey | null): readonly RowKey[] =>
      p === null ? L.model.rootKeys : (L.model.nodes.get(p)?.childKeys ?? []);
    const target = targetKey !== null ? L.model.nodes.get(targetKey) : undefined;
    switch (position) {
      case 'top':
        return { position, targetKey: null, parentKey: null, index: 0 };
      case 'bottom':
        return { position, targetKey: null, parentKey: null, index: kids(null).length };
      case 'child':
        if (!target) return null;
        return { position, targetKey: target.key, parentKey: target.key, index: 0 };
      default: {
        if (!target) return null;
        const at = kids(target.parentKey).indexOf(target.key);
        return {
          position,
          targetKey: target.key,
          parentKey: target.parentKey,
          index: Math.max(0, position === 'above' ? at : at + 1),
        };
      }
    }
  };

  const editing = useEditing<T>({
    feature: editingFeature,
    getColumns: () =>
      latestRef.current.colLayout.columns
        .map((rc) => rc.column)
        .filter((c) => !isSyntheticField(c.field)),
    getRow: (key) =>
      latestRef.current.model.nodes.get(key)?.data ?? latestRef.current.pendingRows.get(key),
    events: () => propsRef.current,
    resolvePlacement,
    moveFrom: (rowKey, field, direction) => moveEditFrom(rowKey, field, direction),
    onSessionEnd: () => scrollerRef.current?.focus({ preventScroll: true }),
    messages: locale,
  });
  const { session, batch } = editing;
  const editActions = editing.actions;
  const { endSession, commitAsync: commitEdit } = editing;

  // Unsaved new rows: the inline row being added + pending batch adds.
  const pendingList = useMemo(() => {
    const list: Array<{ key: RowKey; row: T; placement: NewRowPlacement }> = batch.added.map(
      (a) => ({
        key: a.key,
        row: a.row as T,
        placement: a.placement,
      })
    );
    if (session?.isNew && !session.dialog && session.placement) {
      list.push({ key: NEW_ROW_KEY, row: session.row, placement: session.placement });
    }
    return list;
  }, [batch.added, session]);
  const pendingRows = useMemo(() => new Map(pendingList.map((p) => [p.key, p.row])), [pendingList]);
  const rows = useMemo(
    () => insertNewRows(pipeline.rows, pendingList, model),
    [pipeline.rows, pendingList, model]
  );

  // Built on first lookup: most renders never need it, and at 1M rows it costs ~0.4s.
  const rowIndexByKey = useMemo(() => createRowIndex(rows), [rows]);
  latestRef.current = { model, rows, colLayout, navFields, rowIndexByKey, pendingRows };

  // `tooltip`: row / column lookups for the tooltip layer (latest state, stable identity).
  const getTooltipRow = useCallback(
    (key: RowKey) =>
      latestRef.current.model.nodes.get(key)?.data ?? latestRef.current.pendingRows.get(key),
    []
  );
  const getTooltipColumn = useCallback(
    (field: string) => latestRef.current.colLayout.byField.get(field)?.column,
    []
  );

  // The edited row disappeared (data changed under it) → close the editor.
  useEffect(() => {
    if (
      session &&
      !session.isNew &&
      !isNewRowKey(session.rowKey) &&
      !model.nodes.has(session.rowKey)
    )
      endSession();
  }, [session, model, endSession]);

  // --------------------------------------------------------------- layout
  const frozenCount = Math.min(Math.max(0, props.frozenRows ?? 0), rows.length);
  const bodyRows = useMemo(
    () => (frozenCount ? rows.slice(frozenCount) : rows),
    [rows, frozenCount]
  );
  const wrapContent =
    textWrap === 'content' || textWrap === 'both' || gridColumns.some((c) => c.wrap);
  const dynamic = Boolean(virt?.dynamicRowHeight) || wrapContent || vertical;
  const { isFullWidthRow, renderFullWidthRow } = props;
  const isContentSized = useCallback(
    (vr: VisibleRow<T>) =>
      vr.node.kind === 'detail' ||
      (vr.node.kind === 'data' &&
        renderFullWidthRow !== undefined &&
        isFullWidthRow?.(vr.node.data) === true),
    [isFullWidthRow, renderFullWidthRow]
  );
  const hasContentSized = useMemo(
    () =>
      detailKeys.size > 0 ||
      (isFullWidthRow !== undefined &&
        renderFullWidthRow !== undefined &&
        bodyRows.some(isContentSized)),
    [detailKeys, isFullWidthRow, renderFullWidthRow, bodyRows, isContentSized]
  );
  const measurer = useRowMeasurer(dynamic || hasContentSized, rowScale);
  const estimate = useCallback(
    (vr: VisibleRow<T>) =>
      vr.node.kind === 'detail'
        ? scalePx(propsRef.current.detailRowHeight ?? DEFAULT_DETAIL_HEIGHT, zoom)
        : typeof rowHeight === 'function'
          ? rowHeight(vr)
          : rowHeight,
    [rowHeight, zoom]
  );
  const rowLayout = useMemo(() => {
    if (!dynamic && !hasContentSized && typeof rowHeight === 'number') {
      return createFixedRowLayout(bodyRows.length, rowHeight);
    }
    return createVariableRowLayout(bodyRows.length, (i) => {
      const vr = bodyRows[i];
      if (dynamic || isContentSized(vr)) {
        const measured = measurer.heights.get(vr.key);
        if (measured !== undefined) return measured;
      }
      return estimate(vr);
    });
    // measurer.version invalidates when measured heights change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodyRows, rowHeight, dynamic, hasContentSized, isContentSized, estimate, measurer.version]);

  const spanColumns = useMemo(() => hasSpanColumns(gridColumns), [gridColumns]);
  const colSpanColumns = useMemo(() => gridColumns.some((c) => c.colSpan), [gridColumns]);
  const columnVirtualization = Boolean(
    virt &&
    !vertical &&
    !colSpanColumns &&
    (virt.columnVirtualization === true ||
      (virt.columnVirtualization === 'auto' && colLayout.center.length > 30))
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const {
    ranges,
    metrics,
    scroll: vscroll,
  } = useVirtualRanges(scrollerRef, headerRef, rowLayout, colLayout, {
    enabled: Boolean(virt),
    columnVirtualization,
    overscanRows: virt?.overscanRows ?? 0,
    overscanColumns: virt?.overscanColumns ?? 0,
    maxScrollHeight: virt?.maxScrollHeight,
  });
  /** 1M+ rows: the body is shorter than the rows and positions are mapped (scroll-scale). */
  const scrollScaled = vscroll.scale.scaled;

  // externalScroll: pin the header to the top of the page's scroll parent. CSS `sticky` cannot do
  // it, because the scroller (horizontal scroll) is the header's nearest scroll container. A
  // translateY driven by scroll events (one per frame) keeps it there; the divide by the ancestor
  // scale keeps it right under a page zoom done with `transform: scale()`.
  const externalScrollRef = useRef(props.externalScroll);
  externalScrollRef.current = props.externalScroll;
  useLayoutEffect(() => {
    if (!externalScroll) return;
    const header = headerRef.current;
    const scroller = scrollerRef.current;
    if (!header || !scroller || typeof window === 'undefined') return;
    const opts = () => {
      const o = externalScrollRef.current;
      return typeof o === 'object' ? o : undefined;
    };
    const findScrollParent = (): HTMLElement | null => {
      for (let el = scroller.parentElement; el; el = el.parentElement) {
        const oy = getComputedStyle(el).overflowY;
        if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return el;
      }
      return null;
    };
    let frame = 0;
    const apply = () => {
      frame = 0;
      const o = opts();
      const parent = o?.scrollParent?.() ?? findScrollParent();
      const parentTop = parent ? parent.getBoundingClientRect().top : 0;
      const stickyTop = parentTop + (o?.stickyTop ?? 0);
      const rect = scroller.getBoundingClientRect();
      const scale = scroller.offsetHeight > 0 ? rect.height / scroller.offsetHeight : 1;
      const max = Math.max(0, scroller.offsetHeight - header.offsetHeight);
      if (o?.scrollX === 'parent') {
        // CSS sticky does the pinning (no scroll-linked transform); only pass the offset.
        header.style.transform = '';
        scroller.style.setProperty('--rtg-sticky-top', `${o?.stickyTop ?? 0}px`);
      } else {
        const shift = Math.min(max, Math.max(0, (stickyTop - rect.top) / (scale || 1)));
        header.style.transform = shift > 0 ? `translateY(${shift}px)` : '';
      }
      // Rows scrolled into view stop below the pinned header (CSS scroll-margin-top).
      scroller.style.setProperty(
        '--rtg-sticky-offset',
        `${header.offsetHeight + (o?.stickyTop ?? 0)}px`
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    // Scroll events do not bubble, but a capturing document listener sees every scroller's.
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : undefined;
    ro?.observe(scroller);
    ro?.observe(header);
    return () => {
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      header.style.transform = '';
      scroller.style.removeProperty('--rtg-sticky-offset');
    };
  }, [externalScroll]);

  // Horizontal scroll state, as `data-rtg-scrolled-x` on the scroller while columns are scrolled
  // under the pinned-left ones (consumers can e.g. show the pinned edge shadow only then). With
  // `externalScroll.scrollX: 'parent'` the page scrolls horizontally, so any scrolled ancestor counts.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || typeof window === 'undefined') return;
    let frame = 0;
    let last: boolean | null = null;
    const isScrolled = (): boolean => {
      if (!externalScrollXParent) return scroller.scrollLeft > 0;
      for (let el: HTMLElement | null = scroller; el; el = el.parentElement) {
        if (el.scrollLeft > 0) return true;
      }
      return false;
    };
    const measure = () => {
      frame = 0;
      const scrolled = isScrolled();
      if (scrolled === last) return;
      last = scrolled;
      if (scrolled) scroller.setAttribute('data-rtg-scrolled-x', '');
      else scroller.removeAttribute('data-rtg-scrolled-x');
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', schedule, { capture: true });
      if (frame) cancelAnimationFrame(frame);
      scroller.removeAttribute('data-rtg-scrolled-x');
    };
  }, [externalScrollXParent]);

  // Zoom / density keep the first visible row in place. Row heights are rounded per row, so
  // scaling scrollTop by the zoom ratio drifts (36px → 32px at 90% is 0.889, not 0.9: hundreds of
  // rows off deep in a large grid). Instead remember the top row + how far into it we were, from
  // the layout *before* the change, and scroll back to that row in the new layout.
  const committedRowLayout = useRef(rowLayout);
  const rowScaleSeen = useRef(rowScale);
  const scaleAnchor = useRef<{ index: number; within: number } | null>(null);
  if (rowScaleSeen.current !== rowScale) {
    rowScaleSeen.current = rowScale;
    const old = committedRowLayout.current;
    // Unscaled, the scroller itself is the truth (a programmatic scroll may not have fired its
    // scroll event yet); scaled, only the tracked virtual top knows the real position.
    const top = scrollScaled ? metrics.current.top : (scrollerRef.current?.scrollTop ?? 0);
    const index = old.indexAt(top);
    scaleAnchor.current =
      index < 0 ? null : { index, within: (top - old.offsetOf(index)) / old.sizeOf(index) };
  }
  useLayoutEffect(() => {
    // Runs after useVirtualRanges' own resync for this commit, so this position wins.
    const anchor = scaleAnchor.current;
    scaleAnchor.current = null;
    if (anchor && anchor.index < rowLayout.count) {
      vscroll.scrollTo(
        rowLayout.offsetOf(anchor.index) + anchor.within * rowLayout.sizeOf(anchor.index)
      );
    }
  }, [rowScale, rowLayout, vscroll]);
  useLayoutEffect(() => {
    committedRowLayout.current = rowLayout;
  });

  // --------------------------------------------------------------- events
  const expansionRef = useRef(expansion);
  expansionRef.current = expansion;

  const toggleRow = useCallback(
    (key: RowKey, force?: boolean) => {
      if (groups.has(key)) {
        setCollapsedGroups((prev) => {
          const collapsed = prev.has(key);
          if (force !== undefined && force === !collapsed) return prev;
          const next = new Set(prev);
          if (collapsed) next.delete(key);
          else next.add(key);
          return next;
        });
        return;
      }
      const node = model.nodes.get(key);
      if (!node) return;
      // Leaves cannot expand (no state change, no onRowExpanded) — rows flagged for load on
      // demand count as parents.
      const canExpand =
        node.childKeys.length > 0 ||
        (hasChildrenField !== undefined &&
          (node.data as Record<string, unknown>)[hasChildrenField] === true);
      if (!canExpand) return;
      setExpansion((prev) => {
        const target = force ?? !isKeyExpanded(prev, key);
        return setKeyExpanded(prev, key, target);
      });
      const wasExpanded = isKeyExpanded(expansionRef.current, key);
      const target = force ?? !wasExpanded;
      if (target !== wasExpanded) {
        expansionRef.current = setKeyExpanded(expansionRef.current, key, target);
        const p = propsRef.current;
        if (target) p.onRowExpanded?.(node.data, key);
        else p.onRowCollapsed?.(node.data, key);
        // Load on demand: flagged parent without loaded children.
        if (
          target &&
          node.childKeys.length === 0 &&
          hasChildrenField &&
          (node.data as Record<string, unknown>)[hasChildrenField] === true &&
          p.onLoadChildren &&
          // One request per row: expand → collapse → expand while loading must not fetch twice.
          !loadingChildren.current.has(key)
        ) {
          loadingChildren.current.add(key);
          setLoadingKeys((prev) => new Set(prev).add(key));
          void callSafely(() => p.onLoadChildren!(node.data, key))
            .catch((error: unknown) =>
              propsRef.current.onError?.({ action: 'loadChildren', error, rowKeys: [key] })
            )
            .finally(() => {
              loadingChildren.current.delete(key);
              setLoadingKeys((prev) => {
                const next = new Set(prev);
                next.delete(key);
                return next;
              });
            });
        }
      }
    },
    [groups, model, hasChildrenField, setExpansion]
  );

  const selectionAnchor = useRef<RowKey | null>(null);
  const applySelection = useCallback(
    (key: RowKey, e: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }) => {
      if (!selectionMode || isNewRowKey(key)) return;
      const plain = !e.ctrlKey && !e.metaKey && !e.shiftKey;
      // Syncfusion `enableToggle`: a plain click on the only selected row deselects it.
      if (plain && selection?.toggle && selectedKeysRef.current.size === 1) {
        if (selectedKeysRef.current.has(key)) {
          setSelectedKeys(EMPTY_KEYS);
          selectionAnchor.current = null;
          return;
        }
      }
      if (selectionMode === 'single') {
        setSelectedKeys(new Set([key]));
        selectionAnchor.current = key;
        return;
      }
      if (e.shiftKey && selectionAnchor.current !== null) {
        const a = rowIndexByKey.get(selectionAnchor.current);
        const b = rowIndexByKey.get(key);
        if (a !== undefined && b !== undefined) {
          const next = new Set<RowKey>();
          for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
            if (rows[i].node.kind === 'data' && !isNewRowKey(rows[i].key)) next.add(rows[i].key);
          }
          setSelectedKeys(next);
          return;
        }
      }
      if (e.ctrlKey || e.metaKey) {
        setSelectedKeys((prev) => {
          const next = new Set(prev);
          if (next.has(key)) next.delete(key);
          else next.add(key);
          return next;
        });
      } else {
        setSelectedKeys(new Set([key]));
      }
      selectionAnchor.current = key;
    },
    [selectionMode, rowIndexByKey, rows, setSelectedKeys, selection?.toggle]
  );
  const selectedKeysRef = useRef(selectedKeys);
  selectedKeysRef.current = selectedKeys;

  // Rows removed from `data` leave the selection (Syncfusion clears selection on refresh; we only
  // drop the rows that are gone, and report it through onSelectionChange).
  useEffect(() => {
    const cur = selectedKeysRef.current;
    if (cur.size === 0) return;
    let stale = false;
    for (const k of cur) if (!model.nodes.has(k) && !isNewRowKey(k)) stale = true;
    if (stale) setSelectedKeys(new Set([...cur].filter((k) => model.nodes.has(k))));
  }, [model, setSelectedKeys]);

  // Checkbox selection (tri-state with hierarchy).
  const hierarchy = Boolean(selection?.hierarchy);
  const partial = useMemo(
    () => (checkboxCol && hierarchy ? partialAncestors(model, selectedKeys) : EMPTY_KEYS),
    [checkboxCol, hierarchy, model, selectedKeys]
  );
  const checkboxCtx = useMemo<GridCheckboxContextValue | null>(() => {
    if (!checkboxCol) return null;
    // "All" means all rows the user can see through the current filter, never hidden rows.
    const viewKeys: Iterable<RowKey> = includedKeys ?? model.nodes.keys();
    const total = includedKeys ? includedKeys.size : model.nodes.size;
    const count = selectedInView.length;
    return {
      stateOf: (key) => checkStateOf(key, selectedKeys, partial),
      toggle: (key, checked) =>
        setSelectedKeys(
          hierarchy
            ? toggleChecked(model, selectedKeys, key, checked, true)
            : (() => {
                const next = new Set(selectedKeys);
                if (checked) next.add(key);
                else next.delete(key);
                return next;
              })()
        ),
      allState: count === 0 ? 'unchecked' : count >= total ? 'checked' : 'indeterminate',
      toggleAll: (checked) => {
        const view = new Set(viewKeys);
        setSelectedKeys(
          checked
            ? new Set([...selectedKeys, ...view])
            : new Set([...selectedKeys].filter((k) => !view.has(k)))
        );
      },
    };
  }, [
    checkboxCol,
    hierarchy,
    model,
    selectedKeys,
    partial,
    setSelectedKeys,
    includedKeys,
    selectedInView,
  ]);

  // -------------------------------------------------------------- scrolling
  const scrollIndexIntoView = useCallback(
    (index: number, align: 'start' | 'center' | 'end' | 'nearest') => {
      const scroller = scrollerRef.current;
      if (!scroller || index < frozenCount) return;
      if (externalScroll) {
        // The page scrolls: let the browser scroll every ancestor (rows are all rendered).
        const key = latestRef.current.rows[index]?.key;
        const el =
          key === undefined
            ? null
            : scroller.querySelector<HTMLElement>(`[data-rtg-row="${CSS.escape(key)}"]`);
        el?.scrollIntoView({ block: align, inline: 'nearest' });
        return;
      }
      const bi = index - frozenCount;
      const m = metrics.current;
      const vh = Math.max(
        0,
        (scroller.clientHeight || m.viewportHeight) - m.headerHeight - m.footerHeight
      );
      const offset = rowLayout.offsetOf(bi);
      const size = rowLayout.sizeOf(bi);
      // Virtual top: equals scrollTop unless the rows are scroll-scaled (1M+ rows).
      const top = vscroll.scale.scaled ? vscroll.getTop() : scroller.scrollTop;
      let next = top;
      if (align === 'start') next = offset;
      else if (align === 'center') next = offset - (vh - size) / 2;
      else if (align === 'end') next = offset - vh + size;
      else if (offset < top) next = offset;
      else if (offset + size > top + vh) next = offset - vh + size;
      if (next !== top) vscroll.scrollTo(Math.max(0, next));
    },
    [rowLayout, metrics, frozenCount, vscroll, externalScroll]
  );

  const scrollFieldIntoView = useCallback(
    (field: string) => {
      const sc = scrollerRef.current;
      const rc = colLayout.byField.get(field);
      if (!sc || !rc || rc.pin !== 'center') return;
      const vw = sc.clientWidth || metrics.current.viewportWidth;
      const pos = Math.abs(sc.scrollLeft);
      const start = pos + colLayout.leftWidth;
      const end = pos + vw - colLayout.rightWidth;
      let next = pos;
      if (rc.offset < start) next = rc.offset - colLayout.leftWidth;
      else if (rc.offset + rc.width > end) next = rc.offset + rc.width - vw + colLayout.rightWidth;
      if (next !== pos) sc.scrollLeft = rtl ? -next : next;
    },
    [colLayout, metrics, rtl]
  );

  const focusCell = useCallback(
    (cell: ActiveCell | null, scroll = true) => {
      setActive((prev) =>
        prev && cell && prev.rowKey === cell.rowKey && prev.field === cell.field ? prev : cell
      );
      if (!cell || !scroll) return;
      const index = rowIndexByKey.get(cell.rowKey);
      if (index !== undefined) scrollIndexIntoView(index, 'nearest');
      scrollFieldIntoView(cell.field);
    },
    [rowIndexByKey, scrollIndexIntoView, scrollFieldIntoView]
  );

  useEffect(() => {
    propsRef.current.onActiveCellChange?.(active);
  }, [active]);

  function moveEditFrom(rowKey: RowKey, field: string, direction: 1 | -1) {
    const L = latestRef.current;
    let ri = L.rowIndexByKey.get(rowKey);
    let ci = L.navFields.indexOf(field);
    if (ri === undefined || ci < 0) return;
    for (let guard = 0; guard < L.navFields.length * 100; guard++) {
      ci += direction;
      if (ci < 0 || ci >= L.navFields.length) {
        ri += direction;
        if (ri < 0 || ri >= L.rows.length) return;
        ci = direction > 0 ? 0 : L.navFields.length - 1;
      }
      const vr = L.rows[ri];
      if (vr.node.kind !== 'data') continue;
      const col = L.colLayout.byField.get(L.navFields[ci])?.column;
      if (col && isColumnEditable(col, vr.node.data)) {
        focusCell({ rowKey: vr.key, field: col.field });
        editActions.startEdit(vr.key, col.field);
        return;
      }
    }
  }

  const rowEditView = useMemo<RowEditView | undefined>(
    () =>
      session && !session.dialog
        ? {
            field: session.field,
            focusField: session.focusField,
            draft: session.draft,
            errors: session.errors,
            saving: session.saving,
          }
        : undefined,
    [session]
  );

  // ------------------------------------------------------- cell selection
  const cellRangeBounds = useMemo(() => {
    if (!cellSel) return null;
    const ra = rowIndexByKey.get(cellSel.anchor.rowKey);
    const rb = rowIndexByKey.get(cellSel.focus.rowKey);
    const ca = colLayout.byField.get(cellSel.anchor.field)?.index;
    const cb = colLayout.byField.get(cellSel.focus.field)?.index;
    if (ra === undefined || rb === undefined || ca === undefined || cb === undefined) return null;
    return {
      r0: Math.min(ra, rb),
      r1: Math.max(ra, rb),
      range: { from: Math.min(ca, cb), to: Math.max(ca, cb) },
    };
  }, [cellSel, rowIndexByKey, colLayout]);
  const draggingCells = useRef(false);
  useEffect(() => {
    const up = () => (draggingCells.current = false);
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  const selectedCellList = (): CellAddress[] => {
    if (!cellRangeBounds) return [];
    const out: CellAddress[] = [];
    for (let i = cellRangeBounds.r0; i <= cellRangeBounds.r1; i++) {
      const vr = rows[i];
      if (vr?.node.kind !== 'data') continue;
      for (const rc of colLayout.columns) {
        if (rc.index < cellRangeBounds.range.from || rc.index > cellRangeBounds.range.to) continue;
        if (isSyntheticField(rc.column.field)) continue;
        out.push({ rowKey: vr.key, field: rc.column.field });
      }
    }
    return out;
  };

  // --------------------------------------------------------- clipboard
  const buildCopyText = (withHeaders: boolean): { text: string; rows: number; cells: number } => {
    const visibleCols = colLayout.columns.filter(
      (rc) => !isSyntheticField(rc.column.field) && !rc.column.excludeFromExport
    );
    const label = (c: GridColumn<T>) =>
      c.headerLabel ?? (typeof c.headerText === 'string' ? c.headerText : c.field);
    const text = (c: GridColumn<T>, row: T) => formatCellValue(c, getCellValue(c, row), row);
    let cols = visibleCols;
    let rowList: T[] = [];
    if (cellRangeBounds) {
      cols = visibleCols.filter(
        (rc) => rc.index >= cellRangeBounds.range.from && rc.index <= cellRangeBounds.range.to
      );
      for (let i = cellRangeBounds.r0; i <= cellRangeBounds.r1; i++) {
        const vr = rows[i];
        if (vr?.node.kind === 'data') rowList.push(vr.node.data);
      }
    } else if (selectedKeys.size) {
      rowList = rows
        .filter((r) => r.node.kind === 'data' && selectedKeys.has(r.key))
        .map((r) => (r.node as RowNode<T>).data);
    } else if (active) {
      const vr = rows[rowIndexByKey.get(active.rowKey) ?? -1];
      const rc = colLayout.byField.get(active.field);
      if (vr?.node.kind === 'data' && rc) {
        cols = [rc];
        rowList = [vr.node.data];
      }
    }
    const matrix = rowList.map((row) => cols.map((rc) => text(rc.column, row)));
    if (withHeaders && rowList.length) matrix.unshift(cols.map((rc) => label(rc.column)));
    return { text: toTsv(matrix), rows: rowList.length, cells: rowList.length * cols.length };
  };

  const writeClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        ta.remove();
      }
    }
  };

  const doCopy = async (withHeaders: boolean) => {
    const res = buildCopyText(withHeaders);
    if (!res.text) return '';
    await writeClipboard(res.text);
    propsRef.current.onCopy?.(res);
    return res.text;
  };

  const doPaste = async (text: string): Promise<number> => {
    if (!editingFeature) return 0;
    const matrix = parseTsv(text.replace(/\r?\n$/, ''));
    const startRowKey = cellRangeBounds
      ? rows[cellRangeBounds.r0]?.key
      : (active?.rowKey ?? undefined);
    const startField = cellRangeBounds
      ? colLayout.columns.find((rc) => rc.index === cellRangeBounds.range.from)?.column.field
      : active?.field;
    if (!startRowKey || !startField) return 0;
    let ri = rowIndexByKey.get(startRowKey) ?? -1;
    const ci0 = navFields.indexOf(startField);
    if (ri < 0 || ci0 < 0) return 0;
    const entries: Array<{ rowKey: RowKey; field: string; value: string }> = [];
    for (const line of matrix) {
      while (ri < rows.length && rows[ri].node.kind !== 'data') ri++;
      if (ri >= rows.length) break;
      line.forEach((value, j) => {
        const field = navFields[ci0 + j];
        if (field) entries.push({ rowKey: rows[ri].key, field, value });
      });
      ri++;
    }
    return editActions.pasteValues(entries);
  };

  // ------------------------------------------------------------ body events
  /**
   * Events bubble out of nested content (a grid inside a detail row, a menu portal): only handle
   * those whose nearest grid scroller is this grid's own.
   */
  const isOwnTarget = (target: EventTarget | null) =>
    target instanceof Element && target.closest('.rtg__scroller') === scrollerRef.current;

  const resolveRowEvent = (e: ReactMouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (!isOwnTarget(target)) return null;
    const rowEl = target.closest<HTMLElement>('[data-rtg-row]');
    if (!rowEl) return null;
    const key = rowEl.dataset.rtgRow!;
    const index = rowIndexByKey.get(key);
    if (index === undefined) return null;
    const field = target.closest<HTMLElement>('[data-field]')?.dataset.field;
    return { target, key, index, field, vrow: rows[index] };
  };

  const onBodyMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!cellUnit || e.button !== 0) return;
    const hit = resolveRowEvent(e);
    if (!hit || hit.vrow.node.kind !== 'data' || !hit.field || isSyntheticField(hit.field)) return;
    if (hit.target.closest('input, textarea, select, button, [data-rtg-drag-handle], .rtg__editor'))
      return;
    const cell = { rowKey: hit.key, field: hit.field };
    if (e.shiftKey && cellSel) setCellSel({ anchor: cellSel.anchor, focus: cell });
    else setCellSel({ anchor: cell, focus: cell });
    draggingCells.current = true;
  };

  const onBodyMouseOver = (e: ReactMouseEvent<HTMLDivElement>) => {
    // Tooltip for cut-off text (clipMode: ellipsisWithTooltip); the `tooltip` prop replaces it.
    const clipEl = props.tooltip
      ? null
      : (e.target as HTMLElement).closest<HTMLElement>('[data-rtg-clip="tooltip"]');
    if (clipEl) {
      const content = clipEl.querySelector<HTMLElement>('.rtg__cell-content') ?? clipEl;
      const overflow = content.scrollWidth > content.clientWidth + 1;
      if (overflow && !clipEl.title) {
        clipEl.title = clipEl.textContent ?? '';
        clipEl.dataset.rtgAutoTitle = '';
      } else if (!overflow && clipEl.dataset.rtgAutoTitle !== undefined) {
        clipEl.removeAttribute('title');
        delete clipEl.dataset.rtgAutoTitle;
      }
    }
    if (!draggingCells.current || !cellSel || (e.buttons & 1) === 0) return;
    const hit = resolveRowEvent(e);
    if (!hit || hit.vrow.node.kind !== 'data' || !hit.field || isSyntheticField(hit.field)) return;
    if (cellSel.focus.rowKey !== hit.key || cellSel.focus.field !== hit.field) {
      setCellSel({ anchor: cellSel.anchor, focus: { rowKey: hit.key, field: hit.field } });
    }
  };

  const onBodyClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const hit = resolveRowEvent(e);
    if (!hit) return;
    if (hit.target.closest('[data-rtg-toggle]') || hit.vrow.node.kind === 'group') {
      toggleRow(hit.vrow.node.kind === 'summary' ? hit.key : hit.key);
      return;
    }
    if (hit.vrow.node.kind !== 'data') return;
    const node = hit.vrow.node as RowNode<T>;
    // The active-cell ring belongs to keyboard navigation; with it off, clicks do not draw one.
    if (keyboardNavigation && hit.field && !isSyntheticField(hit.field))
      focusCell({ rowKey: hit.key, field: hit.field }, false);
    // Row mode: clicking another row saves the open one (Syncfusion behaviour).
    if (session && !session.dialog && session.rowKey !== hit.key) editActions.commit();
    if (
      editingFeature?.trigger === 'click' &&
      hit.field &&
      !isSyntheticField(hit.field) &&
      !isContentSized(hit.vrow)
    ) {
      editActions.startEdit(hit.key, hit.field);
    }
    if (rowUnit && !(checkboxCol && hit.field === CHECKBOX_COLUMN_FIELD))
      applySelection(hit.key, e);
    propsRef.current.onRowClick?.({
      row: node.data,
      rowKey: hit.key,
      rowIndex: hit.index,
      field: hit.field,
      event: e,
    });
  };

  const onBodyDoubleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const hit = resolveRowEvent(e);
    if (!hit || hit.vrow.node.kind !== 'data' || hit.target.closest('[data-rtg-toggle]')) return;
    // Syncfusion order: recordDoubleClick runs before the edit starts, so the handler can stop
    // it (here: `event.preventDefault()` in onRowDoubleClick).
    propsRef.current.onRowDoubleClick?.({
      row: hit.vrow.node.data,
      rowKey: hit.key,
      rowIndex: hit.index,
      field: hit.field,
      event: e,
    });
    if (
      !e.defaultPrevented &&
      editingFeature?.trigger === 'doubleClick' &&
      hit.field &&
      !isSyntheticField(hit.field) &&
      !isContentSized(hit.vrow)
    ) {
      editActions.startEdit(hit.key, hit.field);
    }
  };

  const onContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!props.contextMenuItems?.length) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, .rtg__editor')) return;
    const header = target.closest<HTMLElement>('[role="columnheader"]');
    let ctx: ContextMenuContext<T>;
    if (header) {
      const field = header.dataset.field;
      ctx = {
        area: 'header',
        field,
        column: field ? colLayout.byField.get(field)?.column : undefined,
      };
    } else {
      const hit = resolveRowEvent(e);
      if (!hit || hit.vrow.node.kind !== 'data') return;
      ctx = {
        area: 'body',
        row: hit.vrow.node.data,
        rowKey: hit.key,
        field: hit.field,
        column: hit.field ? colLayout.byField.get(hit.field)?.column : undefined,
      };
      if (keyboardNavigation && hit.field && !isSyntheticField(hit.field))
        focusCell({ rowKey: hit.key, field: hit.field }, false);
      if (rowUnit && !selectedKeys.has(hit.key))
        applySelection(hit.key, { ctrlKey: false, metaKey: false, shiftKey: false });
    }
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY, ctx });
  };

  const onPaste = (e: ReactClipboardEvent<HTMLDivElement>) => {
    if (!isOwnTarget(e.target)) return;
    if ((e.target as HTMLElement).closest('input, textarea, [contenteditable="true"]')) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text || !editingFeature) return;
    e.preventDefault();
    void doPaste(text);
  };

  // ---------------------------------------------------------- keyboard nav
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!keyboardNavigation || rows.length === 0 || navFields.length === 0) return;
    const target = e.target as HTMLElement;
    // Keys from nested grids / portals, or already handled by cell content, are not ours.
    if (e.defaultPrevented || !isOwnTarget(target)) return;
    if (
      target !== scrollerRef.current &&
      target.closest(
        'input, textarea, select, button, a[href], [tabindex]:not([tabindex="-1"]), ' +
          '[contenteditable="true"], .rtg__editor, .rtg__filter-row'
      )
    ) {
      return;
    }
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && (e.key === 'c' || e.key === 'C')) {
      e.preventDefault();
      void doCopy(Boolean(propsRef.current.copyHeaders) !== e.shiftKey);
      return;
    }
    let ri = active ? (rowIndexByKey.get(active.rowKey) ?? 0) : 0;
    let ci = active ? Math.max(0, navFields.indexOf(active.field)) : 0;
    const vrow = rows[ri];
    const isData = vrow?.node.kind === 'data';
    const pageRows = Math.max(
      1,
      Math.floor(
        ((scrollerRef.current?.clientHeight ?? 600) -
          metrics.current.headerHeight -
          metrics.current.footerHeight) /
          (typeof rowHeight === 'number' ? rowHeight : DEFAULT_ROW_HEIGHT)
      ) - 1
    );
    // In RTL the visual left/right arrows run the other way through the columns.
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    let handled = true;
    let extendSelection = false;
    switch (e.key) {
      case 'ArrowDown':
        if (ctrl && e.shiftKey) {
          if (vrow?.hasChildren) toggleRow(vrow.key, true);
        } else if (ctrl) {
          api.expandAll(); // Syncfusion: Ctrl+Down expands every row
        } else {
          ri++;
          extendSelection = e.shiftKey;
        }
        break;
      case 'ArrowUp':
        if (ctrl && e.shiftKey) {
          if (vrow?.hasChildren) toggleRow(vrow.key, false);
        } else if (ctrl) {
          api.collapseAll(); // Syncfusion: Ctrl+Up collapses every row
        } else {
          ri--;
          extendSelection = e.shiftKey;
        }
        break;
      case forward:
        if (e.altKey) {
          if (vrow?.hasChildren) toggleRow(vrow.key, true);
        } else {
          ci++;
          extendSelection = e.shiftKey;
        }
        break;
      case backward:
        if (e.altKey) {
          if (vrow?.hasChildren && vrow.expanded) toggleRow(vrow.key, false);
          else if (isData) {
            const parent = (vrow.node as RowNode<T>).parentKey;
            const pi = parent === null ? undefined : rowIndexByKey.get(parent);
            if (pi !== undefined) ri = pi;
          }
        } else {
          ci--;
          extendSelection = e.shiftKey;
        }
        break;
      case 'Home':
        if (ctrl) ri = 0;
        else ci = 0;
        break;
      case 'End':
        if (ctrl) ri = rows.length - 1;
        else ci = navFields.length - 1;
        break;
      case 'PageDown':
        ri += pageRows;
        break;
      case 'PageUp':
        ri -= pageRows;
        break;
      case 'F2':
        if (editingFeature && isData && !isContentSized(vrow)) {
          editActions.startEdit(vrow.key, navFields[ci]);
        } else handled = false;
        break;
      case 'Enter':
        if (editingFeature?.enterStartsEdit && isData && !isContentSized(vrow)) {
          editActions.startEdit(vrow.key, navFields[ci]);
        } else {
          // Syncfusion: Enter moves the focus down a row (F2 edits).
          ri += e.shiftKey ? -1 : 1;
        }
        break;
      case ' ':
        if (checkboxCtx && isData)
          checkboxCtx.toggle(vrow.key, checkboxCtx.stateOf(vrow.key) !== 'checked');
        else if (selectionMode && rowUnit && isData)
          applySelection(vrow.key, { ctrlKey: ctrl, metaKey: false, shiftKey: e.shiftKey });
        else if (vrow?.hasChildren) toggleRow(vrow.key);
        break;
      case 'Delete':
        if (editingFeature?.allowDeleting && isData) {
          editActions.deleteRows(selectedInView.length ? selectedInView : [vrow.key]);
        } else handled = false;
        break;
      case 'Escape':
        // Focus can sit on the grid while an edit is open (e.g. after a menu closes and
        // returns focus to the cell), so Escape cancels the edit from here too.
        if (session && editingFeature?.mode !== 'dialog') editActions.cancel();
        else if (cellSel) setCellSel(null);
        else handled = false;
        break;
      case 'a':
      case 'A':
        if (ctrl && selectionMode === 'multiple') api.selectAll();
        else handled = false;
        break;
      default:
        handled = false;
    }
    if (!handled) return;
    e.preventDefault();
    ri = Math.max(0, Math.min(rows.length - 1, ri));
    ci = Math.max(0, Math.min(navFields.length - 1, ci));
    const next = rows[ri];
    const nextCell = { rowKey: next.key, field: navFields[ci] };
    focusCell(nextCell);
    if (extendSelection && cellUnit && next.node.kind === 'data') {
      const anchor = cellSel?.anchor ?? active ?? nextCell;
      setCellSel({ anchor, focus: nextCell });
    } else if (cellUnit && !extendSelection && e.key.startsWith('Arrow')) {
      setCellSel(null);
    }
    if (
      extendSelection &&
      !cellUnit &&
      selectionMode === 'multiple' &&
      next.node.kind === 'data' &&
      (e.key === 'ArrowDown' || e.key === 'ArrowUp')
    ) {
      applySelection(next.key, { ctrlKey: false, metaKey: false, shiftKey: true });
    }
  };

  // Sorting via header click: none → asc → desc → none. Shift/Ctrl adds to a multi-sort.
  const suppressHeaderClick = useRef(false);
  const onHeaderClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressHeaderClick.current) {
      suppressHeaderClick.current = false;
      return;
    }
    const sortFeature = features.sort;
    if (!sortFeature) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-rtg-resize], [data-rtg-menu], .rtg__filter-row, input')) return;
    const field = target.closest<HTMLElement>('[data-rtg-sortable]')?.dataset.field;
    if (!field) return;
    const current = sort.find((s) => s.field === field);
    // Syncfusion: Shift+click on a sorted column removes it from the sort.
    if (e.shiftKey && current) {
      setSort(sort.filter((s) => s.field !== field));
      return;
    }
    const multi = sortFeature.multiSort && (e.shiftKey || e.ctrlKey || e.metaKey);
    const nextDir = !current ? 'asc' : current.direction === 'asc' ? 'desc' : null;
    let next: SortDescriptor[];
    if (multi) {
      next = sort.filter((s) => s.field !== field);
      if (nextDir) {
        const idx = sort.findIndex((s) => s.field === field);
        const entry = { field, direction: nextDir } as SortDescriptor;
        if (idx >= 0) next.splice(idx, 0, entry);
        else next.push(entry);
      }
    } else {
      next = nextDir ? [{ field, direction: nextDir }] : [];
    }
    setSort(next);
  };

  /** Write column CSS variables straight to the root, skipping unchanged ones. */
  const appliedVars = useRef<Record<string, string>>({});
  appliedVars.current = colVars;
  const committedVars = useRef(colVars);
  committedVars.current = colVars;
  const writeColumnVars = (vars: Record<string, string>) => {
    const root = rootRef.current;
    if (!root) return;
    const prev = appliedVars.current;
    for (const name in vars) {
      if (prev[name] !== vars[name]) root.style.setProperty(name, vars[name]);
    }
    appliedVars.current = vars;
  };

  // `fillWidth`: the scroller's inner width (excludes its vertical scrollbar) is the width the
  // columns stretch to — layout px, so a page zoom done with `transform: scale()` changes it
  // through the zoom container's width, as does a browser zoom or a wider window.
  // A width change is applied in the ResizeObserver callback, which runs after layout and before
  // paint: the column variables are written there and then, so no frame ever shows the old
  // widths (blank space after the last column on zoom out, over-stretched columns on zoom in).
  // The mode is read at the same moment (it may follow page state, e.g. a zoom class). React
  // state follows with the same values.
  const fillInputsRef = useRef({ gridColumns, widths, effectiveFrozen, zoom });
  fillInputsRef.current = { gridColumns, widths, effectiveFrozen, zoom };
  const fillWidthRef = useRef(props.fillWidth);
  fillWidthRef.current = props.fillWidth;
  const columnFillRef = useRef(columnFill);
  columnFillRef.current = columnFill;
  const writeColumnVarsRef = useRef(writeColumnVars);
  writeColumnVarsRef.current = writeColumnVars;
  const measureFillRef = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!hasFillWidth || !scroller) {
      columnFillRef.current = null;
      setColumnFill(null);
      return;
    }
    const measure = () => {
      const opt = fillWidthRef.current;
      const mode = typeof opt === 'function' ? opt() : opt;
      const width = scroller.clientWidth;
      const next: ColumnFill | null = mode && width > 0 ? { width, mode } : null;
      const prev = columnFillRef.current;
      if (
        prev === next ||
        (prev && next && prev.mode === next.mode && Math.abs(prev.width - next.width) < 0.5)
      ) {
        return;
      }
      columnFillRef.current = next;
      const {
        gridColumns: cols,
        widths: w,
        effectiveFrozen: frozen,
        zoom: z,
      } = fillInputsRef.current;
      writeColumnVarsRef.current(columnCssVars(resolveColumnLayout(cols, w, frozen, z, next)));
      setColumnFill(next);
    };
    measureFillRef.current = measure;
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(scroller);
    return () => {
      ro.disconnect();
      measureFillRef.current = null;
    };
  }, [hasFillWidth]);
  // A mode that follows page state can change on a render without a resize: re-check it.
  // Only read `clientWidth` when the mode actually changed: width changes already arrive through
  // the ResizeObserver above, and reading layout here after every commit forced a full
  // synchronous layout of the grid on each render (seconds per tree expand on large grids).
  useLayoutEffect(() => {
    if (!measureFillRef.current) return;
    const opt = fillWidthRef.current;
    const mode = (typeof opt === 'function' ? opt() : opt) || null;
    if ((columnFillRef.current?.mode ?? null) === mode) return;
    measureFillRef.current();
  });

  // Column resize (pointer capture, rAF-throttled). RTL: dragging left widens.
  // While dragging, only the column CSS variables change (no React render of rows or header);
  // the width is committed to state once, on release. Widths are stored at 100% zoom.
  const onResizePointerDown = useCallback(
    (field: string, e: ReactPointerEvent<HTMLElement>) => {
      const rc = colLayout.byField.get(field);
      if (!rc) return;
      e.preventDefault();
      e.stopPropagation();
      const handle = e.currentTarget;
      const startX = e.clientX;
      const startWidth = rc.baseWidth;
      const scale = zoom;
      const sign = rtl ? -1 : 1;
      let latest = startWidth;
      let frame = 0;
      handle.setPointerCapture?.(e.pointerId);
      rootRef.current?.classList.add('rtg--resizing');
      // Only the dragged column's handle shows the resize line.
      handle.setAttribute('data-rtg-resize-active', '');
      // Full-height guide at the moving column edge (Syncfusion `.e-rhelper`): header and every
      // body row, painted above the sticky header and pinned cells. Positioned imperatively
      // with the width preview, so dragging still renders nothing in React.
      const root = rootRef.current;
      const guide = root ? document.createElement('div') : null;
      const placeGuide = () => {
        if (!root || !guide) return;
        const rootRect = root.getBoundingClientRect();
        const handleRect = handle.getBoundingClientRect();
        // getBoundingClientRect is in screen px; the guide is placed in the root's own (unzoomed
        // by any ancestor transform) px.
        const ratio = root.offsetWidth > 0 ? rootRect.width / root.offsetWidth : 1;
        const edge = rtl ? handleRect.left : handleRect.right;
        guide.style.left = `${(edge - rootRect.left) / (ratio || 1) - root.clientLeft}px`;
      };
      if (root && guide) {
        guide.className = 'rtg__resize-guide';
        guide.setAttribute('aria-hidden', 'true');
        root.appendChild(guide);
        placeGuide();
      }
      let ended = false;
      propsRef.current.onColumnResizeStart?.({ field, width: startWidth });
      const preview = (w: number) => {
        writeColumnVars(
          columnCssVars(
            resolveColumnLayout(
              gridColumns,
              { ...widths, [field]: w },
              effectiveFrozen,
              scale,
              columnFill
            )
          )
        );
        placeGuide();
      };

      const onMove = (ev: PointerEvent) => {
        const next = clampColumnWidth(
          rc.column,
          startWidth + (sign * (ev.clientX - startX)) / scale
        );
        if (!Number.isFinite(next)) return;
        latest = next;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          preview(latest);
          propsRef.current.onColumnResize?.({ field, width: latest });
        });
      };
      const onUp = () => {
        // pointerup is followed by lostpointercapture: end once.
        if (ended) return;
        ended = true;
        if (frame) cancelAnimationFrame(frame);
        // Bring the DOM to the final width now; the state commit re-renders with the same values.
        preview(latest);
        setWidths((prev) => (prev[field] === latest ? prev : { ...prev, [field]: latest }));
        // Controlled `columnWidths` the parent did not update (or a rejected width): React will
        // not touch the root style, so put the variables back to what state says.
        requestAnimationFrame(() => writeColumnVars(committedVars.current));
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
        handle.removeEventListener('lostpointercapture', onUp);
        handle.removeAttribute('data-rtg-resize-active');
        guide?.remove();
        rootRef.current?.classList.remove('rtg--resizing');
        suppressHeaderClick.current = latest !== startWidth;
        setTimeout(() => {
          suppressHeaderClick.current = false;
        }, 0);
        propsRef.current.onColumnResizeEnd?.({ field, width: latest });
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
      // Capture lost without a pointerup (handle re-rendered / removed, window blur): end the
      // resize instead of leaving the grid in its resizing state.
      handle.addEventListener('lostpointercapture', onUp);
    },
    [colLayout, setWidths, rtl, zoom, gridColumns, widths, effectiveFrozen, columnFill]
  );

  // Autofit: widest rendered content of the column (header + visible rows).
  const autoFitColumns = useCallback(
    (fields?: readonly string[]) => {
      const root = rootRef.current;
      if (!root) return;
      const targets = (fields ?? colLayout.columns.map((rc) => rc.column.field)).filter(
        (f) => !isSyntheticField(f) && colLayout.byField.has(f)
      );
      const contentWidth = (el: HTMLElement) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const cs = getComputedStyle(el);
        return (
          range.getBoundingClientRect().width +
          (parseFloat(cs.paddingLeft) || 0) +
          (parseFloat(cs.paddingRight) || 0)
        );
      };
      const next: Record<string, number> = {};
      for (const field of targets) {
        const rc = colLayout.byField.get(field)!;
        let max = 0;
        const sel = `[data-field="${CSS.escape(field)}"]`;
        for (const header of root.querySelectorAll<HTMLElement>(
          `.rtg__header-row:not(.rtg__header-row--group) [role="columnheader"]${sel}`
        )) {
          const content = header.querySelector<HTMLElement>('.rtg__header-content');
          let w = content ? contentWidth(content) : 0;
          for (const child of Array.from(header.children) as HTMLElement[]) {
            if (child !== content) w += child.getBoundingClientRect().width;
          }
          const cs = getComputedStyle(header);
          max = Math.max(
            max,
            w + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)
          );
        }
        for (const cell of root.querySelectorAll<HTMLElement>(
          `.rtg__body [role="gridcell"]${sel}`
        )) {
          if (cell.classList.contains('rtg__cell--span')) continue;
          max = Math.max(max, contentWidth(cell) + 2);
        }
        // Measured at the current zoom; stored at 100%.
        if (max > 0) next[field] = clampColumnWidth(rc.column, Math.ceil(max + 4) / zoom);
      }
      if (Object.keys(next).length) setWidths((prev) => ({ ...prev, ...next }));
    },
    [colLayout, setWidths, zoom]
  );

  // ------------------------------------------------------------ zoom & density
  const zoomStep = useCallback(
    (direction: 1 | -1) => setZoom((z) => z + direction * ZOOM_STEP),
    [setZoom]
  );
  // Horizontal position follows column widths, which scale exactly with zoom.
  const prevZoom = useRef(zoom);
  useLayoutEffect(() => {
    const before = prevZoom.current;
    prevZoom.current = zoom;
    const sc = scrollerRef.current;
    if (before !== zoom && sc) sc.scrollLeft *= zoom / before;
  }, [zoom]);
  // Ctrl/⌘ + wheel zooms (opt-in: it overrides the browser's page zoom over the grid).
  const wheelZoom = Boolean(props.wheelZoom);
  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc || !wheelZoom) return;
    let pending = 0;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.deltaY === 0) return;
      const inner = (e.target as Element | null)?.closest?.('.rtg__scroller');
      if (inner && inner !== sc) return;
      e.preventDefault();
      // Trackpad pinches send many small deltas: one 10% step per ~40px of wheel travel.
      pending += e.deltaMode === 0 ? e.deltaY : e.deltaY * 40;
      if (Math.abs(pending) < 40) return;
      const direction = pending < 0 ? 1 : -1;
      pending = 0;
      setZoom((z) => z + direction * ZOOM_STEP);
    };
    sc.addEventListener('wheel', onWheel, { passive: false });
    return () => sc.removeEventListener('wheel', onWheel);
  }, [wheelZoom, setZoom]);

  // --------------------------------------------------------------- hidden rows
  /** The rows plus their descendants (a hidden row hides its subtree). */
  const withDescendants = useCallback(
    (keys: readonly RowKey[]): Set<RowKey> => {
      const out = new Set<RowKey>();
      const stack = [...keys];
      while (stack.length) {
        const k = stack.pop()!;
        if (out.has(k)) continue;
        out.add(k);
        for (const c of model.nodes.get(k)?.childKeys ?? []) stack.push(c);
      }
      return out;
    },
    [model]
  );
  const hideRows = useCallback(
    (keys: readonly RowKey[]) => {
      const list = keys.filter((k) => !isNewRowKey(k));
      if (!list.length) return;
      setHiddenKeys((prev) => {
        if (list.every((k) => prev.has(k))) return prev;
        const next = new Set(prev);
        for (const k of list) next.add(k);
        return next;
      });
      // Hidden rows leave the selection and close their editor.
      const gone = withDescendants(list);
      setSelectedKeys((prev) => {
        let hit = false;
        for (const k of prev) if (gone.has(k)) hit = true;
        return hit ? new Set([...prev].filter((k) => !gone.has(k))) : prev;
      });
      const s = editingSessionRef.current;
      if (s && !s.isNew && gone.has(s.rowKey)) editActionsRef.current.cancel();
      setCellSel(null);
      // An active cell on a hidden row would make the next arrow key jump to row 0.
      setActive((prev) => (prev && gone.has(prev.rowKey) ? null : prev));
    },
    [setHiddenKeys, setSelectedKeys, withDescendants]
  );
  const showRows = useCallback(
    (keys: readonly RowKey[]) =>
      setHiddenKeys((prev) => {
        if (!keys.some((k) => prev.has(k))) return prev;
        const next = new Set(prev);
        for (const k of keys) next.delete(k);
        return next;
      }),
    [setHiddenKeys]
  );
  /** Label of a row: its tree column (else first column) text. */
  const rowLabel = (row: T): string => {
    const col = colLayout.byField.get(treeColumnField ?? navFields[0])?.column;
    return col ? formatCellValue(col, getCellValue(col, row), row) : '';
  };
  const getHiddenRowEntries = () =>
    [...hiddenKeys].map((key) => {
      const row = model.nodes.get(key)?.data;
      return { key, label: row ? rowLabel(row) : key };
    });

  const changePage = useCallback(
    (p: number, size: number) => {
      const sizeChanged = size !== pageSizeRef.current;
      if (sizeChanged) {
        setPageSize(size);
        pageSizeRef.current = size;
      }
      // The page state only reports a change of page number; a new page size on the same page
      // (e.g. page 1) must still reach onPageChange so server paging refetches.
      if (sizeChanged && p === page) propsRef.current.onPageChange?.(p, size);
      else setPageState(p);
      if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    },
    [setPageState, page]
  );

  const filterRef = useRef(filter);
  filterRef.current = filter;
  const setFilter = useCallback(
    (f: FilterState) => {
      setFilterState(f);
      if (paging) setPageState(1);
    },
    [setFilterState, setPageState, paging]
  );
  const setColumnFilter = useCallback(
    (field: string, f: ColumnFilter | null) => {
      const cur = filterRef.current;
      const rest = cur.columns.filter((c) => c.field !== field);
      setFilter({ ...cur, columns: f ? [...rest, f] : rest });
    },
    [setFilter]
  );
  const filteredFields = useMemo(() => new Set(filter.columns.map((c) => c.field)), [filter]);

  const setColumnVisible = useCallback(
    (field: string, visible: boolean) =>
      setColumnVisibility((prev) => ({ ...prev, [field]: visible })),
    [setColumnVisibility]
  );
  const reorderColumn = useCallback(
    (field: string, beforeField: string | null) => {
      if (isSyntheticField(field)) return;
      setColumnOrder(
        moveColumn(
          stateColumns.map((c) => c.field),
          field,
          beforeField && isSyntheticField(beforeField)
            ? (stateColumns[0]?.field ?? null)
            : beforeField
        )
      );
    },
    [setColumnOrder, stateColumns]
  );

  const getDistinctValues = useCallback(
    (field: string) => {
      const remote = propsRef.current.getFilterValues;
      if (remote) return remote(field);
      const col = gridColumns.find((c) => c.field === field);
      if (!col) return [];
      const seen = new Map<string, { value: unknown; label: string }>();
      for (const node of model.nodes.values()) {
        const v = getCellValue(col, node.data);
        const k = String(v ?? '');
        if (!seen.has(k)) seen.set(k, { value: v, label: formatCellValue(col, v, node.data) });
      }
      return [...seen.values()].sort((a, b) => collator.compare(a.label, b.label));
    },
    [gridColumns, model]
  );

  // dataBound parity: after the DOM is updated but before paint (Syncfusion fires dataBound
  // synchronously after rendering), so handlers that adjust the DOM cause no visible flicker.
  useLayoutEffect(() => {
    propsRef.current.onDataBound?.(rows);
  }, [rows]);

  // Infinite scrolling (remote): load more when near the bottom.
  const loadingMoreRef = useRef(false);
  const hasLoadMore = Boolean(props.onLoadMore);
  const checkLoadMore = useCallback(() => {
    const sc = scrollerRef.current;
    const P = propsRef.current;
    if (!sc || !P.onLoadMore || !P.hasMore || loadingMoreRef.current) return;
    if (sc.scrollHeight - sc.scrollTop - sc.clientHeight > Math.max(200, sc.clientHeight)) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    void callSafely(() => P.onLoadMore!())
      .catch((error: unknown) => propsRef.current.onError?.({ action: 'loadMore', error }))
      .finally(() => {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      });
  }, []);
  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc || !hasLoadMore) return;
    sc.addEventListener('scroll', checkLoadMore, { passive: true });
    return () => sc.removeEventListener('scroll', checkLoadMore);
    // Subscribe once, not on every render with an inline onLoadMore (read through propsRef).
  }, [hasLoadMore, checkLoadMore]);
  useEffect(() => {
    // Content shorter than the viewport: keep loading.
    if (props.onLoadMore && props.hasMore) checkLoadMore();
  }, [rows, props.onLoadMore, props.hasMore, checkLoadMore]);

  const pendingScroll = useRef<{
    key: RowKey;
    align: 'start' | 'center' | 'end' | 'nearest';
  } | null>(null);
  /** Re-runs the reveal effect even when scrollToRow changed no other state. */
  const [scrollRequest, setScrollRequest] = useState(0);
  useEffect(() => {
    const pending = pendingScroll.current;
    if (!pending) return;
    const index = rowIndexByKey.get(pending.key);
    if (index !== undefined) {
      pendingScroll.current = null;
      scrollIndexIntoView(index, pending.align);
      return;
    }
    // Not on this page. Ancestors are expanded by now, so find the row's page among all
    // visible rows; if it is not there (e.g. filtered out) give up instead of jumping later.
    const vi = pipeline.visibleRows.findIndex((r) => r.key === pending.key);
    if (vi < 0 || !paging || paging.mode !== 'client') {
      pendingScroll.current = null;
      return;
    }
    const size = pageSizeRef.current;
    const unitIndex =
      paging.sizeMode === 'rows'
        ? vi
        : pipeline.visibleRows.slice(0, vi + 1).filter((r) => r.depth === 0).length - 1;
    const target = Math.floor(unitIndex / size) + 1;
    if (target === page) pendingScroll.current = null;
    else changePage(target, size);
  }, [
    rowIndexByKey,
    scrollIndexIntoView,
    pipeline.visibleRows,
    paging,
    page,
    changePage,
    scrollRequest,
  ]);

  // ------------------------------------------------------------- export
  const exportColumns = () =>
    colLayout.columns
      .filter((rc) => !rc.column.excludeFromExport && !isSyntheticField(rc.column.field))
      .map((rc) => ({
        column: rc.column,
        width: rc.baseWidth,
        label:
          rc.column.headerLabel ??
          (typeof rc.column.headerText === 'string' ? rc.column.headerText : rc.column.field),
      }));

  // Indent / outdent placements (also used to enable toolbar / menu items).
  const targetKeysFor = (keys?: readonly RowKey[]): RowKey[] => {
    if (keys && keys.length) return [...keys];
    if (selectedKeys.size) {
      // Selected rows in view order — O(selection), not O(rows) (this runs on renders).
      const at = new Map<RowKey, number>();
      for (const k of selectedKeys) {
        const i = rowIndexByKey.get(k);
        if (i !== undefined && rows[i].node.kind === 'data') at.set(k, i);
      }
      return [...at.keys()].sort((a, b) => at.get(a)! - at.get(b)!);
    }
    return active && model.nodes.has(active.rowKey) ? [active.rowKey] : [];
  };
  const siblingsOf = (p: RowKey | null) => pipeline.order.get(p) ?? [];
  const runMove = (placement: DropPlacement | null, source: 'indent' | 'outdent'): boolean => {
    if (!placement) return false;
    const targetRow = model.nodes.get(placement.targetKey)?.data;
    if (!targetRow) return false;
    propsRef.current.onRowDrop?.({
      ...placement,
      sourceRows: placement.sourceKeys.map((k) => model.nodes.get(k)!.data),
      targetRow,
      source,
    });
    if (source === 'indent') toggleRow(placement.targetKey, true);
    return true;
  };

  // ---------------------------------------------------------- imperative API
  const latest = {
    model,
    rows,
    visibleRows: pipeline.visibleRows,
    pipeline,
    rowIndexByKey,
    colLayout,
    selectedKeys,
    widths,
    expansion,
    detailKeys,
    batch,
    stateColumns,
    treeColumnField,
    active,
    toggleRow,
    scrollIndexIntoView,
    applySelection,
    setFilter,
    changePage,
    focusCell,
    exportColumns,
    setDetailKeys,
    autoFitColumns,
    doCopy,
    doPaste,
    selectedCellList,
    targetKeysFor,
    runMove,
    siblingsOf,
    zoom,
    density,
    hiddenKeys,
    hideRows,
    showRows,
  };
  const apiStateRef = useRef(latest);
  apiStateRef.current = latest;

  const api = useMemo<TreeGridApi<T>>(() => {
    // million-ignore
    const L = () => apiStateRef.current;
    const snapshot = (options: ExportOptions = {}): ExportSnapshot<T> => {
      const s = L();
      const scope = options.scope ?? 'view';
      let source: readonly VisibleRow<T>[];
      if (scope === 'page') source = s.rows;
      else if (scope === 'all')
        source = flattenVisibleRows(s.model, s.pipeline.groupedOrder, s.pipeline.groups, {
          rowExpansion: EXPANDED_ALL,
          collapsedGroups: EMPTY_KEYS,
        });
      else if (scope === 'selected')
        source = s.visibleRows.filter((r) => r.node.kind === 'data' && s.selectedKeys.has(r.key));
      else source = s.visibleRows;
      const cols = s.exportColumns();
      const out: ExportRow<T>[] = [];
      for (const r of source) {
        if (r.node.kind === 'data') out.push({ kind: 'data', row: r.node.data, depth: r.depth });
        else if (r.node.kind === 'group') {
          const g = r.node;
          const col = cols.find((c) => c.column.field === g.field);
          out.push({
            kind: 'group',
            depth: r.depth,
            aggregates: g.aggregates,
            label: `${col?.label ?? g.field}: ${g.value === null || g.value === undefined || g.value === '' ? '(empty)' : String(g.value)} (${g.count})`,
          });
        }
      }
      return {
        columns: cols,
        rows: out,
        frozenColumns: s.colLayout.left.filter(
          (rc) => !rc.column.excludeFromExport && !isSyntheticField(rc.column.field)
        ).length,
        treeField: s.treeColumnField,
        footer: s.pipeline.footer?.aggregates,
      };
    };
    const runExport = async (kind: 'excel' | 'pdf' | 'csv', options?: ExportOptions) => {
      const opts = { ...propsRef.current.exportOptions, ...options };
      const mod = await import('../export');
      const snap = snapshot(opts);
      const ext = kind === 'excel' ? 'xlsx' : kind;
      const named = {
        ...opts,
        fileName: opts.fileName
          ? `${opts.fileName.replace(/\.(xlsx|pdf|csv)$/i, '')}.${ext}`
          : `export.${ext}`,
      };
      if (kind === 'excel') return mod.exportToExcel(snap, named);
      if (kind === 'pdf') return mod.exportToPdf(snap, named);
      return mod.exportToCsv(snap, named);
    };
    const batchChanges = (): BatchSaveArgs<T> => {
      const s = L();
      const cols = s.colLayout.columns.map((rc) => rc.column);
      const changed: BatchSaveArgs<T>['changed'] = [];
      for (const [rowKey, changes] of s.batch.changes) {
        const row = s.model.nodes.get(rowKey)?.data;
        if (row && !s.batch.deleted.has(rowKey))
          changed.push({
            row,
            rowKey,
            changes: { ...changes },
            newRow: applyDraft(cols, row, changes),
          });
      }
      const deleted: BatchSaveArgs<T>['deleted'] = [];
      for (const rowKey of s.batch.deleted) {
        const row = s.model.nodes.get(rowKey)?.data;
        if (row) deleted.push({ row, rowKey });
      }
      const added: BatchSaveArgs<T>['added'] = s.batch.added.map((a) => ({
        row: a.row as T,
        tempKey: a.key,
        parentKey: a.placement.parentKey,
        index: a.placement.index,
      }));
      return { changed, deleted, added };
    };
    const levelKeys = (level: number, cmp: (depth: number) => boolean) => {
      const out: RowKey[] = [];
      for (const node of L().model.nodes.values()) {
        if (node.childKeys.length && cmp(node.depth) && (level >= 0 || true)) out.push(node.key);
      }
      return out;
    };
    return {
      expandByKey: (key) => L().toggleRow(key, true),
      collapseByKey: (key) => L().toggleRow(key, false),
      toggleByKey: (key) => L().toggleRow(key),
      expandAll: () => {
        setExpansion(EXPANDED_ALL);
        setCollapsedGroups(EMPTY_KEYS);
      },
      collapseAll: () => setExpansion(COLLAPSED_ALL),
      isExpanded: (key) => isKeyExpanded(L().expansion, key),
      getExpandedKeys: () => {
        const { model: m, expansion: ex } = L();
        const out: RowKey[] = [];
        for (const node of m.nodes.values()) {
          if (node.childKeys.length > 0 && isKeyExpanded(ex, node.key)) out.push(node.key);
        }
        return out;
      },
      expandAtLevel: (level) =>
        setExpansion((prev) =>
          setKeysExpanded(
            prev,
            levelKeys(level, (d) => d === level),
            true
          )
        ),
      collapseAtLevel: (level) =>
        setExpansion((prev) =>
          setKeysExpanded(
            prev,
            levelKeys(level, (d) => d === level),
            false
          )
        ),
      expandToLevel: (level) =>
        setExpansion(
          setKeysExpanded(
            COLLAPSED_ALL,
            levelKeys(level, (d) => d < level),
            true
          )
        ),
      getCurrentViewRecords: () =>
        L()
          .rows.filter((r) => r.node.kind === 'data' && !isNewRowKey(r.key))
          .map((r) => (r.node as RowNode<T>).data),
      getVisibleRows: () => L().rows,
      getRowByKey: (key) => L().model.nodes.get(key)?.data,
      getParentKey: (key) => L().model.nodes.get(key)?.parentKey ?? null,
      getRowIndexByKey: (key) => L().rowIndexByKey.get(key) ?? -1,
      getRowElement: (key) => {
        const root = rootRef.current;
        if (!root) return null;
        for (const el of root.querySelectorAll<HTMLElement>('[data-rtg-row]')) {
          if (el.dataset.rtgRow === key) return el;
        }
        return null;
      },
      scrollToRow: (key, align = 'nearest') => {
        const s = L();
        const index = s.rowIndexByKey.get(key);
        if (index !== undefined) {
          s.scrollIndexIntoView(index, align);
          return;
        }
        if (!s.model.nodes.has(key)) return;
        // Reveal: expand ancestors now; after that render the reveal effect moves to the
        // row's page (computed from the expanded rows) and scrolls to it.
        pendingScroll.current = { key, align };
        const ancestors = collectAncestorKeys(s.model, key);
        if (ancestors.length) setExpansion((prev) => setKeysExpanded(prev, ancestors, true));
        setScrollRequest((n) => n + 1);
      },
      scrollToTop: () => {
        if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
      },
      getScrollState: () => ({
        top: scrollerRef.current?.scrollTop ?? 0,
        left: scrollerRef.current?.scrollLeft ?? 0,
      }),
      restoreScroll: ({ top, left }) => {
        const el = scrollerRef.current;
        if (!el) return;
        el.scrollTop = top;
        el.scrollLeft = left;
      },
      getColumnByField: (field) =>
        propsRef.current.columns.find((c) => c.field === field) ??
        L().stateColumns.find((c) => c.field === field),
      getColumnLayout: () => L().colLayout,
      getColumnWidths: () => {
        const out: Record<string, number> = {};
        for (const rc of L().colLayout.columns) out[rc.column.field] = rc.baseWidth;
        return out;
      },
      setColumnWidth: (field, w) => {
        const col = L().stateColumns.find((c) => c.field === field);
        if (!col) return;
        setWidths((prev) => ({ ...prev, [field]: clampColumnWidth(col, w) }));
      },
      resetColumnWidths: () => setWidths(EMPTY_WIDTHS),
      getColumnOrder: () => L().stateColumns.map((c) => c.field),
      setColumnOrder: (order) => setColumnOrder([...order]),
      setColumnVisible: (field, visible) =>
        setColumnVisibility((prev) => ({ ...prev, [field]: visible })),
      resetColumns: () => {
        setColumnOrder(EMPTY_ORDER);
        setColumnVisibility(EMPTY_VISIBILITY);
        setWidths(EMPTY_WIDTHS);
      },
      openColumnChooser: (anchor) => setChooserAnchor(anchor ?? rootRef.current),
      autoFitColumns: (fields) => L().autoFitColumns(fields),
      setSort: (s) => setSort(s),
      clearSort: () => setSort(EMPTY_SORT),
      setFilter: (f) => L().setFilter(f),
      clearFilter: () => L().setFilter(EMPTY_FILTER),
      search: (text) => L().setFilter({ ...filterRef.current, search: text }),
      setGroupBy: (g) => setGroupBy(g),
      setPage: (p, size) => L().changePage(p, size ?? pageSizeRef.current),
      selectRow: (keyOrIndex, additive = false) => {
        // A number is a row index in the current view (Syncfusion `selectRow(index)`).
        const key =
          typeof keyOrIndex === 'number' ? L().rows[keyOrIndex]?.key : (keyOrIndex as RowKey);
        if (key === undefined) return;
        L().applySelection(key, { ctrlKey: additive, metaKey: false, shiftKey: false });
      },
      selectAll: () =>
        setSelectedKeys(
          new Set(
            L()
              .visibleRows.filter((r) => r.node.kind === 'data')
              .map((r) => r.key)
          )
        ),
      clearSelection: () => {
        setSelectedKeys(EMPTY_KEYS);
        setCellSel(null);
      },
      getSelectedKeys: () => [...L().selectedKeys],
      getSelectedRecords: () => {
        const s = L();
        const out: T[] = [];
        for (const k of s.selectedKeys) {
          const d = s.model.nodes.get(k)?.data;
          if (d) out.push(d);
        }
        return out;
      },
      getSelectedCells: () => L().selectedCellList(),
      selectCells: (from, to) => setCellSel({ anchor: from, focus: to ?? from }),
      copySelection: (withHeaders) =>
        L().doCopy(withHeaders ?? Boolean(propsRef.current.copyHeaders)),
      paste: (text) => L().doPaste(text),
      getActiveCell: () => L().active,
      focusCell: (key, field) => {
        const s = L();
        const f =
          field ??
          s.active?.field ??
          s.colLayout.columns.find((c) => !isSyntheticField(c.column.field))?.column.field;
        if (!f) return;
        s.focusCell({ rowKey: key, field: f });
        scrollerRef.current?.focus({ preventScroll: true });
      },
      toggleDetailRow: (key, open) =>
        L().setDetailKeys((prev) => {
          const isOpen = prev.has(key);
          const want = open ?? !isOpen;
          if (want === isOpen) return prev;
          const next = new Set(prev);
          if (want) next.add(key);
          else next.delete(key);
          return next;
        }),
      getDetailRowKeys: () => [...L().detailKeys],
      indentRows: (keys) => {
        const s = L();
        return s.runMove(resolveIndent(s.model, s.targetKeysFor(keys), s.siblingsOf), 'indent');
      },
      outdentRows: (keys) => {
        const s = L();
        return s.runMove(resolveOutdent(s.model, s.targetKeysFor(keys), s.siblingsOf), 'outdent');
      },
      startEdit: (key, field) => editActionsRef.current.startEdit(key, field),
      endEdit: () => commitEdit(),
      cancelEdit: () => editActionsRef.current.cancel(),
      isEditing: () => editingSessionRef.current !== null,
      addRow: (defaults, options) => {
        if (options?.position === 'child' && options.targetKey)
          L().toggleRow(options.targetKey, true);
        editActionsRef.current.startAdd(
          defaults as Record<string, unknown> | undefined,
          options ?? null
        );
      },
      deleteRows: (keys) => editActionsRef.current.deleteRows(keys),
      saveBatch: () => editActionsRef.current.saveBatch(),
      cancelBatch: () => editActionsRef.current.cancelBatch(),
      getBatchChanges: batchChanges,
      exportToExcel: (o) => runExport('excel', o),
      exportToPdf: (o) => runExport('pdf', o),
      exportToCsv: (o) => runExport('csv', o),
      getExportSnapshot: (o) => snapshot(o),
      print: async (o) => {
        const opts = { ...propsRef.current.exportOptions, ...o };
        const mod = await import('../export');
        await mod.printGrid(snapshot(opts), { ...opts, rtl: Boolean(propsRef.current.enableRtl) });
      },
      clearPersistedState: () => {
        if (propsRef.current.persistKey) clearGridState(propsRef.current.persistKey);
      },
      getZoom: () => L().zoom,
      setZoom: (z) => setZoom(z),
      zoomIn: () => setZoom((z) => z + ZOOM_STEP),
      zoomOut: () => setZoom((z) => z - ZOOM_STEP),
      resetZoom: () => setZoom(1),
      getDensity: () => L().density,
      setDensity: (d) => setDensity(d),
      hideRows: (keys) => {
        const s = L();
        s.hideRows(s.targetKeysFor(keys));
      },
      showRows: (keys) => L().showRows(keys),
      showAllRows: () => setHiddenKeys(EMPTY_KEYS),
      getHiddenRowKeys: () => [...L().hiddenKeys],
      isRowHidden: (key) => L().hiddenKeys.has(key),
      refresh: () => forceRender(),
      getElement: () => rootRef.current,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    setSort,
    setGroupBy,
    setSelectedKeys,
    setWidths,
    setColumnOrder,
    setColumnVisibility,
    setZoom,
    setDensity,
    setHiddenKeys,
  ]);
  const editActionsRef = useRef(editActions);
  editActionsRef.current = editActions;
  const editingSessionRef = useRef(session);
  editingSessionRef.current = session;

  useImperativeHandle(props.ref, () => api, [api]);

  // ------------------------------------------------------------ context menu
  const resolveMenuItems = (entries: ReadonlyArray<ContextMenuEntry<T>>): ContextMenuItem<T>[] => {
    const t = locale;
    const isBody = (c: ContextMenuContext<T>) => c.area === 'body';
    const builtIn: Record<string, ContextMenuItem<T>> = {
      copy: {
        id: 'copy',
        label: t.copy,
        icon: <CopyIcon />,
        onClick: () => void api.copySelection(false),
      },
      copyWithHeaders: {
        id: 'copyWithHeaders',
        label: t.copyWithHeaders,
        icon: <CopyIcon />,
        onClick: () => void api.copySelection(true),
      },
      edit: {
        id: 'edit',
        label: t.edit,
        icon: <EditIcon />,
        hidden: (c) => !isBody(c) || !editingFeature || Boolean(session),
        onClick: (c) => c.rowKey && editActions.startEdit(c.rowKey, c.field),
      },
      delete: {
        id: 'delete',
        label: t.delete,
        icon: <DeleteIcon />,
        hidden: (c) => !isBody(c) || !editingFeature?.allowDeleting,
        onClick: (c) =>
          editActions.deleteRows(
            selectedInView.length ? selectedInView : c.rowKey ? [c.rowKey] : []
          ),
      },
      save: {
        id: 'save',
        label: t.save,
        icon: <SaveIcon />,
        hidden: () => !session,
        onClick: () => editActions.commit(),
      },
      cancel: {
        id: 'cancel',
        label: t.cancel,
        icon: <ClearIcon />,
        hidden: () => !session,
        onClick: () => editActions.cancel(),
      },
      addAbove: {
        id: 'addAbove',
        label: t.addAbove,
        icon: <AddIcon />,
        hidden: (c) => !isBody(c) || !editingFeature?.allowAdding,
        onClick: (c) => api.addRow(undefined, { position: 'above', targetKey: c.rowKey }),
      },
      addBelow: {
        id: 'addBelow',
        label: t.addBelow,
        icon: <AddIcon />,
        hidden: (c) => !isBody(c) || !editingFeature?.allowAdding,
        onClick: (c) => api.addRow(undefined, { position: 'below', targetKey: c.rowKey }),
      },
      addChild: {
        id: 'addChild',
        label: t.addChild,
        icon: <AddIcon />,
        hidden: (c) => !isBody(c) || !editingFeature?.allowAdding,
        onClick: (c) => api.addRow(undefined, { position: 'child', targetKey: c.rowKey }),
      },
      indent: {
        id: 'indent',
        label: t.indent,
        icon: <IndentIcon />,
        hidden: (c) => !isBody(c),
        disabled: (c) => !c.rowKey || !resolveIndent(model, targetKeysFor(), siblingsOf),
        onClick: () => api.indentRows(),
      },
      outdent: {
        id: 'outdent',
        label: t.outdent,
        icon: <OutdentIcon />,
        hidden: (c) => !isBody(c),
        disabled: (c) => !c.rowKey || !resolveOutdent(model, targetKeysFor(), siblingsOf),
        onClick: () => api.outdentRows(),
      },
      expandRow: {
        id: 'expandRow',
        label: locale.expandRow,
        icon: <ExpandAllIcon />,
        hidden: (c) =>
          !isBody(c) ||
          !c.rowKey ||
          !rows[rowIndexByKey.get(c.rowKey) ?? -1]?.hasChildren ||
          isKeyExpanded(expansion, c.rowKey),
        onClick: (c) => c.rowKey && toggleRow(c.rowKey, true),
      },
      collapseRow: {
        id: 'collapseRow',
        label: locale.collapseRow,
        icon: <CollapseAllIcon />,
        hidden: (c) =>
          !isBody(c) ||
          !c.rowKey ||
          !rows[rowIndexByKey.get(c.rowKey) ?? -1]?.hasChildren ||
          !isKeyExpanded(expansion, c.rowKey),
        onClick: (c) => c.rowKey && toggleRow(c.rowKey, false),
      },
      expandAll: {
        id: 'expandAll',
        label: t.expandAll,
        icon: <ExpandAllIcon />,
        onClick: () => api.expandAll(),
      },
      collapseAll: {
        id: 'collapseAll',
        label: t.collapseAll,
        icon: <CollapseAllIcon />,
        onClick: () => api.collapseAll(),
      },
      sortAscending: {
        id: 'sortAscending',
        label: t.sortAscending,
        icon: <SortAscIcon />,
        hidden: (c) =>
          !features.sort ||
          !c.column ||
          c.column.allowSorting === false ||
          isSyntheticField(c.column.field),
        onClick: (c) => c.field && setSort([{ field: c.field, direction: 'asc' }]),
      },
      sortDescending: {
        id: 'sortDescending',
        label: t.sortDescending,
        icon: <SortDescIcon />,
        hidden: (c) =>
          !features.sort ||
          !c.column ||
          c.column.allowSorting === false ||
          isSyntheticField(c.column.field),
        onClick: (c) => c.field && setSort([{ field: c.field, direction: 'desc' }]),
      },
      clearSort: {
        id: 'clearSort',
        label: t.clearSort,
        icon: <ClearIcon />,
        hidden: () => !sort.length,
        onClick: () => setSort(EMPTY_SORT),
      },
      autoFit: {
        id: 'autoFit',
        label: t.autoFit,
        icon: <AutoFitIcon />,
        hidden: (c) => !c.field || isSyntheticField(c.field),
        onClick: (c) => c.field && autoFitColumns([c.field]),
      },
      autoFitAll: {
        id: 'autoFitAll',
        label: t.autoFitAll,
        icon: <AutoFitIcon />,
        onClick: () => autoFitColumns(),
      },
      excelExport: {
        id: 'excelExport',
        label: t.excel,
        icon: <ExcelIcon />,
        onClick: () => void api.exportToExcel(),
      },
      pdfExport: {
        id: 'pdfExport',
        label: t.pdf,
        icon: <PdfIcon />,
        onClick: () => void api.exportToPdf(),
      },
      csvExport: {
        id: 'csvExport',
        label: t.csv,
        icon: <CsvIcon />,
        onClick: () => void api.exportToCsv(),
      },
      print: { id: 'print', label: t.print, icon: <PrintIcon />, onClick: () => void api.print() },
      hideRow: {
        id: 'hideRow',
        // Right-click selects the row first, so this hides the selection (or that one row).
        label: t.hideRow(Math.max(1, selectedInView.length)),
        icon: <HideIcon />,
        hidden: (c) => !isBody(c) || !c.rowKey,
        onClick: (c) =>
          hideRows(
            c.rowKey && selectedInView.includes(c.rowKey)
              ? selectedInView
              : c.rowKey
                ? [c.rowKey]
                : []
          ),
      },
      showAllRows: {
        id: 'showAllRows',
        label: t.showAllRows,
        icon: <ShowIcon />,
        hidden: () => hiddenKeys.size === 0,
        onClick: () => api.showAllRows(),
      },
      zoomIn: {
        id: 'zoomIn',
        label: t.zoomIn,
        icon: <ZoomInIcon />,
        disabled: () => zoom >= 2,
        onClick: () => api.zoomIn(),
      },
      zoomOut: {
        id: 'zoomOut',
        label: t.zoomOut,
        icon: <ZoomOutIcon />,
        disabled: () => zoom <= 0.5,
        onClick: () => api.zoomOut(),
      },
      resetZoom: {
        id: 'resetZoom',
        label: `${t.resetZoom} (${t.zoomLevel(Math.round(zoom * 100))})`,
        hidden: () => zoom === 1,
        onClick: () => api.resetZoom(),
      },
    };
    return entries.map((entry, i) => {
      if (entry === 'separator') return { id: `sep-${i}`, separator: true };
      if (typeof entry === 'string') return builtIn[entry] ?? { id: entry, label: entry };
      return entry.items ? { ...entry, items: resolveMenuItems(entry.items) } : entry;
    });
  };

  // ---------------------------------------------------------------- render
  const virtualized = Boolean(virt);
  const { start, end } = ranges.rows;
  const renderStart = virtualized ? Math.min(start, bodyRows.length) : 0;
  const renderEnd = virtualized ? Math.min(end, bodyRows.length) : bodyRows.length;
  const fixedHeight = !dynamic && typeof rowHeight === 'number' ? rowHeight : undefined;
  const spanInfo = useMemo(
    () =>
      spanColumns && !vertical
        ? computeSpans(bodyRows, renderStart, renderEnd, colLayout, rowLayout)
        : null,
    [spanColumns, vertical, bodyRows, renderStart, renderEnd, colLayout, rowLayout]
  );

  // Scroll-scaled (1M+ rows): rows are placed relative to the first rendered row inside a
  // "rows window" that useVirtualRanges moves on every scroll; offsets stay small numbers.
  const windowBase = scrollScaled ? rowLayout.offsetOf(renderStart) : 0;
  vscroll.windowBase.current = windowBase;
  useLayoutEffect(() => {
    const el = vscroll.windowRef.current;
    if (el) el.style.transform = `translateY(${vscroll.windowOffset()}px)`;
  });

  const renderRow = (vrow: VisibleRow<T>, fullIndex: number, bodyIndex: number | null) => {
    const contentSized = isContentSized(vrow);
    const measured = dynamic || contentSized;
    const inBody = bodyIndex !== null;
    return (
      <GridRow<T>
        key={vrow.key}
        vrow={vrow}
        layout={colLayout}
        colRange={ranges.cols}
        top={inBody && virtualized ? rowLayout.offsetOf(bodyIndex) - windowBase : undefined}
        height={
          measured
            ? undefined
            : (fixedHeight ?? (inBody ? rowLayout.sizeOf(bodyIndex) : estimate(vrow)))
        }
        minHeight={dynamic ? estimate(vrow) : undefined}
        selected={selectedKeys.has(vrow.key)}
        treeColumnField={treeColumnField}
        indent={indent}
        ariaRowIndex={fullIndex + 2 + (flat.depth ?? 0)}
        getRowClassName={props.getRowClassName}
        getRowProps={props.getRowProps}
        groupRowLabel={props.groupRowLabel}
        isFullWidthRow={props.isFullWidthRow}
        renderFullWidthRow={props.renderFullWidthRow}
        renderDetailRow={props.renderDetailRow}
        rowTemplate={props.rowTemplate}
        measureRef={measured && inBody ? measurer.getMeasureRef(vrow.key) : undefined}
        idPrefix={idPrefix}
        activeField={active?.rowKey === vrow.key ? active.field : undefined}
        edit={rowEditView && session?.rowKey === vrow.key ? rowEditView : undefined}
        editActions={editActions}
        batchChanges={batch.changes.get(vrow.key)}
        deleted={batch.deleted.has(vrow.key)}
        isNew={isNewRowKey(vrow.key)}
        cellRange={
          cellRangeBounds && fullIndex >= cellRangeBounds.r0 && fullIndex <= cellRangeBounds.r1
            ? cellRangeBounds.range
            : undefined
        }
        spans={inBody ? spanInfo?.spans.get(bodyIndex) : undefined}
        clipMode={clipMode}
        vertical={vertical}
        alt={Boolean(props.enableAltRow) && fullIndex % 2 === 1}
        loadingChildren={loadingKeys.has(vrow.key)}
        treeLines={
          props.treeLines === true ? 'dashed' : props.treeLines ? props.treeLines : undefined
        }
      />
    );
  };

  const rowElements: ReactNode[] = [];
  if (spanInfo)
    for (const i of spanInfo.extraRows)
      rowElements.push(renderRow(bodyRows[i], i + frozenCount, i));
  for (let i = renderStart; i < renderEnd; i++) {
    rowElements.push(renderRow(bodyRows[i], i + frozenCount, i));
  }
  const frozenRowElements: ReactNode[] = [];
  for (let i = 0; i < frozenCount; i++) frozenRowElements.push(renderRow(rows[i], i, null));

  const isTreeGrid = model.isTree || groups.size > 0 || Boolean(hasChildrenField);
  const showPager = Boolean(paging && paging.showPager);
  const pagerTotal =
    paging?.mode === 'server' ? (props.totalCount ?? pipeline.total) : pipeline.total;
  const pagerPageCount =
    paging?.mode === 'server'
      ? Math.max(1, Math.ceil(pagerTotal / effectivePageSize))
      : pipeline.pageCount;

  const columnMenu = features.columnMenu;
  const showGroupPanel = Boolean(features.group?.showGroupPanel);
  const activeId =
    active && rowIndexByKey.has(active.rowKey)
      ? cellId(idPrefix, active.rowKey, active.field)
      : undefined;
  const pendingCount = batch.changes.size + batch.deleted.size + batch.added.length;
  const firstSelected = (): RowKey | undefined =>
    selectedInView[0] ??
    (active && rows[rowIndexByKey.get(active.rowKey) ?? -1]?.node.kind === 'data'
      ? active.rowKey
      : undefined);
  // Only worked out when the toolbar shows indent / outdent.
  const toolbarIndent = Boolean(
    props.toolbar?.some((item) => item === 'indent' || item === 'outdent')
  );
  const indentKeys = toolbarIndent ? targetKeysFor() : EMPTY_KEY_LIST;

  const editCtx = useMemo(
    () => ({
      actions: editingFeature ? editActions : null,
      editingRowKey: session && !session.dialog ? session.rowKey : null,
      saving: Boolean(session?.saving),
      canEdit: Boolean(editingFeature),
      canDelete: Boolean(editingFeature?.allowDeleting),
    }),
    [editingFeature, editActions, session]
  );

  const DragProvider = rowDrag?.Provider;
  const headerAndBody = (
    <>
      <div ref={headerRef} className="rtg__header" role="rowgroup" onClick={onHeaderClick}>
        {!vertical && (
          <GridHeader<T>
            layout={colLayout}
            colRange={ranges.cols}
            sort={sort}
            sortEnabled={Boolean(features.sort)}
            resizeEnabled={Boolean(features.resize)}
            onResizePointerDown={onResizePointerDown}
            onAutoFit={(field) => autoFitColumns([field])}
            onOpenMenu={columnMenu ? (field, anchor) => setMenu({ field, anchor }) : undefined}
            filteredFields={filteredFields}
            draggable={Boolean(features.columnReorder) || showGroupPanel}
            onReorder={features.columnReorder ? reorderColumn : null}
            groupRows={groupRows}
            nativeTitle={!props.tooltip}
          />
        )}
        {!vertical && features.filter?.ui === 'bar' && (
          <FilterBar<T>
            layout={colLayout}
            colRange={ranges.cols}
            filters={filter.columns}
            onChange={setColumnFilter}
          />
        )}
        {frozenRowElements.length > 0 && (
          <div
            className="rtg__frozen-rows"
            role="rowgroup"
            onClick={onBodyClick}
            onDoubleClick={onBodyDoubleClick}
            onMouseDown={onBodyMouseDown}
            onMouseOver={onBodyMouseOver}
          >
            {frozenRowElements}
          </div>
        )}
      </div>
      <div
        ref={bodyRef}
        className="rtg__body"
        role="rowgroup"
        style={{
          ...(virtualized
            ? { height: scrollScaled ? vscroll.scale.physicalSize : rowLayout.totalSize }
            : null),
          // Cards fit the viewport; the table layout needs the full column width.
          width: vertical ? '100%' : TOTAL_WIDTH_VAR,
        }}
        data-rtg-scaled={scrollScaled ? '' : undefined}
        onClick={onBodyClick}
        onDoubleClick={onBodyDoubleClick}
        onMouseDown={onBodyMouseDown}
        onMouseOver={onBodyMouseOver}
      >
        {scrollScaled ? (
          <div
            ref={vscroll.windowRef}
            className="rtg__rows-window"
            style={{ transform: `translateY(${vscroll.windowOffset()}px)` }}
          >
            {rowElements}
          </div>
        ) : (
          rowElements
        )}
      </div>
    </>
  );

  return (
    <GridLocaleContext.Provider value={locale}>
      <GridRtlContext.Provider value={rtl}>
        <GridEditContext.Provider value={editCtx}>
          <GridCheckboxContext.Provider value={checkboxCtx}>
            <div
              ref={rootRef}
              id={props.id}
              dir={rtl ? 'rtl' : undefined}
              className={joinClasses(
                'rtg',
                enableHover && 'rtg--hover',
                virtualized && 'rtg--virtual',
                rtl && 'rtg--rtl',
                vertical && 'rtg--vertical',
                (textWrap === 'content' || textWrap === 'both') && 'rtg--wrap-content',
                (textWrap === 'header' || textWrap === 'both') && 'rtg--wrap-header',
                gridLines !== 'default' && `rtg--lines-${gridLines}`,
                cellUnit && 'rtg--cell-select',
                density !== 'normal' && `rtg--density-${density}`,
                externalScroll && 'rtg--external-scroll',
                externalScrollXParent && 'rtg--external-scroll-x-parent',
                props.allowCellPopups && 'rtg--cell-popups',
                props.className
              )}
              style={
                {
                  height,
                  width,
                  '--rtg-zoom': String(zoom),
                  ...colVars,
                } as CSSProperties
              }
              data-rtg-zoom={zoom}
              data-rtg-density={density}
            >
              {props.toolbar && props.toolbar.length > 0 && (
                <GridToolbar
                  items={props.toolbar}
                  variant={props.toolbarVariant}
                  search={filter.search ?? ''}
                  onSearch={(text) => setFilter({ ...filterRef.current, search: text })}
                  hasSelection={Boolean(firstSelected())}
                  pending={Boolean(session) || pendingCount > 0}
                  pendingCount={pendingCount}
                  canAdd={Boolean(editingFeature?.allowAdding)}
                  canEdit={Boolean(editingFeature)}
                  canDelete={Boolean(editingFeature?.allowDeleting)}
                  canIndent={Boolean(
                    indentKeys.length && resolveIndent(model, indentKeys, siblingsOf)
                  )}
                  canOutdent={Boolean(
                    indentKeys.length && resolveOutdent(model, indentKeys, siblingsOf)
                  )}
                  onAdd={() =>
                    api.addRow(
                      undefined,
                      firstSelected()
                        ? { position: 'below', targetKey: firstSelected() }
                        : undefined
                    )
                  }
                  onEdit={() => {
                    const k = firstSelected();
                    if (k)
                      editActions.startEdit(k, active?.rowKey === k ? active.field : undefined);
                  }}
                  onDelete={() => {
                    const keys = selectedInView.length
                      ? selectedInView
                      : firstSelected()
                        ? [firstSelected()!]
                        : [];
                    editActions.deleteRows(keys);
                  }}
                  onUpdate={() => (session ? editActions.commit() : void editActions.saveBatch())}
                  onCancel={() => (session ? editActions.cancel() : editActions.cancelBatch())}
                  onExpandAll={api.expandAll}
                  onCollapseAll={api.collapseAll}
                  onIndent={() => api.indentRows()}
                  onOutdent={() => api.outdentRows()}
                  onOpenChooser={setChooserAnchor}
                  onExport={(format) =>
                    void (format === 'excel'
                      ? api.exportToExcel()
                      : format === 'pdf'
                        ? api.exportToPdf()
                        : api.exportToCsv())
                  }
                  onPrint={() => void api.print()}
                  zoom={zoom}
                  onZoom={setZoom}
                  onZoomStep={zoomStep}
                  density={density}
                  onDensity={setDensity}
                  hiddenCount={hiddenKeys.size}
                  getHiddenRows={getHiddenRowEntries}
                  onShowRows={showRows}
                />
              )}
              {showGroupPanel && (
                <GroupPanel<T>
                  groupBy={groupBy}
                  columns={stateColumns}
                  onChange={(g) => setGroupBy(g)}
                />
              )}
              <div
                ref={scrollerRef}
                className="rtg__scroller"
                role={isTreeGrid ? 'treegrid' : 'grid'}
                aria-label={props['aria-label']}
                aria-rowcount={pipeline.visibleRows.length + 1 + (flat.depth ?? 0)}
                aria-colcount={colLayout.columns.length}
                aria-multiselectable={selectionMode === 'multiple' || cellUnit ? true : undefined}
                aria-busy={loading || loadingMore || undefined}
                aria-activedescendant={keyboardNavigation ? activeId : undefined}
                tabIndex={0}
                onKeyDown={onKeyDown}
                onPaste={onPaste}
                onContextMenu={onContextMenu}
              >
                {DragProvider ? (
                  <DragProvider
                    gridId={idPrefix}
                    dropGroup={rowDrag!.dropGroup}
                    bodyRef={bodyRef}
                    scrollerRef={scrollerRef}
                    getState={() => ({
                      model: latestRef.current.model as never,
                      order: pipeline.order,
                      rows: latestRef.current.rows as never,
                      selectedKeys: apiStateRef.current.selectedKeys,
                      rowIndex: latestRef.current.rowIndexByKey,
                    })}
                    allowReparent={rowDrag!.allowReparent}
                    multiRow={rowDrag!.multiRow}
                    expandOnHoverMs={rowDrag!.expandOnHoverMs}
                    keepHoverOverSource={rowDrag!.keepHoverOverSource}
                    expandRow={(k) => toggleRow(k, true)}
                    dropBelowLastRow={rowDrag!.dropBelowLastRow}
                    dropPosition={props.dropPosition as never}
                    canDrop={props.canDrop as never}
                    onRowDragStart={onRowDragStartGated as never}
                    onRowDrop={props.onRowDrop as never}
                    onRowDragOut={props.onRowDragOut as never}
                    onRowDragEnd={props.onRowDragEnd}
                    renderDragPreview={props.renderDragPreview as never}
                    preview={rowDrag!.preview}
                    autoScroll={rowDrag!.autoScroll}
                    onDragValidityChange={props.onDragValidityChange}
                    getRowLabel={(row) => rowLabel(row as T)}
                  >
                    {headerAndBody}
                  </DragProvider>
                ) : (
                  headerAndBody
                )}
                {rows.length === 0 && !loading && (
                  <div className="rtg__empty" role="status">
                    {emptyMessage}
                  </div>
                )}
                {loadingMore && (
                  <div className="rtg__loading-more" role="status" aria-live="polite">
                    <span className="rtg__spinner rtg__spinner--small" aria-hidden="true" />
                    {locale.loadingMore}
                  </div>
                )}
                {pipeline.footer && !vertical && (
                  <GridFooter<T>
                    layout={colLayout}
                    colRange={ranges.cols}
                    aggregates={pipeline.footer.aggregates}
                    rows={pipeline.footer.rows}
                  />
                )}
              </div>
              {loading && (
                <div className="rtg__loading" role="status" aria-live="polite">
                  <span className="rtg__spinner" aria-hidden="true" />
                  <span className="rtg__visually-hidden">{locale.loading}</span>
                </div>
              )}
              {props.horizontalScrollbar && (
                <GridHScrollbar
                  rootRef={rootRef}
                  scrollerRef={scrollerRef}
                  parentScrollsX={externalScrollXParent}
                  container={
                    typeof props.horizontalScrollbar === 'object'
                      ? props.horizontalScrollbar.container
                      : undefined
                  }
                  className={
                    typeof props.horizontalScrollbar === 'object'
                      ? props.horizontalScrollbar.className
                      : undefined
                  }
                  contentWidth={colLayout.totalWidth}
                />
              )}
              {props.tooltip && (
                <GridTooltipLayer<T>
                  hostRef={rootRef}
                  options={props.tooltip}
                  getRow={getTooltipRow}
                  getColumn={getTooltipColumn}
                />
              )}
              {showPager && paging && (
                <GridPager
                  page={pipeline.page}
                  pageCount={pagerPageCount}
                  pageSize={effectivePageSize}
                  pageSizes={paging.pageSizes}
                  total={pagerTotal}
                  unitLabel={
                    paging.sizeMode === 'roots' ? locale.topLevelRowsLabel : locale.rowsLabel
                  }
                  onChange={changePage}
                />
              )}
              {columnMenu && (
                <ColumnMenu<T>
                  anchorEl={menu?.anchor ?? null}
                  column={menu ? (gridColumns.find((c) => c.field === menu.field) ?? null) : null}
                  onClose={() => setMenu(null)}
                  sortDirection={
                    menu ? (sort.find((s) => s.field === menu.field)?.direction ?? null) : null
                  }
                  onSort={
                    features.sort && columnMenu.sort && menu
                      ? (dir) => {
                          const field = menu.field;
                          setSort(
                            dir
                              ? [{ field, direction: dir }]
                              : sort.filter((s) => s.field !== field)
                          );
                        }
                      : null
                  }
                  filter={menu ? filter.columns.find((f) => f.field === menu.field) : undefined}
                  onFilter={
                    features.filter && columnMenu.filter && menu
                      ? (f) => setColumnFilter(menu.field, f)
                      : null
                  }
                  getDistinctValues={getDistinctValues}
                  grouped={Boolean(menu && groupBy.includes(menu.field))}
                  onGroup={
                    features.group && columnMenu.group && menu
                      ? (g) => {
                          const field = menu.field;
                          setGroupBy(
                            g
                              ? [...groupBy.filter((f) => f !== field), field]
                              : groupBy.filter((f) => f !== field)
                          );
                        }
                      : null
                  }
                  onHide={
                    columnMenu.hide && menu ? () => setColumnVisible(menu.field, false) : null
                  }
                  onAutoFit={menu ? () => autoFitColumns([menu.field]) : null}
                  onAutoFitAll={() => autoFitColumns()}
                  onOpenChooser={columnMenu.hide ? (a) => setChooserAnchor(a) : null}
                />
              )}
              <ColumnChooser<T>
                anchorEl={chooserAnchor}
                onClose={() => setChooserAnchor(null)}
                columns={stateColumns}
                onToggle={setColumnVisible}
                onReset={() => {
                  setColumnVisibility(EMPTY_VISIBILITY);
                  setColumnOrder(EMPTY_ORDER);
                }}
              />
              {props.contextMenuItems && (
                <ContextMenu<T>
                  position={ctxMenu ? { x: ctxMenu.x, y: ctxMenu.y } : null}
                  ctx={ctxMenu?.ctx ?? null}
                  items={ctxMenu ? resolveMenuItems(props.contextMenuItems) : []}
                  onClose={() => setCtxMenu(null)}
                />
              )}
              {editingFeature && (
                <>
                  <EditDialog<T>
                    session={session}
                    columns={colLayout.columns
                      .map((rc) => rc.column)
                      .filter((c) => !isSyntheticField(c.field))}
                    actions={editActions}
                    title={props.editDialogTitle}
                  />
                  <ConfirmDeleteDialog
                    open={Boolean(editing.confirm)}
                    count={editing.confirm?.rowKeys.length ?? 0}
                    onClose={editing.confirmDelete}
                  />
                </>
              )}
            </div>
          </GridCheckboxContext.Provider>
        </GridEditContext.Provider>
      </GridRtlContext.Provider>
    </GridLocaleContext.Provider>
  );
}

export default RdsTreeGrid;
