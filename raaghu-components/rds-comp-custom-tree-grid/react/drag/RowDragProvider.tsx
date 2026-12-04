/**
 * Row drag & drop on dnd-kit (Syncfusion `allowRowDragAndDrop`, `rowDropSettings.targetID`).
 *
 * Works with virtualization: the drop target is hit-tested from the pointer position against
 * the rendered rows (no droppable per row) and re-evaluated while dnd-kit auto-scrolls. Grids
 * sharing a `dropGroup` accept rows from each other: the source grid hit-tests the grid under
 * the pointer; the target grid's `onRowDrop` receives `external: true` and the source grid's
 * `onRowDragOut` fires so the row can be removed there.
 */
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import {
  normalizeSourceKeys,
  resolveDrop,
  resolveExternalDrop,
  type DropPlacement,
  type DropPosition,
} from '../../core/tree-move';
import type { RowIndex } from '../../core/flatten';
import { RowSnapshotPreview } from './RowSnapshotPreview';
import { findVerticalScrollContainer } from './scroll-container';
import type { ChildOrder } from '../../core/sort';
import type { GridRowData, RowKey, RowModel, RowNode, VisibleRow } from '../../core/types';

/** How a row drag ended (`onRowDragEnd`). */
export interface RowDragEndArgs {
  /**
   * 'drop': dropped on a valid target (`onRowDrop` follows); 'invalid': released over a refused
   * target; 'cancel': cancelled (Escape); 'none': no target was evaluated (e.g. released where it
   * started, or the drag was refused at start).
   */
  reason: 'drop' | 'invalid' | 'cancel' | 'none';
}

/** Second argument of `renderDragPreview`. */
export interface DragPreviewContext {
  /** The pointer is over no valid drop target (outside the grid or a refused target). */
  invalid: boolean;
}

export interface RowDropArgs<T extends GridRowData> extends DropPlacement {
  sourceRows: T[];
  targetRow: T;
  /** What moved the rows. */
  source: 'drag' | 'indent' | 'outdent';
  /** Rows came from another grid (`dropGroup`); insert them with `insertRows`. */
  external?: boolean;
  sourceGridId?: string;
  targetGridId?: string;
}

export interface RowDragState<T extends GridRowData> {
  model: RowModel<T>;
  order: ChildOrder;
  rows: readonly VisibleRow<T>[];
  selectedKeys: ReadonlySet<RowKey>;
  /** Key → position in `rows` (O(1) hit lookup while dragging). */
  rowIndex?: RowIndex;
}

/**
 * Input for `dropPosition`: where the pointer is over which row. Return the position to use, a
 * different target row + position (e.g. "the seam below this band belongs to the row above"), or
 * null to refuse the drop here. The grid then resolves the placement and asks `canDrop` as usual.
 */
export interface DropPositionArgs<T extends GridRowData> {
  targetRow: T;
  targetKey: RowKey;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  /** Pointer position inside the hovered row: 0 = top edge, 1 = bottom edge. */
  relativeY: number;
  clientX: number;
  clientY: number;
  rowRect: DOMRect;
  /** Dragged rows (children of dragged parents removed). */
  sourceKeys: RowKey[];
  sourceRows: T[];
  /** What the grid would use: before / inside / after by the 25% / 50% / 25% bands. */
  defaultPosition: DropPosition;
  /** Pointer is below the last row (`rowDragFeature({ dropBelowLastRow: true })`). */
  belowLastRow: boolean;
  /** Pointer is over another grid of the same `dropGroup`. */
  external: boolean;
}

export type DropPositionResult =
  DropPosition | { targetKey: RowKey; position: DropPosition } | null;

