/**
 * Row drag & drop feature. Carries its dnd-kit components, so grids without
 * `rowDragFeature()` do not bundle dnd-kit.
 */
import type { ComponentType, ReactNode } from 'react';
import { RowDragProvider, type RowDragProviderProps } from '../react/drag/RowDragProvider';
import { RowDragHandle, type RowDragHandleProps } from '../react/drag/RowDragHandle';
import type { GridRowData } from '../core/types';

export interface RowDragOptions {
  /** Allow dropping *into* a row (reparent). Off = reorder among siblings only. */
  allowReparent?: boolean;
  /** Render a pinned drag-handle column (default true). Off = place `RowDragHandle` yourself. */
  handleColumn?: boolean;
  /** Width (px) of the drag-handle column (default 32). */
  handleColumnWidth?: number;
  /** Dragging a selected row drags every selected row (default true). */
  multiRow?: boolean;
  /** Hover "inside" a collapsed parent this long to expand it (ms, 0 = off; default 700). */
  expandOnHoverMs?: number;
  /**
   * Grids with the same group accept rows from each other (Syncfusion rowDropSettings.targetID).
   * The target gets onRowDrop with external: true; the source gets onRowDragOut.
   */
  dropGroup?: string;
  /**
   * Accept drops in the empty area under the last row, as "after the last row" (default false).
   * Combine with the `dropPosition` prop to send them elsewhere (e.g. after the last root row).
   */
  dropBelowLastRow?: boolean;
  /**
   * Drag preview (when no `renderDragPreview` is given): 'label' = the row label chip (default);
   * 'row' = a snapshot of the whole row over its place, following the pointer
   * (look: `--rtg-drag-row-opacity`, `--rtg-drag-row-shadow` on the grid).
   */
  preview?: 'label' | 'row';
  /** Handle content in the drag column (default: six-dot grip). */
  handleIcon?: ReactNode;
  /**
   * Rows that can be dragged (default: all). Other rows show no handle and never start a drag
   * (e.g. a row open for editing).
   */
  canDragRow?(row: GridRowData): boolean;
  /**
   * Hovering the dragged rows themselves is neutral instead of an invalid drop: no indicator,
   * no invalid preview, and no pending target, so releasing there drops nothing (default false).
   */
  keepHoverOverSource?: boolean;
  /**
   * Edge auto-scroll while dragging. Default: dnd-kit's built-in auto-scroll.
   * `{ edgePx, maxSpeedPx }`: the nearest vertically scrollable container (the grid's scroller
   * or a scroll parent) scrolls once per animation frame while the pointer is within `edgePx` of
   * its visible top / bottom edge, by `ceil(maxSpeedPx * depth / edgePx)` px — faster the deeper
   * into the edge zone, constant over time (Syncfusion-style).
   */
  autoScroll?: RowDragAutoScrollOptions;
}

export interface RowDragAutoScrollOptions {
  /** Edge zone height in px (default 72). */
  edgePx?: number;
  /** Scroll step per animation frame at the very edge, in px (default 18). */
  maxSpeedPx?: number;
}

export interface RowDragFeature {
  name: 'rowDrag';
  allowReparent: boolean;
  handleColumn: boolean;
  handleColumnWidth: number;
  multiRow: boolean;
  expandOnHoverMs: number;
  dropGroup?: string;
  dropBelowLastRow: boolean;
  preview: 'label' | 'row';
  handleIcon?: ReactNode;
  canDragRow?(row: GridRowData): boolean;
  keepHoverOverSource: boolean;
  autoScroll?: Required<RowDragAutoScrollOptions>;
  Provider: ComponentType<RowDragProviderProps<GridRowData>>;
  Handle: ComponentType<RowDragHandleProps>;
}

export function rowDragFeature(options: RowDragOptions = {}): RowDragFeature {
  return {
    name: 'rowDrag',
    allowReparent: options.allowReparent ?? true,
    handleColumn: options.handleColumn ?? true,
    handleColumnWidth: options.handleColumnWidth ?? 32,
    multiRow: options.multiRow ?? true,
    expandOnHoverMs: options.expandOnHoverMs ?? 700,
    dropGroup: options.dropGroup,
    dropBelowLastRow: options.dropBelowLastRow ?? false,
    preview: options.preview ?? 'label',
    handleIcon: options.handleIcon,
    canDragRow: options.canDragRow,
    keepHoverOverSource: options.keepHoverOverSource ?? false,
    autoScroll: options.autoScroll
      ? {
          edgePx: options.autoScroll.edgePx ?? 72,
          maxSpeedPx: options.autoScroll.maxSpeedPx ?? 18,
        }
      : undefined,
    Provider: RowDragProvider as ComponentType<RowDragProviderProps<GridRowData>>,
    Handle: RowDragHandle,
  };
}
