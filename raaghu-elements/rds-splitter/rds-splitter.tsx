import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { type SxProps, type Theme } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import clsx from 'clsx';
import RdsBox from '../rds-box/rds-box';
import RdsIconButton from '../rds-icon-button/rds-icon-button';
import './rds-splitter.scss';

/** Props for an individual panel inside {@link RdsSplitter}. */
export interface RdsSplitterPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Initial percentage size of the panel (0–100) when uncontrolled. */
  defaultSize?: number;
  /** Controlled percentage size of the panel (0–100). */
  size?: number;
  /**
   * Minimum percentage size of the panel (0–100).
   * @default 0
   */
  min?: number;
  /**
   * Maximum percentage size of the panel (0–100).
   * @default 100
   */
  max?: number;
  /**
   * Whether the panel can be collapsed via a control button on the divider.
   * @default false
   */
  collapsible?: boolean;
  /**
   * Whether this panel can be resized.
   * @default true
   */
  resizable?: boolean;
  /** Content rendered inside the panel. */
  children?: ReactNode;
  /** MUI system styles applied to the panel element. */
  sx?: SxProps<Theme>;
  /** Ref forwarded to the panel element. */
  ref?: Ref<HTMLDivElement>;
}

/** A resizable panel child of {@link RdsSplitter}. */
export const RdsSplitterPanel = ({
  defaultSize: _defaultSize,
  size: _size,
  min: _min,
  max: _max,
  collapsible: _collapsible,
  resizable: _resizable,
  children,
  className,
  sx,
  ref,
  ...rest
}: RdsSplitterPanelProps) => {
  void _defaultSize;
  void _size;
  void _min;
  void _max;
  void _collapsible;
  void _resizable;
  return (
    <RdsBox {...rest} ref={ref} sx={sx} className={clsx('rds-splitter__panel', className)}>
      {children}
    </RdsBox>
  );
};
RdsSplitterPanel.displayName = 'RdsSplitterPanel';

export interface RdsSplitterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onResize'> {
  /**
   * Layout direction of the panels.
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
  /**
   * Disables all divider dragging and keyboard resizing.
   * @default false
   */
  disabled?: boolean;
  /** Called continuously while panels are being resized with the new percentage sizes. */
  onResize?: (sizes: number[]) => void;
  /** Called when a drag or keyboard resize interaction finishes with the final percentage sizes. */
  onResizeEnd?: (sizes: number[]) => void;
  /** Two or more `RdsSplitterPanel` elements. */
  children?: ReactNode;
  /** MUI system styles applied to the root element. */
  sx?: SxProps<Theme>;
  /** Ref forwarded to the root element. */
  ref?: Ref<HTMLDivElement>;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function computeInitialSizes(panels: ReactElement<RdsSplitterPanelProps>[]): number[] {
  const count = panels.length;
  if (count === 0) return [];
  const specified = panels.map((p) => p.props.size ?? p.props.defaultSize);
  const specifiedSum = specified.reduce<number>((acc, v) => acc + (v ?? 0), 0);
  const unspecifiedCount = specified.filter((v) => v === undefined).length;
  const fallback = unspecifiedCount > 0 ? Math.max(0, (100 - specifiedSum) / unspecifiedCount) : 0;
  return specified.map((v, i) => {
    const min = panels[i].props.min ?? 0;
    const max = panels[i].props.max ?? 100;
    return clamp(v ?? fallback, min, max);
  });
}

/**
 * Divides a container into resizable panels separated by draggable,
 * keyboard-accessible dividers.
 */
