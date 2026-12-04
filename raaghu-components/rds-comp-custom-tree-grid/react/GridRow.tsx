import { memo, type CSSProperties, type ReactNode } from 'react';
import type { ColumnLayout } from '../core/column-layout';
import { applyDraft, isColumnEditable } from '../core/edit';
import { formatAggregate } from '../core/format';
import { formatCellValue, getCellValue } from '../core/values';
import type {
  CellContext,
  DetailNode,
  GridRowData,
  GroupNode,
  GroupRowContext,
  ResolvedColumn,
  RowNode,
  SummaryNode,
  VisibleRow,
} from '../core/types';
import type { VisibleRange } from '../core/virtualizer';
import {
  cellPinClass,
  cellPositionStyle,
  centerWindow,
  joinClasses,
  TOTAL_WIDTH_VAR,
  useGridRtl,
} from './cell-layout';
import { cellId, DRAG_COLUMN_FIELD } from './constants';
import { CellEditor } from './editing/CellEditor';
import { TreeLines } from './TreeLines';
import type { EditActions } from './editing/useEditing';
import { useGridText, type GridLocaleText } from './locale';
import type { RowSpans } from './spans';
import type { RdsTreeGridProps, RowTemplateContext } from './types';

/** Inline edit state for the one row being edited (other rows get undefined → stay memoized). */
export interface RowEditView {
  field: string | null;
  focusField: string | null;
  draft: Readonly<Record<string, unknown>>;
  errors: Readonly<Record<string, string>>;
  saving: boolean;
}

export interface GridRowProps<T extends GridRowData> {
  vrow: VisibleRow<T>;
  layout: ColumnLayout<T>;
  colRange: VisibleRange;
  /** Absolute top offset (virtualized) — undefined renders in normal flow. */
  top: number | undefined;
  /** Fixed height, or undefined for content-sized (measured) rows. */
  height: number | undefined;
  /** Floor for content-sized rows (dynamic row height mode). */
  minHeight?: number;
  selected: boolean;
  treeColumnField: string | undefined;
  indent: number;
  ariaRowIndex: number;
  getRowClassName: RdsTreeGridProps<T>['getRowClassName'];
  getRowProps: RdsTreeGridProps<T>['getRowProps'];
  groupRowLabel: RdsTreeGridProps<T>['groupRowLabel'];
  isFullWidthRow: RdsTreeGridProps<T>['isFullWidthRow'];
  renderFullWidthRow: RdsTreeGridProps<T>['renderFullWidthRow'];
  renderDetailRow: RdsTreeGridProps<T>['renderDetailRow'];
  rowTemplate: RdsTreeGridProps<T>['rowTemplate'];
  measureRef: ((el: HTMLDivElement | null) => void) | undefined;
  /** Cell-id prefix (aria-activedescendant). */
  idPrefix: string;
  /** Field of the keyboard-active cell when it is in this row. */
  activeField: string | undefined;
  edit: RowEditView | undefined;
  editActions: EditActions;
  /** Pending batch values for this row. */
  batchChanges: Readonly<Record<string, unknown>> | undefined;
  deleted: boolean;
  /** New (unsaved) row. */
  isNew?: boolean;
  /** Selected cell range in this row (layout column indexes, inclusive). */
  cellRange?: { from: number; to: number };
  /** Merged cells touching this row. */
  spans?: RowSpans;
  /** Grid default `clipMode`. */
  clipMode: 'clip' | 'ellipsis' | 'ellipsisWithTooltip';
  /** Card layout (Syncfusion `rowRenderingMode: 'Vertical'`). */
  vertical: boolean;
  alt: boolean;
  loadingChildren: boolean;
  /** Draw tree connector lines in the tree column. */
  treeLines?: 'dashed' | 'solid';
}

// million-ignore
function Toggle({
  expanded,
  label,
  loading,
}: {
  expanded: boolean;
  label: string;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      className={joinClasses(
        'rtg__toggle',
        expanded && 'rtg__toggle--expanded',
        loading && 'rtg__toggle--loading'
      )}
      data-rtg-toggle=""
      aria-label={label}
      aria-expanded={expanded}
      aria-busy={loading || undefined}
      tabIndex={-1}
    >
      {loading ? (
        <span className="rtg__toggle-spinner" aria-hidden="true" />
      ) : (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">
          <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      )}
    </button>
  );
}

