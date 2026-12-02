/**
 * Drag handle for one row. The grid renders it in its drag column (`rowDragFeature()`); put it
 * in your own cell template instead with `rowDragFeature({ handleColumn: false })`.
 */
import { useDraggable } from '@dnd-kit/core';
import type { MouseEvent, ReactNode } from 'react';
import type { RowKey } from '../../core/types';
import { useGridText } from '../locale';

export interface RowDragHandleProps {
  rowKey: RowKey;
  /** Not draggable (e.g. an expanded KPI); pair it with `title` to say why. */
  disabled?: boolean;
  /** Custom handle content (default: six-dot grip). */
  children?: ReactNode;
  className?: string;
  'aria-label'?: string;
  /** Tooltip (e.g. "Collapse the KPI first"). */
  title?: string;
  /** Right-click on the handle (e.g. open the row menu). */
  onContextMenu?: (event: MouseEvent<HTMLSpanElement>) => void;
}

// million-ignore
const GRIP = (
  <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true" focusable="false">
    {[3, 8, 13].map((y) => (
      <g key={y} fill="currentColor">
        <circle cx="2.5" cy={y} r="1.4" />
        <circle cx="7.5" cy={y} r="1.4" />
      </g>
    ))}
  </svg>
);

// million-ignore
export function RowDragHandle({
  rowKey,
  disabled,
  children,
  className,
  'aria-label': ariaLabelProp,
  title,
  onContextMenu,
}: RowDragHandleProps) {
  const t = useGridText();
  const ariaLabel = ariaLabelProp ?? t.dragRow;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: rowKey,
    disabled,
  });
  return (
    <span
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      // Keyboard focus stays on the grid; the handle is a pointer affordance.
      tabIndex={-1}
      role="button"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      title={title}
      onContextMenu={onContextMenu}
      aria-roledescription="drag handle"
      data-rtg-drag-handle=""
      className={['rtg__drag-handle', isDragging && 'rtg__drag-handle--dragging', className]
        .filter(Boolean)
        .join(' ')}
      // Do not start selection / editing from the handle.
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {children ?? GRIP}
    </span>
  );
}

export default RowDragHandle;