export interface RowDragProviderProps<T extends GridRowData> {
  children: ReactNode;
  gridId: string;
  dropGroup?: string;
  bodyRef: RefObject<HTMLDivElement | null>;
  scrollerRef: RefObject<HTMLDivElement | null>;
  getState: () => RowDragState<T>;
  allowReparent: boolean;
  multiRow: boolean;
  /** Hovering "inside" a collapsed parent this long expands it (0 = off). */
  expandOnHoverMs: number;
  expandRow: (key: RowKey) => void;
  /** Accept drops in the empty area under the last row (as "after the last row"). */
  dropBelowLastRow?: boolean;
  /** Host-defined drop placement (see `DropPositionArgs`). */
  dropPosition?: (args: DropPositionArgs<T>) => DropPositionResult;
  canDrop?: (args: RowDropArgs<T>) => boolean;
  onRowDragStart?: (args: { sourceKeys: RowKey[]; sourceRows: T[] }) => boolean | void;
  onRowDrop?: (args: RowDropArgs<T>) => void;
  /** Rows were dropped into another grid of the same `dropGroup`. */
  onRowDragOut?: (args: RowDropArgs<T>) => void;
  onRowDragEnd?: (args: RowDragEndArgs) => void;
  /** Hovering the dragged rows keeps the last drop target (see RowDragOptions). */
  keepHoverOverSource?: boolean;
  /** Custom preview; return `undefined` for the built-in one (see RdsTreeGridProps). */
  renderDragPreview?: (rows: T[], ctx: DragPreviewContext) => ReactNode;
  /** Built-in preview when `renderDragPreview` is not given (see RowDragOptions.preview). */
  preview?: 'label' | 'row';
  /** Frame-stepped edge auto-scroll (see RowDragOptions.autoScroll); default dnd-kit's. */
  autoScroll?: { edgePx: number; maxSpeedPx: number };
  /** The drag's drop verdict changed (`true` = over no valid target). See RdsTreeGridProps. */
  onDragValidityChange?: (invalid: boolean) => void;
  getRowLabel: (row: T) => string;
}

interface Hover {
  targetKey: RowKey;
  position: DropPosition;
  valid: boolean;
  top: number;
  height: number;
}

/** A grid that can receive rows from other grids in its drop group. */
interface DropTarget {
  gridId: string;
  group: string;
  bodyRef: RefObject<HTMLDivElement | null>;
  getState: () => RowDragState<GridRowData>;
  allowReparent: () => boolean;
  canDrop: (args: RowDropArgs<GridRowData>) => boolean;
  setHover: (h: Hover | null) => void;
  drop: (args: RowDropArgs<GridRowData>) => void;
}

const registry = new Map<string, DropTarget>();

function rowAt(body: HTMLElement, y: number): { el: HTMLElement; rect: DOMRect } | null {
  // A sticky header covers the rows scrolled under it: the pointer there is over the header,
  // not over a drop target.
  const header = body.parentElement?.querySelector<HTMLElement>(':scope > .rtg__header');
  if (header && y < header.getBoundingClientRect().bottom) return null;
  // Rows sit directly in the body, or in its rows window when the scroll is scaled (1M+ rows).
  for (const el of body.querySelectorAll<HTMLElement>(
    ':scope > [data-rtg-row], :scope > .rtg__rows-window > [data-rtg-row]'
  )) {
    const rect = el.getBoundingClientRect();
    if (y >= rect.top && y < rect.bottom) return { el, rect };
  }
  return null;
}

const ROW_SELECTOR = ':scope > [data-rtg-row], :scope > .rtg__rows-window > [data-rtg-row]';

/** Rendered row with the largest bottom edge (the last one on screen). */
function lastRowEl(body: HTMLElement): HTMLElement | null {
  let best: HTMLElement | null = null;
  let bottom = -Infinity;
  for (const el of body.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
    const b = el.getBoundingClientRect().bottom;
    if (b > bottom) {
      bottom = b;
      best = el;
    }
  }
  return best;
}

function rowElement(body: HTMLElement, key: RowKey): HTMLElement | null {
  for (const el of body.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
    if (el.dataset.rtgRow === key) return el;
  }
  return null;
}

function positionFor(rel: number, allowReparent: boolean): DropPosition {
  if (!allowReparent) return rel < 0.5 ? 'before' : 'after';
  return rel < 0.25 ? 'before' : rel > 0.75 ? 'after' : 'inside';
}

const sameHover = (a: Hover | null, b: Hover | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.targetKey === b.targetKey &&
    a.position === b.position &&
    a.valid === b.valid &&
    a.top === b.top &&
    a.height === b.height);