function cellContext<T extends GridRowData>(
  vrow: VisibleRow<T>,
  rc: ResolvedColumn<T>,
  rowData: T
): CellContext<T> {
  return {
    row: rowData,
    rowKey: vrow.key,
    value: getCellValue(rc.column, rowData),
    column: rc.column,
    depth: vrow.depth,
    rowIndex: vrow.index,
    expanded: vrow.expanded,
    hasChildren: vrow.hasChildren,
    isLastSibling: vrow.lastSibling ?? false,
    treeGuides: vrow.guides ?? 0,
  };
}

function renderDataCell<T extends GridRowData>(
  rc: ResolvedColumn<T>,
  props: GridRowProps<T>,
  node: RowNode<T>,
  rowData: T,
  t: GridLocaleText,
  rtl: boolean
): ReactNode {
  const { vrow, layout, treeColumnField, indent, edit, activeField, batchChanges } = props;
  const { column } = rc;
  const span = props.spans?.get(column.field);
  if (span === 'covered') {
    // Row-span covered cells keep their width (layout); col-span covered cells are absorbed.
    const colCovered = isColCovered(props.spans!, rc, layout);
    return colCovered ? null : (
      <div
        key={column.field}
        className="rtg__cell rtg__cell--covered"
        style={cellPositionStyle(rc, rtl)}
        aria-hidden="true"
      />
    );
  }
  const ctx = cellContext(vrow, rc, rowData);
  const editing =
    edit !== undefined &&
    (edit.field === null ? isColumnEditable(column, node.data) : edit.field === column.field);
  const error = editing ? edit.errors[column.field] : undefined;
  const content = editing ? (
    <CellEditor
      column={column}
      row={node.data}
      rowKey={vrow.key}
      value={edit.draft[column.field]}
      error={error}
      autoFocus={column.field === (edit.field ?? edit.focusField)}
      commitOnBlur={edit.field !== null}
      actions={props.editActions}
    />
  ) : column.cell ? (
    column.cell(ctx)
  ) : (
    formatCellValue(column, ctx.value, rowData)
  );
  const extraClass =
    typeof column.cellClassName === 'function' ? column.cellClassName(ctx) : column.cellClassName;
  const extraStyle =
    typeof column.cellStyle === 'function' ? column.cellStyle(ctx) : column.cellStyle;
  const extraProps = column.cellProps?.(ctx);
  const overflows =
    typeof column.overflow === 'function' ? column.overflow(ctx) : Boolean(column.overflow);
  const isTreeCell = column.field === treeColumnField;
  const active = activeField === column.field;
  const inRange =
    props.cellRange !== undefined &&
    rc.index >= props.cellRange.from &&
    rc.index <= props.cellRange.to;
  const clip = column.clipMode ?? props.clipMode;
  const style: CSSProperties = {
    ...cellPositionStyle(rc, rtl),
    ...extraStyle,
    ...extraProps?.style,
  };
  if (span) {
    if (span.width)
      Object.assign(style, { width: span.width, minWidth: span.width, maxWidth: span.width });
    if (span.height) style.height = span.height;
  }

  return (
    <div
      key={column.field}
      role="gridcell"
      aria-colindex={rc.index + 1}
      aria-colspan={span && span.colSpan > 1 ? span.colSpan : undefined}
      aria-rowspan={span && span.rowSpan > 1 ? span.rowSpan : undefined}
      aria-selected={inRange || undefined}
      data-field={column.field}
      data-rtg-clip={clip === 'ellipsisWithTooltip' ? 'tooltip' : undefined}
      id={active ? cellId(props.idPrefix, vrow.key, column.field) : undefined}
      aria-invalid={error ? true : undefined}
      {...extraProps}
      className={joinClasses(
        'rtg__cell',
        cellPinClass(rc, layout),
        column.textAlign && `rtg__cell--${column.textAlign}`,
        isTreeCell && 'rtg__cell--tree',
        editing && 'rtg__cell--editing',
        error && 'rtg__cell--invalid',
        batchChanges && column.field in batchChanges && 'rtg__cell--dirty',
        active && 'rtg__cell--active',
        inRange && 'rtg__cell--range',
        clip === 'clip' && 'rtg__cell--clip',
        column.wrap && 'rtg__cell--wrap',
        span && 'rtg__cell--span',
        overflows && 'rtg__cell--overflow',
        extraClass,
        extraProps?.className
      )}
      style={style}
    >
      {isTreeCell ? (
        <>
          {props.treeLines && (
            <TreeLines
              depth={vrow.depth}
              isLastSibling={vrow.lastSibling ?? false}
              treeGuides={vrow.guides ?? 0}
              expanded={vrow.expanded}
              hasChildren={vrow.hasChildren}
              step={indent}
              // Centre of the 20px expand toggle (it scales with zoom).
              origin="calc(10px * var(--rtg-zoom, 1))"
              variant={props.treeLines}
              className="rtg-tree-lines--cell"
            />
          )}
          <span className="rtg__indent" style={{ width: vrow.depth * indent }} aria-hidden="true" />
          {vrow.hasChildren ? (
            <Toggle
              expanded={vrow.expanded}
              label={vrow.expanded ? t.collapseRow : t.expandRow}
              loading={props.loadingChildren}
            />
          ) : (
            <span className="rtg__toggle-spacer" aria-hidden="true" />
          )}
          <span className="rtg__cell-content">{content}</span>
        </>
      ) : (
        content
      )}
    </div>
  );
}

