/**
 * Grid-owned tooltip (`tooltip` prop): one tooltip, portaled to <body>, that follows the pointer
 * over header and body cells. The host decides the content per cell (`tooltip.content`), so it can
 * show cut-off text, fixed labels, or row-specific hints — without native `title` attributes.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { GridColumn, GridRowData, RowKey } from '../core/types';
import type { GridTooltipContext, GridTooltipOptions } from './types';

const DEFAULT_OFFSET = 12;

type Shown = { content: ReactNode; text: string | null; x: number; y: number } | null;

/** Text wider than its box: the content wrapper (or the cell) clips it. */
export function isGridCellTruncated(cell: HTMLElement): boolean {
  const content =
    cell.querySelector<HTMLElement>(':scope > .rtg__header-content, :scope > .rtg__cell-content') ??
    cell;
  return content.scrollWidth > content.clientWidth + 1;
}

export interface GridTooltipLayerProps<T extends GridRowData> {
  hostRef: RefObject<HTMLElement | null>;
  options: GridTooltipOptions<T>;
  getRow: (key: RowKey) => T | undefined;
  getColumn: (field: string) => GridColumn<T> | undefined;
}

// million-ignore
export function GridTooltipLayer<T extends GridRowData>({
  hostRef,
  options,
  getRow,
  getColumn,
}: GridTooltipLayerProps<T>) {
  const [shown, setShown] = useState<Shown>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  // Latest callbacks without re-binding the listeners on every render.
  const live = useRef({ options, getRow, getColumn });
  live.current = { options, getRow, getColumn };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const hide = () => setShown(null);
    const onMove = (e: PointerEvent) => {
      const { options: opts, getRow: rowOf, getColumn: columnOf } = live.current;
      const target = e.target instanceof Element ? e.target : null;
      const ctx = target ? resolveContext(host, target, rowOf, columnOf) : null;
      const content = ctx ? opts.content(ctx) : null;
      if (content == null || content === false || content === '') return hide();
      const offset = opts.offset ?? DEFAULT_OFFSET;
      const x = e.clientX + offset;
      const y = e.clientY + offset;
      const text = typeof content === 'string' ? content : null;
      setShown((prev) => {
        // Same text: move the element only (no re-render per pointer move).
        if (prev && text !== null && prev.text === text && tipRef.current) {
          tipRef.current.style.left = `${x}px`;
          tipRef.current.style.top = `${y}px`;
          return prev;
        }
        return { content, text, x, y };
      });
    };
    host.addEventListener('pointermove', onMove, true);
    host.addEventListener('pointerleave', hide);
    return () => {
      host.removeEventListener('pointermove', onMove, true);
      host.removeEventListener('pointerleave', hide);
      setShown(null);
    };
  }, [hostRef]);

  if (!shown || typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={tipRef}
      className={
        options.className
          ? `rtg__tooltip ${options.className}`
          : 'rtg__tooltip rtg__tooltip--default'
      }
      role="tooltip"
      style={{ left: shown.x, top: shown.y }}
    >
      {shown.content}
    </div>,
    document.body
  );
}

function resolveContext<T extends GridRowData>(
  host: HTMLElement,
  target: Element,
  getRow: (key: RowKey) => T | undefined,
  getColumn: (field: string) => GridColumn<T> | undefined
): GridTooltipContext<T> | null {
  const header = target.closest<HTMLElement>('.rtg__header-cell[data-field]');
  if (header && host.contains(header)) {
    const field = header.getAttribute('data-field') ?? '';
    const column = getColumn(field);
    if (!column) return null;
    return {
      kind: 'header',
      column,
      field,
      text: (header.textContent ?? '').trim(),
      truncated: isGridCellTruncated(header),
      target,
      cell: header,
    };
  }
  const cell = target.closest<HTMLElement>('[data-rtg-row] > [role="gridcell"]');
  if (!cell || !host.contains(cell)) return null;
  const rowEl = cell.parentElement as HTMLElement;
  const rowKey = rowEl.getAttribute('data-rtg-row') ?? '';
  const field = cell.getAttribute('data-field') ?? '';
  const column = field ? getColumn(field) : undefined;
  return {
    kind: 'cell',
    column,
    field,
    row: rowKey ? getRow(rowKey) : undefined,
    rowKey,
    rowElement: rowEl,
    text: (cell.textContent ?? '').trim(),
    truncated: isGridCellTruncated(cell),
    target,
    cell,
  };
}
