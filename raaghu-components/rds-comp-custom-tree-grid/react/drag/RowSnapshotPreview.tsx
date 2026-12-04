/**
 * Row drag preview `preview: 'row'`: a snapshot of the dragged row — every cell at its live size
 * and look — lined up over the source row, then following the pointer.
 *
 * The drag overlay lives in <body> (see RowDragProvider), outside the grid, where the grid's CSS
 * variables and host-scoped styles do not reach: the snapshot carries each element's computed
 * style inline. Built once per drag (on mount), not on pointer moves.
 *
 * Look: `--rtg-drag-row-opacity` (default 0.92) and `--rtg-drag-row-shadow`, read from the grid.
 */
import { useLayoutEffect, useRef } from 'react';
import type { RowKey } from '../../core/types';

const DEFAULT_OPACITY = '0.92';
const DEFAULT_SHADOW = '0 4px 16px rgba(0, 0, 0, 0.18)';

/** Attributes that identify a real row / cell: the snapshot must never match DOM lookups. */
const IDENTITY_ATTRS = ['id', 'data-row-id', 'data-rtg-row', 'data-kpi-entity-id', 'data-uid'];

const escapeAttr = (value: string) =>
  typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value.replace(/["\\]/g, '\\$&');

function copyComputedStyles(src: Element, dst: HTMLElement | SVGElement): void {
  const cs = getComputedStyle(src);
  for (let i = 0; i < cs.length; i += 1) {
    const prop = cs[i];
    dst.style.setProperty(prop, cs.getPropertyValue(prop));
  }
}

/** Snapshot of a live grid row with its computed look inlined. */
export function buildRowSnapshot(liveRow: HTMLElement): HTMLElement {
  const snapshot = liveRow.cloneNode(true) as HTMLElement;
  const srcEls = [liveRow, ...liveRow.querySelectorAll<HTMLElement>('*')];
  const dstEls = [snapshot, ...snapshot.querySelectorAll<HTMLElement>('*')];
  srcEls.forEach((src, i) => {
    const dst = dstEls[i];
    if (!dst) return;
    copyComputedStyles(src, dst);
    // Sticky offsets only mean something inside the grid's scroll box.
    if (dst.style.position === 'sticky') {
      dst.style.position = 'relative';
      dst.style.left = 'auto';
      dst.style.top = 'auto';
    }
    dst.style.setProperty('pointer-events', 'none');
    IDENTITY_ATTRS.forEach((attr) => dst.removeAttribute(attr));
    if (dst instanceof HTMLInputElement || dst instanceof HTMLTextAreaElement) dst.tabIndex = -1;
  });
  // The live row may be absolutely placed / translated by the virtualizer.
  snapshot.style.setProperty('position', 'relative');
  snapshot.style.setProperty('top', '0');
  snapshot.style.setProperty('left', '0');
  snapshot.style.setProperty('transform', 'none');
  snapshot.style.setProperty('margin', '0');
  return snapshot;
}

export interface RowSnapshotPreviewProps {
  rowKey: RowKey;
  /** An element inside the grid (its scroller): rows and the grid's CSS variables are read from it. */
  getGridElement: () => HTMLElement | null;
}

/**
 * Rendered in the drag overlay, which starts at the drag handle: offset so the snapshot covers
 * the source row.
 */
// million-ignore
export function RowSnapshotPreview({ rowKey, getGridElement }: RowSnapshotPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = hostRef.current;
    const grid = getGridElement();
    if (!host || !grid) return;
    const liveRow = grid.querySelector<HTMLElement>(
      `[data-rtg-row="${escapeAttr(String(rowKey))}"]`
    );
    if (!liveRow) return;
    const handle = liveRow.querySelector<HTMLElement>('[data-rtg-drag-handle]');
    const rowRect = liveRow.getBoundingClientRect();
    const handleRect = (handle ?? liveRow).getBoundingClientRect();
    // A page zoom (transform on an ancestor) scales the live row; the snapshot is unscaled.
    const scale = liveRow.offsetWidth > 0 ? rowRect.width / liveRow.offsetWidth : 1;
    const vars = getComputedStyle(grid);
    host.style.opacity = vars.getPropertyValue('--rtg-drag-row-opacity').trim() || DEFAULT_OPACITY;
    host.style.boxShadow = vars.getPropertyValue('--rtg-drag-row-shadow').trim() || DEFAULT_SHADOW;
    host.replaceChildren(buildRowSnapshot(liveRow));
    host.style.width = `${liveRow.offsetWidth}px`;
    host.style.height = `${liveRow.offsetHeight}px`;
    host.style.transformOrigin = '0 0';
    host.style.transform = `translate(${rowRect.left - handleRect.left}px, ${
      rowRect.top - handleRect.top
    }px) scale(${scale})`;
  }, [rowKey, getGridElement]);

  return <div ref={hostRef} className="rtg__drag-row-snapshot" aria-hidden="true" />;
}