/** A covered cell that sits right of a col-spanning cell in the same row is not rendered. */
function isColCovered<T extends GridRowData>(
  spans: RowSpans,
  rc: ResolvedColumn<T>,
  layout: ColumnLayout<T>
): boolean {
  const region =
    rc.pin === 'left' ? layout.left : rc.pin === 'right' ? layout.right : layout.center;
  const at = region.indexOf(rc);
  for (let i = at - 1; i >= 0; i--) {
    const s = spans.get(region[i].column.field);
    if (s && s !== 'covered') return s.colSpan > at - i;
    if (s !== 'covered') return false;
  }
  return false;
}

function renderAggregateCell<T extends GridRowData>(
  rc: ResolvedColumn<T>,
  props: GridRowProps<T>,
  kind: 'group' | 'summary',
  aggregates: Record<string, unknown>,
  label: ReactNode | null,
  rtl: boolean
): ReactNode {
  const { layout } = props;
  const { column } = rc;
  const active = props.activeField === column.field;
  const content = label ?? formatAggregate(column, aggregates[column.field]);
  return (
    <div
      key={column.field}
      role="gridcell"
      aria-colindex={rc.index + 1}
      data-field={column.field}
      id={active ? cellId(props.idPrefix, props.vrow.key, column.field) : undefined}
      className={joinClasses(
        'rtg__cell',
        `rtg__cell--${kind}`,
        cellPinClass(rc, layout),
        label !== null && `rtg__cell--${kind}-label`,
        column.textAlign && `rtg__cell--${column.textAlign}`,
        active && 'rtg__cell--active'
      )}
      style={cellPositionStyle(rc, rtl)}
    >
      {content}
    </div>
  );
}