const RdsSplitter = ({
  orientation = 'horizontal',
  disabled = false,
  onResize,
  onResizeEnd,
  children,
  className,
  sx,
  ref,
  ...rest
}: RdsSplitterProps) => {
  const panels = Children.toArray(children).filter((child): child is ReactElement<RdsSplitterPanelProps> =>
    isValidElement(child),
  );

  const [sizes, setSizes] = useState<number[]>(() => computeInitialSizes(panels));
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const prevSizesBeforeCollapse = useRef<Record<number, number>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);

  const controlledSignature = panels.map((p) => p.props.size ?? '').join(',');
  useEffect(() => {
    if (panels.some((p) => p.props.size !== undefined)) {
      setSizes(computeInitialSizes(panels));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlledSignature, panels.length]);

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref && 'current' in ref) (ref as { current: HTMLDivElement | null }).current = node;
    },
    [ref],
  );

  const resizePair = useCallback(
    (index: number, deltaPercent: number, current: number[]): number[] => {
      const next = [...current];
      const leftProps = panels[index]?.props;
      const rightProps = panels[index + 1]?.props;
      if (!leftProps || !rightProps) return next;
      if (leftProps.resizable === false || rightProps.resizable === false) return next;

      const leftMin = leftProps.min ?? 0;
      const leftMax = leftProps.max ?? 100;
      const rightMin = rightProps.min ?? 0;
      const rightMax = rightProps.max ?? 100;

      const total = next[index] + next[index + 1];
      let newLeft = clamp(next[index] + deltaPercent, leftMin, leftMax);
      let newRight = total - newLeft;
      if (newRight < rightMin) {
        newRight = rightMin;
        newLeft = clamp(total - newRight, leftMin, leftMax);
      } else if (newRight > rightMax) {
        newRight = rightMax;
        newLeft = clamp(total - newRight, leftMin, leftMax);
      }

      next[index] = Number(newLeft.toFixed(2));
      next[index + 1] = Number((total - newLeft).toFixed(2));
      return next;
    },
    [panels],
  );

  const handlePointerDown = (index: number) => (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if ((event.target as HTMLElement).closest('button')) return;

    event.preventDefault();
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const containerSize = orientation === 'horizontal' ? rect.width : rect.height;
    if (containerSize <= 0) return;

    const startPos = orientation === 'horizontal' ? event.clientX : event.clientY;
    const startSizes = [...sizes];
    let latestSizes = startSizes;
    setDraggingIndex(index);

    const handleMove = (moveEvent: PointerEvent) => {
      const currentPos = orientation === 'horizontal' ? moveEvent.clientX : moveEvent.clientY;
      const deltaPercent = ((currentPos - startPos) / containerSize) * 100;
      latestSizes = resizePair(index, deltaPercent, startSizes);
      setSizes(latestSizes);
      onResize?.(latestSizes);
    };

    const handleUp = () => {
      setDraggingIndex(null);
      onResizeEnd?.(latestSizes);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleKeyDown = (index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const step = event.shiftKey ? 10 : 5;
    let delta = 0;

    if (orientation === 'horizontal') {
      if (event.key === 'ArrowLeft') delta = -step;
      else if (event.key === 'ArrowRight') delta = step;
    } else {
      if (event.key === 'ArrowUp') delta = -step;
      else if (event.key === 'ArrowDown') delta = step;
    }

    if (event.key === 'Home') delta = -100;
    else if (event.key === 'End') delta = 100;

    if (delta === 0) return;
    event.preventDefault();
    const updated = resizePair(index, delta, sizes);
    setSizes(updated);
    onResize?.(updated);
    onResizeEnd?.(updated);
  };

  const toggleCollapse = (panelIndex: number, siblingIndex: number) => {
    if (disabled) return;
    const next = [...sizes];
    const isCollapsed = next[panelIndex] <= 0.1;

    if (isCollapsed) {
      const restored = prevSizesBeforeCollapse.current[panelIndex] ?? 30;
      const available = next[siblingIndex];
      const target = Math.min(restored, available);
      next[panelIndex] = Number(target.toFixed(2));
      next[siblingIndex] = Number((available - target).toFixed(2));
    } else {
      prevSizesBeforeCollapse.current[panelIndex] = next[panelIndex];
      next[siblingIndex] = Number((next[siblingIndex] + next[panelIndex]).toFixed(2));
      next[panelIndex] = 0;
    }

    setSizes(next);
    onResize?.(next);
    onResizeEnd?.(next);
  };

  return (
    <RdsBox
      {...rest}
      ref={setMergedRef}
      sx={sx}
      className={clsx(
        'rds-splitter',
        `rds-splitter--${orientation}`,
        disabled && 'rds-splitter--disabled',
        draggingIndex !== null && 'rds-splitter--dragging',
        className,
      )}
    >
      {panels.map((panel, index) => {
        const currentSize = sizes[index] ?? 100 / panels.length;
        const nextPanel = panels[index + 1];
        const canCollapseLeft = Boolean(panel.props.collapsible);
        const canCollapseRight = Boolean(nextPanel?.props.collapsible);
        const isLeftCollapsed = currentSize <= 0.1;
        const isRightCollapsed = (sizes[index + 1] ?? 0) <= 0.1;

        return (
          <RdsBox
            key={panel.key ?? index}
            className="rds-splitter__slot"
            style={{ flexBasis: `${currentSize}%` }}
          >
            {panel}
            {index < panels.length - 1 && (
              <RdsBox className="rds-splitter__bar-wrap">
                <RdsBox
                  role="separator"
                  tabIndex={disabled ? -1 : 0}
                  aria-orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
                  aria-valuenow={Math.round(currentSize)}
                  aria-valuemin={panel.props.min ?? 0}
                  aria-valuemax={panel.props.max ?? 100}
                  aria-label={`Resize panel ${index + 1}`}
                  aria-disabled={disabled || undefined}
                  className={clsx(
                    'rds-splitter__bar',
                    draggingIndex === index && 'rds-splitter__bar--active',
                  )}
                  onPointerDown={handlePointerDown(index)}
                  onKeyDown={handleKeyDown(index)}
                />
                {(canCollapseLeft || canCollapseRight) && (
                  <RdsBox className="rds-splitter__controls">
                    {canCollapseLeft && (
                      <RdsIconButton
                        size="small"
                        variant="outlined"
                        className="rds-splitter__collapse-btn"
                        aria-label={isLeftCollapsed ? `Expand panel ${index + 1}` : `Collapse panel ${index + 1}`}
                        onClick={() => toggleCollapse(index, index + 1)}
                      >
                        {orientation === 'horizontal' ? (
                          isLeftCollapsed ? <ChevronRightIcon fontSize="inherit" /> : <ChevronLeftIcon fontSize="inherit" />
                        ) : (
                          isLeftCollapsed ? <KeyboardArrowDownIcon fontSize="inherit" /> : <KeyboardArrowUpIcon fontSize="inherit" />
                        )}
                      </RdsIconButton>
                    )}
                    {canCollapseRight && (
                      <RdsIconButton
                        size="small"
                        variant="outlined"
                        className="rds-splitter__collapse-btn"
                        aria-label={isRightCollapsed ? `Expand panel ${index + 2}` : `Collapse panel ${index + 2}`}
                        onClick={() => toggleCollapse(index + 1, index)}
                      >
                        {orientation === 'horizontal' ? (
                          isRightCollapsed ? <ChevronLeftIcon fontSize="inherit" /> : <ChevronRightIcon fontSize="inherit" />
                        ) : (
                          isRightCollapsed ? <KeyboardArrowUpIcon fontSize="inherit" /> : <KeyboardArrowDownIcon fontSize="inherit" />
                        )}
                      </RdsIconButton>
                    )}
                  </RdsBox>
                )}
              </RdsBox>
            )}
          </RdsBox>
        );
      })}
    </RdsBox>
  );
};

RdsSplitter.displayName = 'RdsSplitter';
export default RdsSplitter;