// million-ignore
export function RowDragProvider<T extends GridRowData>(props: RowDragProviderProps<T>) {
  const { bodyRef, scrollerRef } = props;
  const propsRef = useRef(props);
  propsRef.current = props;

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [sources, setSources] = useState<RowKey[] | null>(null);
  const [hover, setHoverState] = useState<Hover | null>(null);
  const setHover = useCallback(
    (h: Hover | null) => setHoverState((prev) => (sameHover(prev, h) ? prev : h)),
    []
  );
  const sourcesRef = useRef<RowKey[] | null>(null);
  sourcesRef.current = sources;
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const cancelled = useRef(false);
  /** The last evaluated drop target was refused (by `canDrop` / `dropPosition` / placement). */
  const hoverInvalid = useRef(false);
  /**
   * Drop verdict for the preview / host: the pointer is over no valid drop target (outside the
   * grid included). False until the first evaluation, and kept while hovering the source
   * (keepHoverOverSource).
   */
  const [previewInvalid, setPreviewInvalid] = useState(false);
  /** Real pointer position during a drag (screen px), from document pointer moves. */
  const livePointer = useRef<{ x: number; y: number } | null>(null);
  const livePointerListener = useRef<((e: PointerEvent) => void) | null>(null);
  const trackLivePointer = (on: boolean) => {
    if (typeof document === 'undefined') return;
    if (livePointerListener.current) {
      document.removeEventListener('pointermove', livePointerListener.current, true);
      livePointerListener.current = null;
    }
    livePointer.current = null;
    if (!on) return;
    const listener = (e: PointerEvent) => {
      livePointer.current = { x: e.clientX, y: e.clientY };
    };
    livePointerListener.current = listener;
    // Capture phase: runs before dnd-kit's own listener dispatches onDragMove.
    document.addEventListener('pointermove', listener, { capture: true, passive: true });
  };
  useEffect(() => () => trackLivePointer(false), []);
  const expandTimer = useRef<{ key: RowKey; timer: number } | null>(null);
  /** Pending drop: args + which grid receives it. */
  const pendingRef = useRef<{ args: RowDropArgs<T>; target: DropTarget | null } | null>(null);
  const foreignHover = useRef<DropTarget | null>(null);

  // Register as a drop target for other grids in the same group.
  useEffect(() => {
    const group = props.dropGroup;
    if (!group) return;
    const entry: DropTarget = {
      gridId: props.gridId,
      group,
      bodyRef,
      getState: () => propsRef.current.getState() as RowDragState<GridRowData>,
      allowReparent: () => propsRef.current.allowReparent,
      canDrop: (args) => propsRef.current.canDrop?.(args as RowDropArgs<T>) ?? true,
      setHover,
      drop: (args) => propsRef.current.onRowDrop?.(args as RowDropArgs<T>),
    };
    registry.set(props.gridId, entry);
    return () => {
      if (registry.get(props.gridId) === entry) registry.delete(props.gridId);
    };
  }, [props.dropGroup, props.gridId, bodyRef, setHover]);

  const clearExpandTimer = () => {
    if (expandTimer.current) window.clearTimeout(expandTimer.current.timer);
    expandTimer.current = null;
  };

  const clearForeign = () => {
    foreignHover.current?.setHover(null);
    foreignHover.current = null;
  };

  const evaluate = useCallback(() => {
    const p = pointer.current;
    const src = sourcesRef.current;
    const body = bodyRef.current;
    if (!p || !src || !body) return;
    const P = propsRef.current;

    // Which grid is under the pointer: this one, or another grid in the drop group.
    let target: DropTarget | null = null;
    let targetBody: HTMLElement = body;
    const own = body.getBoundingClientRect();
    const overOwn = p.x >= own.left && p.x <= own.right && p.y >= own.top && p.y <= own.bottom;
    if (!overOwn && P.dropGroup) {
      for (const entry of registry.values()) {
        if (entry.gridId === P.gridId || entry.group !== P.dropGroup) continue;
        const b = entry.bodyRef.current;
        if (!b) continue;
        const r = b.getBoundingClientRect();
        if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) {
          target = entry;
          targetBody = b;
          break;
        }
      }
    }
    if (foreignHover.current && foreignHover.current !== target) clearForeign();

    const state = P.getState();
    const targetState = target ? target.getState() : (state as RowDragState<GridRowData>);
    const lookup = (s: RowDragState<GridRowData>, k: RowKey | undefined) => {
      if (k === undefined) return undefined;
      // O(1) through the grid's row index (a linear find over 1M rows per pointer move is not).
      const i = s.rowIndex?.get(k);
      return i !== undefined ? s.rows[i] : s.rows.find((r) => r.key === k);
    };
    let hit = rowAt(targetBody, p.y);
    let belowLastRow = false;
    // Drop zone under the last row (rowDragFeature({ dropBelowLastRow })): the pointer is in this
    // grid's viewport but below its last row → target the last data row, "after".
    if (!hit && !target && P.dropBelowLastRow) {
      const sc = scrollerRef.current?.getBoundingClientRect();
      const last = lastRowEl(body);
      if (sc && last && p.x >= sc.left && p.x <= sc.right && p.y < sc.bottom) {
        const rect = last.getBoundingClientRect();
        const lastKey = state.rows[state.rows.length - 1]?.key;
        if (p.y >= rect.bottom && last.dataset.rtgRow === lastKey) {
          hit = { el: last, rect };
          belowLastRow = true;
        }
      }
    }
    let vrow = hit ? lookup(targetState, hit.el.dataset.rtgRow) : undefined;
    const miss = () => {
      setHover(null);
      if (target) target.setHover(null);
      pendingRef.current = null;
      // A release here is refused like a refused target (`reason: 'invalid'`), matching the
      // invalid preview the user already sees.
      hoverInvalid.current = true;
      setPreviewInvalid(true);
      clearExpandTimer();
    };
    if (!hit || !vrow || vrow.node.kind !== 'data') return miss();
    // Over the dragged rows themselves (keepHoverOverSource): neutral — no indicator, no invalid
    // preview, and no pending drop, so releasing here never applies the previously hovered target.
    if (P.keepHoverOverSource && !target && src.includes(vrow.key)) {
      setHover(null);
      pendingRef.current = null;
      hoverInvalid.current = false;
      setPreviewInvalid(false);
      clearExpandTimer();
      return;
    }
    let key = vrow.key;
    const rel = (p.y - hit.rect.top) / Math.max(1, hit.rect.height);
    let position: DropPosition = belowLastRow
      ? 'after'
      : positionFor(rel, target ? target.allowReparent() : P.allowReparent);
    // Never drag a child twice: when a parent and its child are both picked, the parent carries it
    // (applies to drops into another grid too, where resolveExternalDrop keeps keys as given).
    const sources = normalizeSourceKeys(state.model, src);
    const sourceRows = sources
      .map((k) => state.model.nodes.get(k)?.data)
      .filter((r): r is T => r !== undefined);

    // Host-defined placement (e.g. the Bowler's seam bands): may move the target and position.
    if (P.dropPosition) {
      const decided = P.dropPosition({
        targetRow: vrow.node.data as T,
        targetKey: key,
        depth: vrow.depth,
        hasChildren: vrow.hasChildren,
        expanded: vrow.expanded,
        relativeY: rel,
        clientX: p.x,
        clientY: p.y,
        rowRect: hit.rect,
        sourceKeys: sources,
        sourceRows,
        defaultPosition: position,
        belowLastRow,
        external: Boolean(target),
      });
      if (decided === null) {
        hoverInvalid.current = true;
        return miss();
      }
      if (typeof decided === 'string') position = decided;
      else {
        const moved = lookup(targetState, decided.targetKey);
        if (!moved || moved.node.kind !== 'data') return miss();
        vrow = moved;
        key = moved.key;
        position = decided.position;
        // The indicator follows the row the host chose (when it is rendered).
        const el = rowElement(targetBody, key);
        if (el) hit = { el, rect: el.getBoundingClientRect() };
      }
    }

    // Placement indexes are in source (data) order — what moveRows / insertRows splice into.
    const placement = target
      ? resolveExternalDrop(targetState.model, sources, key, position)
      : resolveDrop(state.model, sources, key, position);

    let args: RowDropArgs<T> | null = null;
    if (placement) {
      args = {
        ...placement,
        sourceKeys: target ? sources : placement.sourceKeys,
        sourceRows,
        targetRow: (vrow.node as RowNode<GridRowData>).data as T,
        source: 'drag',
        external: target ? true : undefined,
        sourceGridId: target ? P.gridId : undefined,
        targetGridId: target ? target.gridId : undefined,
      };
      const ok = target
        ? target.canDrop(args as RowDropArgs<GridRowData>)
        : P.canDrop
          ? P.canDrop(args)
          : true;
      if (!ok) args = null;
    }
    hoverInvalid.current = args === null;
    pendingRef.current = args ? { args, target } : null;
    setPreviewInvalid(args === null);
    // Rects are screen px; the indicator is positioned in layout px. They differ when an ancestor
    // is CSS-transformed (e.g. a page-level `transform: scale()` zoom).
    const bodyRect = targetBody.getBoundingClientRect();
    const scale =
      targetBody.offsetHeight > 0 && bodyRect.height > 0
        ? bodyRect.height / targetBody.offsetHeight
        : 1;
    const next: Hover = {
      targetKey: key,
      position,
      valid: Boolean(args),
      top: (hit.rect.top - bodyRect.top) / scale,
      height: hit.rect.height / scale,
    };
    if (target) {
      setHover(null);
      target.setHover(next);
      foreignHover.current = target;
      return;
    }
    setHover(next);

    // Expand a collapsed parent after hovering "inside" it for a moment.
    if (position === 'inside' && vrow.hasChildren && !vrow.expanded && P.expandOnHoverMs > 0) {
      if (expandTimer.current?.key !== key) {
        clearExpandTimer();
        expandTimer.current = {
          key,
          timer: window.setTimeout(() => {
            expandTimer.current = null;
            propsRef.current.expandRow(key);
          }, P.expandOnHoverMs),
        };
      }
    } else if (expandTimer.current) {
      // Moved to another row, or to before/after on the same row: do not expand.
      clearExpandTimer();
    }
  }, [bodyRef, scrollerRef, setHover]);

  // Tell the host when the drop verdict changes (e.g. to style its own drag chrome).
  const onDragValidityChange = props.onDragValidityChange;
  const dragging = sources !== null;
  const dragInvalid = dragging && previewInvalid;
  useEffect(() => {
    if (dragging) onDragValidityChange?.(dragInvalid);
  }, [dragging, dragInvalid, onDragValidityChange]);

  // Frame-stepped edge auto-scroll (RowDragOptions.autoScroll): replaces dnd-kit's.
  const autoScrollEdge = props.autoScroll?.edgePx;
  const autoScrollSpeed = props.autoScroll?.maxSpeedPx;
  useEffect(() => {
    if (!sources || autoScrollEdge === undefined || autoScrollSpeed === undefined) return;
    const el = findVerticalScrollContainer(scrollerRef.current);
    if (!el) return;
    let raf = 0;
    const step = () => {
      raf = requestAnimationFrame(step);
      const p = pointer.current;
      if (!p) return;
      const r = el.getBoundingClientRect();
      // The visible part of the container (it may extend past the viewport).
      const top = Math.max(r.top, 0);
      const bottom = Math.min(r.bottom, window.innerHeight);
      const max = el.scrollHeight - el.clientHeight;
      let d = 0;
      if (p.y < top + autoScrollEdge && el.scrollTop > 0) {
        d = -Math.ceil(
          autoScrollSpeed * Math.min((top + autoScrollEdge - p.y) / autoScrollEdge, 1)
        );
      } else if (p.y > bottom - autoScrollEdge && el.scrollTop < max) {
        d = Math.ceil(
          autoScrollSpeed * Math.min((p.y - bottom + autoScrollEdge) / autoScrollEdge, 1)
        );
      }
      if (!d) return;
      el.scrollTop = Math.max(0, Math.min(max, el.scrollTop + d));
      // Rows moved under a still pointer.
      evaluate();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [sources, autoScrollEdge, autoScrollSpeed, scrollerRef, evaluate]);

  // Auto-scroll moves rows under a still pointer → re-evaluate on scroll.
  useEffect(() => {
    if (!sources) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const onScroll = () => requestAnimationFrame(evaluate);
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, [sources, scrollerRef, evaluate]);

  const onDragStart = (e: DragStartEvent) => {
    const key = String(e.active.id);
    const state = propsRef.current.getState();
    let keys = [key];
    if (propsRef.current.multiRow && state.selectedKeys.has(key) && state.selectedKeys.size > 1) {
      keys = state.rows
        .filter((r) => r.node.kind === 'data' && state.selectedKeys.has(r.key))
        .map((r) => r.key);
    }
    const sourceRows = keys
      .map((k) => state.model.nodes.get(k)?.data)
      .filter((r): r is T => r !== undefined);
    cancelled.current =
      propsRef.current.onRowDragStart?.({ sourceKeys: keys, sourceRows }) === false;
    if (cancelled.current) return;
    hoverInvalid.current = false;
    setPreviewInvalid(false);
    const ev = e.activatorEvent as PointerEvent;
    pointer.current = { x: ev.clientX, y: ev.clientY };
    trackLivePointer(true);
    setSources(keys);
  };

  const onDragMove = (e: DragMoveEvent) => {
    if (cancelled.current) return;
    // dnd-kit's `delta` includes the scroll of the active node's scroll ancestors, so activator +
    // delta drifts from the real pointer once anything scrolls mid-drag (wheel, auto-scroll):
    // the drop target would be hit-tested that many px away. Use the live pointer instead.
    const ev = e.activatorEvent as PointerEvent;
    pointer.current = livePointer.current ?? {
      x: ev.clientX + e.delta.x,
      y: ev.clientY + e.delta.y,
    };
    evaluate();
  };

  const finish = (reason: RowDragEndArgs['reason']) => {
    trackLivePointer(false);
    clearExpandTimer();
    clearForeign();
    setSources(null);
    setHover(null);
    setPreviewInvalid(false);
    pointer.current = null;
    pendingRef.current = null;
    propsRef.current.onRowDragEnd?.({ reason });
  };

  const onDragEnd = (_e: DragEndEvent) => {
    const pending = pendingRef.current;
    const wasCancelled = cancelled.current;
    cancelled.current = false;
    finish(wasCancelled ? 'none' : pending ? 'drop' : hoverInvalid.current ? 'invalid' : 'none');
    if (wasCancelled || !pending) return;
    if (pending.target) {
      pending.target.drop(pending.args as RowDropArgs<GridRowData>);
      propsRef.current.onRowDragOut?.(pending.args);
    } else {
      propsRef.current.onRowDrop?.(pending.args);
    }
  };

  const state = sources ? props.getState() : null;
  const dragRows =
    sources && state
      ? sources.map((k) => state.model.nodes.get(k)?.data).filter((r): r is T => r !== undefined)
      : [];

  const indicator =
    hover && bodyRef.current
      ? createPortal(
          <div
            className={[
              'rtg__drop-indicator',
              `rtg__drop-indicator--${hover.position}`,
              hover.valid ? '' : 'rtg__drop-indicator--invalid',
            ]
              .filter(Boolean)
              .join(' ')}
            style={
              hover.position === 'inside'
                ? { top: hover.top, height: hover.height }
                : { top: hover.position === 'before' ? hover.top : hover.top + hover.height }
            }
            aria-hidden="true"
          />,
          bodyRef.current
        )
      : null;

  const getScrollerElement = useCallback(() => scrollerRef.current, [scrollerRef]);
  const invalid = dragInvalid;
  const customPreview =
    dragging && dragRows.length > 0 ? props.renderDragPreview?.(dragRows, { invalid }) : undefined;
  const rowPreview = props.preview === 'row';
  const rowSnapshot = customPreview === undefined && rowPreview;

  // The overlay is `position: fixed` at screen coordinates. Rendered inside the grid, an ancestor
  // with `transform` (e.g. a page zoom via `scale()`), `filter` or `contain: paint` becomes its
  // containing block and the preview lands offset / scaled. Rendering it in <body> keeps it under
  // the pointer. It therefore does not inherit the grid's CSS variables or ancestor-scoped styles:
  // style `renderDragPreview` content with global class names.
  const overlay = (
    <DragOverlay dropAnimation={null}>
      {dragging && dragRows.length > 0 ? (
        <div
          className={`rtg__drag-preview${rowPreview ? ' rtg__drag-preview--row' : ''}${
            invalid ? ' rtg__drag-preview--invalid' : ''
          }`}
        >
          {customPreview !== undefined ? (
            customPreview
          ) : rowSnapshot ? (
            <RowSnapshotPreview rowKey={sources![0]} getGridElement={getScrollerElement} />
          ) : (
            <>
              <span className="rtg__drag-preview-label">{props.getRowLabel(dragRows[0])}</span>
              {dragRows.length > 1 && (
                <span className="rtg__drag-preview-count">+{dragRows.length - 1}</span>
              )}
            </>
          )}
        </div>
      ) : null}
    </DragOverlay>
  );

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        cancelled.current = false;
        finish('cancel');
      }}
      autoScroll={props.autoScroll ? false : { threshold: { x: 0, y: 0.15 }, acceleration: 12 }}
    >
      {props.children}
      {indicator}
      {typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay}
    </DndContext>
  );
}

export default RowDragProvider;
