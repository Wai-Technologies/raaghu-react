import {
  memo,
  useState,
  type CSSProperties,
  type DragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { columnOffsetVar, type ColumnLayout } from '../core/column-layout';
import type { HeaderSegment } from '../core/stacked-columns';
import type { GridRowData, ResolvedColumn, SortDescriptor } from '../core/types';
import type { VisibleRange } from '../core/virtualizer';
import {
  cellPinClass,
  cellPositionStyle,
  centerWindow,
  columnsWidthStyle,
  joinClasses,
  TOTAL_WIDTH_VAR,
  useGridRtl,
} from './cell-layout';
import { FilterIcon, MenuDotsIcon } from './icons';
import { GridTip } from './GridTip';
import { useGridText } from './locale';
import { COLUMN_DRAG_MIME } from './menus/dnd';

export interface GridHeaderProps<T extends GridRowData> {
  layout: ColumnLayout<T>;
  colRange: VisibleRange;
  sort: readonly SortDescriptor[];
  sortEnabled: boolean;
  resizeEnabled: boolean;
  onResizePointerDown: (field: string, event: ReactPointerEvent<HTMLElement>) => void;
  /** Double-click a resize handle → autofit (Syncfusion `autoFitColumns`). */
  onAutoFit?: (field: string) => void;
  /** Column menu button handler (columnMenuFeature). */
  onOpenMenu?: (field: string, anchor: HTMLElement) => void;
  filteredFields: ReadonlySet<string>;
  /** Headers can be dragged (reorder and/or group panel). */
  draggable: boolean;
  /** Reorder on drop (columnReorderFeature); null = drag only feeds the group panel. */
  onReorder: ((field: string, beforeField: string | null) => void) | null;
  /** Stacked header rows (outermost first). */
  groupRows?: readonly HeaderSegment[][];
  /** Native `title` on header cells (off when the grid shows its own tooltip). */
  nativeTitle?: boolean;
}

// million-ignore
function SortIcon({ direction }: { direction: 'asc' | 'desc' }) {
  return (
    <svg className="rtg__sort-icon" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <path d={direction === 'asc' ? 'M8 3 13 10H3z' : 'M8 13 3 6h10z'} fill="currentColor" />
    </svg>
  );
}

// million-ignore
function GroupHeaderRow({
  segments,
  level,
  byField,
}: {
  segments: readonly HeaderSegment[];
  level: number;
  /** Leaf field → layout column (for its CSS width / offset variables). */
  byField: ReadonlyMap<string, { index: number }>;
}) {
  const rtl = useGridRtl();
  return (
    <div role="row" aria-rowindex={level + 1} className="rtg__header-row rtg__header-row--group">
      {segments.map((seg) => {
        // Widths / offsets come from the column CSS variables so a live resize moves them too.
        const indexes = seg.fields
          .map((f) => byField.get(f)?.index)
          .filter((i): i is number => i !== undefined);
        const w = indexes.length ? columnsWidthStyle(indexes) : `${seg.width}px`;
        const style: CSSProperties = { width: w, minWidth: w, maxWidth: w };
        // Left pins stick at the first leaf's offset; right pins at the rightmost leaf's.
        const pinIndex = seg.pin === 'left' ? indexes[0] : indexes[indexes.length - 1];
        const offset = pinIndex === undefined ? seg.offset : columnOffsetVar(pinIndex);
        if (seg.pin === 'left') style[rtl ? 'right' : 'left'] = offset;
        else if (seg.pin === 'right') style[rtl ? 'left' : 'right'] = offset;
        const g = seg.group;
        return (
          <div
            key={seg.key}
            role="columnheader"
            aria-colspan={seg.fields.length}
            className={joinClasses(
              'rtg__header-cell',
              'rtg__header-cell--group',
              !g && 'rtg__header-cell--group-empty',
              seg.pin === 'left' && 'rtg__cell--pinned-left',
              seg.pin === 'right' && 'rtg__cell--pinned-right',
              g?.textAlign && `rtg__cell--${g.textAlign}`,
              g?.headerClassName
            )}
            style={style}
          >
            {g ? (
              <span className="rtg__header-content">
                {g.header
                  ? g.header({ column: g, sortDirection: null, sortIndex: null })
                  : (g.headerText ?? g.field)}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

// million-ignore
function GridHeaderInner<T extends GridRowData>(props: GridHeaderProps<T>) {
  const { layout, colRange, sort, sortEnabled, resizeEnabled, onResizePointerDown } = props;
  const t = useGridText();
  const rtl = useGridRtl();
  const {
    cols: centerCols,
    before,
    after,
    beforeStyle,
    afterStyle,
  } = centerWindow(layout, colRange);
  const [dropMark, setDropMark] = useState<{ field: string; side: 'before' | 'after' } | null>(
    null
  );
  const groupDepth = props.groupRows?.length ?? 0;

  const renderHeaderCell = (rc: ResolvedColumn<T>): ReactNode => {
    const { column } = rc;
    const sortIdx = sort.findIndex((s) => s.field === column.field);
    const direction = sortIdx >= 0 ? sort[sortIdx].direction : null;
    const sortable = sortEnabled && column.allowSorting !== false;
    const resizable = resizeEnabled && column.allowResizing !== false;
    const canDrag = props.draggable && column.allowReordering !== false;
    const content = column.header
      ? column.header({
          column,
          sortDirection: direction,
          sortIndex: sortIdx >= 0 ? sortIdx + 1 : null,
        })
      : (column.headerText ?? column.field);
    const label =
      column.headerLabel ??
      (typeof column.headerText === 'string' ? column.headerText : column.field);

    const dragHandlers = canDrag
      ? {
          draggable: true,
          onDragStart: (e: DragEvent<HTMLDivElement>) => {
            if ((e.target as HTMLElement).closest('[data-rtg-resize], input, button')) {
              e.preventDefault();
              return;
            }
            e.dataTransfer.setData(COLUMN_DRAG_MIME, column.field);
            e.dataTransfer.setData('text/plain', label);
            e.dataTransfer.effectAllowed = 'copyMove';
          },
          onDragOver: props.onReorder
            ? (e: DragEvent<HTMLDivElement>) => {
                if (!e.dataTransfer.types.includes(COLUMN_DRAG_MIME)) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                const rect = e.currentTarget.getBoundingClientRect();
                const firstHalf = e.clientX < rect.left + rect.width / 2;
                // "before" = start side, which is the right half in RTL.
                const side = firstHalf !== rtl ? 'before' : 'after';
                setDropMark((m) =>
                  m?.field === column.field && m.side === side ? m : { field: column.field, side }
                );
              }
            : undefined,
          onDragLeave: () => setDropMark((m) => (m?.field === column.field ? null : m)),
          onDrop: props.onReorder
            ? (e: DragEvent<HTMLDivElement>) => {
                const field = e.dataTransfer.getData(COLUMN_DRAG_MIME);
                const mark = dropMark;
                setDropMark(null);
                if (!field || field === column.field) return;
                e.preventDefault();
                const order = layout.columns.map((c) => c.column.field);
                const idx = order.indexOf(column.field);
                const beforeField =
                  mark?.side === 'after' ? (order[idx + 1] ?? null) : column.field;
                // Dropping right where it already sits is a no-op.
                if (beforeField === field) return;
                props.onReorder!(field, beforeField);
              }
            : undefined,
          onDragEnd: () => setDropMark(null),
        }
      : {};

    return (
      <div
        key={column.field}
        role="columnheader"
        aria-colindex={rc.index + 1}
        aria-sort={
          direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined
        }
        data-field={column.field}
        data-rtg-sortable={sortable ? '' : undefined}
        className={joinClasses(
          'rtg__header-cell',
          cellPinClass(rc, layout),
          sortable && 'rtg__header-cell--sortable',
          canDrag && 'rtg__header-cell--draggable',
          column.wrap && 'rtg__cell--wrap',
          dropMark?.field === column.field && `rtg__header-cell--drop-${dropMark.side}`,
          column.textAlign && `rtg__cell--${column.textAlign}`,
          column.headerClassName
        )}
        style={cellPositionStyle(rc, rtl)}
        title={props.nativeTitle === false ? undefined : label}
        {...dragHandlers}
      >
        <span className="rtg__header-content">{content}</span>
        {direction && <SortIcon direction={direction} />}
        {direction && sort.length > 1 && <span className="rtg__sort-index">{sortIdx + 1}</span>}
        {props.filteredFields.has(column.field) && (
          <GridTip title={t.filtered}>
            <span className="rtg__filter-indicator" role="img" aria-label={t.filtered}>
              <FilterIcon width={12} height={12} />
            </span>
          </GridTip>
        )}
        {props.onOpenMenu && (
          <GridTip title={t.columnMenu(label)}>
            <button
              type="button"
              className="rtg__header-menu"
              data-rtg-menu=""
              aria-label={t.columnMenu(label)}
              aria-haspopup="menu"
              tabIndex={-1}
              onClick={(e: ReactMouseEvent<HTMLButtonElement>) => {
                e.stopPropagation();
                props.onOpenMenu!(column.field, e.currentTarget);
              }}
            >
              <MenuDotsIcon />
            </button>
          </GridTip>
        )}
        {resizable && (
          <span
            className="rtg__resize-handle"
            data-rtg-resize=""
            role="separator"
            aria-orientation="vertical"
            aria-label={t.resizeColumn(label)}
            onPointerDown={(e) => onResizePointerDown(column.field, e)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              props.onAutoFit?.(column.field);
            }}
          />
        )}
      </div>
    );
  };

  return (
    <>
      {props.groupRows?.map((segs, level) => (
        <GroupHeaderRow key={level} segments={segs} level={level} byField={layout.byField} />
      ))}
      <div
        role="row"
        aria-rowindex={groupDepth + 1}
        className="rtg__header-row"
        style={{ width: TOTAL_WIDTH_VAR }}
      >
        {layout.left.map(renderHeaderCell)}
        {before > 0 && <div className="rtg__spacer" style={beforeStyle} />}
        {centerCols.map(renderHeaderCell)}
        {after > 0 && <div className="rtg__spacer" style={afterStyle} />}
        {layout.right.map(renderHeaderCell)}
      </div>
    </>
  );
}

export const GridHeader = memo(GridHeaderInner) as typeof GridHeaderInner;