// million-ignore
function GridRowInner<T extends GridRowData>(props: GridRowProps<T>) {
  const { vrow, layout, colRange, top, height, selected, ariaRowIndex, measureRef } = props;
  const t = useGridText();
  const rtl = useGridRtl();
  const { node } = vrow;
  const isGroup = node.kind === 'group';
  const isDetail = node.kind === 'detail';
  const isSummary = node.kind === 'summary';
  const dataNode = node.kind === 'data' ? node : null;
  const fullWidth =
    isDetail ||
    (dataNode !== null &&
      props.renderFullWidthRow !== undefined &&
      props.isFullWidthRow?.(dataNode.data) === true);
  // Group label goes in the tree column (else the first real column — never the drag column).
  const labelField =
    props.treeColumnField ??
    layout.columns.find(
      (rc) => rc.column.field !== DRAG_COLUMN_FIELD && !rc.column.field.startsWith('__rtg')
    )?.column.field;

  const cells: ReactNode[] = [];
  let hasRowSpan = false;
  if (fullWidth) {
    const owner = isDetail ? (node as DetailNode<T>) : null;
    const ctx = {
      row: owner ? owner.data : dataNode!.data,
      rowKey: owner ? owner.parentKey : vrow.key,
      depth: vrow.depth,
      rowIndex: vrow.index,
    };
    cells.push(
      <div
        key="__full"
        role="gridcell"
        aria-colindex={1}
        aria-colspan={layout.columns.length}
        className={joinClasses(
          'rtg__cell',
          'rtg__cell--full-width',
          isDetail && 'rtg__cell--detail'
        )}
      >
        {isDetail ? props.renderDetailRow?.(ctx) : props.renderFullWidthRow!(ctx)}
      </div>
    );
  } else if (dataNode && props.rowTemplate) {
    const ctx: RowTemplateContext<T> = {
      row: dataNode.data,
      rowKey: vrow.key,
      depth: vrow.depth,
      rowIndex: vrow.index,
      expanded: vrow.expanded,
      hasChildren: vrow.hasChildren,
      isLastSibling: vrow.lastSibling ?? false,
      treeGuides: vrow.guides ?? 0,
      columns: layout.columns,
      selected,
      toggle: vrow.hasChildren ? (
        <Toggle
          expanded={vrow.expanded}
          label={vrow.expanded ? t.collapseRow : t.expandRow}
          loading={props.loadingChildren}
        />
      ) : null,
    };
    cells.push(
      <div
        key="__tpl"
        role="gridcell"
        aria-colindex={1}
        aria-colspan={layout.columns.length}
        className="rtg__row-template"
      >
        {props.rowTemplate(ctx)}
      </div>
    );
  } else if (dataNode && props.vertical) {
    // Card layout: one label/value line per column.
    const rowData = props.batchChanges
      ? applyDraft(
          layout.columns.map((c) => c.column),
          dataNode.data,
          props.batchChanges
        )
      : dataNode.data;
    cells.push(
      <div
        key="__card"
        role="gridcell"
        aria-colindex={1}
        aria-colspan={layout.columns.length}
        className="rtg__card"
      >
        {layout.columns.map((rc) => {
          const label =
            rc.column.headerLabel ??
            (typeof rc.column.headerText === 'string' ? rc.column.headerText : rc.column.field);
          const cell = renderDataCell(
            rc,
            { ...props, spans: undefined },
            dataNode,
            rowData,
            t,
            rtl
          );
          if (!cell) return null;
          return (
            <div key={rc.column.field} className="rtg__card-line">
              <span className="rtg__card-label">{label}</span>
              <div className="rtg__card-value">{cell}</div>
            </div>
          );
        })}
      </div>
    );
  } else {
    // Pending batch values are shown in place (the source data is untouched until saveBatch).
    const rowData =
      dataNode && props.batchChanges
        ? applyDraft(
            layout.columns.map((c) => c.column),
            dataNode.data,
            props.batchChanges
          )
        : dataNode?.data;
    const {
      cols: centerCols,
      before,
      after,
      beforeStyle,
      afterStyle,
    } = centerWindow(layout, colRange);
    let groupLabel: ReactNode = null;
    if (isGroup) {
      const group = node as GroupNode;
      const groupCol = layout.byField.get(group.field)?.column;
      const fieldLabel =
        groupCol?.headerLabel ??
        (typeof groupCol?.headerText === 'string' && groupCol.headerText
          ? groupCol.headerText
          : group.field);
      const ctx: GroupRowContext = { group, expanded: vrow.expanded };
      groupLabel = (
        <>
          <span
            className="rtg__indent"
            style={{ width: vrow.depth * props.indent }}
            aria-hidden="true"
          />
          <Toggle
            expanded={vrow.expanded}
            label={vrow.expanded ? t.collapseGroup : t.expandGroup}
          />
          <span className="rtg__cell-content">
            {props.groupRowLabel
              ? props.groupRowLabel(ctx)
              : `${fieldLabel}: ${group.value === null || group.value === undefined || group.value === '' ? '(empty)' : String(group.value)} (${group.count})`}
          </span>
        </>
      );
    }
    const summaryLabel = isSummary ? (
      <>
        <span
          className="rtg__indent"
          style={{ width: vrow.depth * props.indent + 22 }}
          aria-hidden="true"
        />
        <span className="rtg__cell-content">{t.summary((node as SummaryNode).count)}</span>
      </>
    ) : null;
    const renderCell = (rc: ResolvedColumn<T>) => {
      if (isGroup) {
        return renderAggregateCell(
          rc,
          props,
          'group',
          (node as GroupNode).aggregates,
          rc.column.field === labelField ? groupLabel : null,
          rtl
        );
      }
      if (isSummary) {
        const s = node as SummaryNode;
        return renderAggregateCell(
          rc,
          props,
          'summary',
          s.aggregates,
          rc.column.field === labelField && s.aggregates[rc.column.field] === undefined
            ? summaryLabel
            : null,
          rtl
        );
      }
      const span = props.spans?.get(rc.column.field);
      if (span && span !== 'covered' && span.rowSpan > 1) hasRowSpan = true;
      return renderDataCell(rc, props, dataNode!, rowData!, t, rtl);
    };
    for (const rc of layout.left) cells.push(renderCell(rc));
    if (before > 0) cells.push(<div key="__before" className="rtg__spacer" style={beforeStyle} />);
    for (const rc of centerCols) cells.push(renderCell(rc));
    if (after > 0) cells.push(<div key="__after" className="rtg__spacer" style={afterStyle} />);
    for (const rc of layout.right) cells.push(renderCell(rc));
  }

  const classCtx = dataNode ? { row: dataNode.data, visibleRow: vrow, selected } : undefined;
  const extraClass = classCtx ? props.getRowClassName?.(classCtx) : undefined;
  const extraProps = classCtx ? props.getRowProps?.(classCtx) : undefined;

  const style: CSSProperties = { width: TOTAL_WIDTH_VAR, ...extraProps?.style };
  if (top !== undefined) {
    style.position = 'absolute';
    style.top = 0;
    style.transform = `translateY(${top}px)`;
  }
  // A merged cell reaching into the next rows must paint above them.
  if (hasRowSpan) {
    // Lift the row so its tall cell paints over the rows below. z-index needs a positioned
    // box: non-virtualized rows are in normal flow, so make them relative.
    style.zIndex = 2;
    if (style.position === undefined) style.position = 'relative';
  }
  if (height !== undefined) style.height = height;
  // Full-width rows are content-sized: their rowHeight is only a layout estimate, not a floor.
  else if (props.minHeight !== undefined && !fullWidth) style.minHeight = props.minHeight;

  return (
    <div
      role="row"
      aria-rowindex={ariaRowIndex}
      aria-level={vrow.depth + 1}
      aria-expanded={vrow.hasChildren ? vrow.expanded : undefined}
      aria-selected={dataNode ? selected : undefined}
      aria-busy={props.edit?.saving || props.loadingChildren || undefined}
      data-rtg-row={vrow.key}
      data-depth={vrow.depth}
      ref={measureRef}
      {...extraProps}
      className={joinClasses(
        'rtg__row',
        isGroup && 'rtg__row--group',
        isSummary && 'rtg__row--summary',
        fullWidth && 'rtg__row--full-width',
        isDetail && 'rtg__row--detail',
        props.vertical && dataNode && 'rtg__row--vertical',
        selected && 'rtg__row--selected',
        props.alt && 'rtg__row--alt',
        vrow.hasChildren && 'rtg__row--parent',
        props.edit && 'rtg__row--editing',
        props.isNew && 'rtg__row--new',
        props.deleted && 'rtg__row--deleted',
        extraClass,
        extraProps?.className
      )}
      style={style}
    >
      {cells}
    </div>
  );
}

export const GridRow = memo(GridRowInner) as typeof GridRowInner;
