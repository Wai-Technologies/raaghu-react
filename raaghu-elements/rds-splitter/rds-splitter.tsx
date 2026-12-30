import {
  Children,
  Fragment,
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
import { useMediaQuery, type SxProps, type Theme } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import clsx from 'clsx';
import RdsBox from '../rds-box/rds-box';
import RdsIconButton from '../rds-icon-button/rds-icon-button';
import { extendedBreakpointTokens } from '../../raaghu-react-themes/tokens/design-tokens';
import './rds-splitter.scss';

export interface RdsSplitterPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Initial size in percent. */
  defaultSize?: number;
  /** Controlled size in percent. When any panel sets `size`, the layout only changes when the parent updates it. */
  size?: number;
  /** Minimum size in percent. */
  min?: number;
  /** Maximum size in percent. */
  max?: number;
  /**
   * Shows a collapse button. Collapsing moves the panel's space to the other panels without
   * exceeding their `max`. If they can't take all of it, the panel shrinks to the smallest size
   * allowed by its `min` and their remaining capacity. Expanding restores the previous size
   * within every panel's `min`/`max`.
   */
  collapsible?: boolean;
  resizable?: boolean;
  children?: ReactNode;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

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
}: RdsSplitterPanelProps) => (
  <RdsBox {...rest} ref={ref} sx={sx} className={clsx('rds-splitter__panel', className)}>
    {children}
  </RdsBox>
);

RdsSplitterPanel.displayName = 'RdsSplitterPanel';

export interface RdsSplitterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onResize'> {
  orientation?: 'horizontal' | 'vertical';
  disabled?: boolean;
  onResize?: (sizes: number[]) => void;
  onResizeEnd?: (sizes: number[]) => void;
  children?: ReactNode;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const round = (value: number) => Number(value.toFixed(2));

function isSplitterPanel(child: ReactNode): child is ReactElement<RdsSplitterPanelProps> {
  if (!isValidElement(child)) return false;
  const type = child.type as { displayName?: string } | typeof RdsSplitterPanel;
  return type === RdsSplitterPanel || (typeof type === 'function' && type.displayName === 'RdsSplitterPanel');
}

function computeInitialSizes(panels: ReactElement<RdsSplitterPanelProps>[]): number[] {
  if (!panels.length) return [];
  const specified = panels.map((panel) => panel.props.size ?? panel.props.defaultSize);
  const sum = specified.reduce<number>((acc, value) => acc + (value ?? 0), 0);
  const unset = specified.filter((value) => value === undefined).length;
  const fallback = unset > 0 ? Math.max(0, (100 - sum) / unset) : 0;
  return specified.map((value, index) => {
    const { min = 0, max = 100, collapsible, size } = panels[index].props;
    if (collapsible && size === 0) return 0;
    return clamp(value ?? fallback, min, max);
  });
}

const COLLAPSED_THRESHOLD = 0.1;

interface CollapseRecord {
  restore: number;
  collapsedAt: number;
}

const CollapseIcon = ({ expand, vertical }: { expand: boolean; vertical: boolean }) => (
  <ChevronLeftIcon
    fontSize="inherit"
    className={clsx(
      'rds-splitter__collapse-icon',
      expand && 'rds-splitter__collapse-icon--expand',
      vertical && 'rds-splitter__collapse-icon--vertical',
    )}
  />
);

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
  const panels = Children.toArray(children).filter(isSplitterPanel);

  const [internalSizes, setInternalSizes] = useState(() => computeInitialSizes(panels));
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [collapseRecords, setCollapseRecords] = useState<Record<number, CollapseRecord>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stopDragRef = useRef<(() => void) | null>(null);
  const isControlled = panels.some((panel) => panel.props.size !== undefined);
  const layoutKey = panels.map((panel, index) => panel.key ?? index).join('|');
  const [prevLayoutKey, setPrevLayoutKey] = useState(layoutKey);
  const isNarrow = useMediaQuery(`(max-width:${extendedBreakpointTokens.sm})`, { noSsr: true });
  const vertical = orientation === 'vertical' || isNarrow;
  const resolvedOrientation = vertical ? 'vertical' : 'horizontal';

  if (prevLayoutKey !== layoutKey) {
    setPrevLayoutKey(layoutKey);
    setInternalSizes(computeInitialSizes(panels));
    setCollapseRecords({});
  }

  const sizes = isControlled ? computeInitialSizes(panels) : internalSizes;

  useEffect(() => () => stopDragRef.current?.(), []);

  const commitSizes = (next: number[]) => {
    if (!isControlled) setInternalSizes(next);
  };

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref && 'current' in ref) (ref as { current: HTMLDivElement | null }).current = node;
    },
    [ref],
  );

  const resizePair = (index: number, deltaPercent: number, current: number[]): number[] => {
    const left = panels[index]?.props;
    const right = panels[index + 1]?.props;
    if (!left || !right || left.resizable === false || right.resizable === false) return current;

    const total = current[index] + current[index + 1];
    const lower = Math.max(left.min ?? 0, total - (right.max ?? 100));
    const upper = Math.min(left.max ?? 100, total - (right.min ?? 0));
    const newLeft = clamp(current[index] + deltaPercent, lower, upper);
    const next = [...current];
    next[index] = round(newLeft);
    next[index + 1] = round(total - newLeft);
    return next;
  };

  const handlePointerDown = (index: number) => (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || (event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const containerSize = vertical ? rect.height : rect.width;
    if (containerSize <= 0) return;

    stopDragRef.current?.();
    const startPos = vertical ? event.clientY : event.clientX;
    const startSizes = [...sizes];
    let latestSizes = startSizes;
    setDraggingIndex(index);

    const handleMove = (moveEvent: PointerEvent) => {
      const currentPos = vertical ? moveEvent.clientY : moveEvent.clientX;
      latestSizes = resizePair(index, ((currentPos - startPos) / containerSize) * 100, startSizes);
      commitSizes(latestSizes);
      onResize?.(latestSizes);
    };
    const removeListeners = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      stopDragRef.current = null;
    };
    const handleUp = () => {
      removeListeners();
      setDraggingIndex(null);
      onResizeEnd?.(latestSizes);
    };
    stopDragRef.current = removeListeners;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const handleKeyDown = (index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const step = event.shiftKey ? 10 : 5;
    let delta = 0;
    if (vertical) {
      if (event.key === 'ArrowUp') delta = -step;
      else if (event.key === 'ArrowDown') delta = step;
    } else if (event.key === 'ArrowLeft') delta = -step;
    else if (event.key === 'ArrowRight') delta = step;
    if (event.key === 'Home') delta = -100;
    else if (event.key === 'End') delta = 100;
    if (!delta) return;
    event.preventDefault();
    const updated = resizePair(index, delta, sizes);
    commitSizes(updated);
    onResize?.(updated);
    onResizeEnd?.(updated);
  };

  const isCollapsed = (index: number) => {
    const size = sizes[index] ?? 0;
    const record = collapseRecords[index];
    return size <= COLLAPSED_THRESHOLD || (record !== undefined && Math.abs(size - record.collapsedAt) <= COLLAPSED_THRESHOLD);
  };

  const toggleCollapse = (panelIndex: number, siblingIndex: number) => {
    if (disabled) return;
    const current = sizes[panelIndex];
    const { min = 0, max = 100 } = panels[panelIndex].props;
    const expanding = isCollapsed(panelIndex);
    const open = sizes
      .map((_, index) => index)
      .filter((index) => index !== panelIndex && !isCollapsed(index))
      .sort((a, b) => {
        if (a === siblingIndex) return -1;
        if (b === siblingIndex) return 1;
        return Math.abs(a - panelIndex) - Math.abs(b - panelIndex);
      });
    const others = open.length ? open : [siblingIndex];

    const capacity = (index: number) => {
      const other = panels[index].props;
      return Math.max(0, expanding ? sizes[index] - (other.min ?? 0) : (other.max ?? 100) - sizes[index]);
    };
    const totalCapacity = others.reduce((acc, index) => acc + capacity(index), 0);

    let target: number;
    if (expanding) {
      const restored = clamp(collapseRecords[panelIndex]?.restore ?? 30, min, max);
      target = Math.min(restored, current + totalCapacity);
      if (target <= current || target < min) return;
    } else {
      const leftover = current - totalCapacity;
      target = leftover <= 0 ? 0 : Math.max(min, leftover);
      if (target >= current) return;
    }

    const next = [...sizes];
    let remaining = Math.abs(target - current);
    for (const index of others) {
      if (remaining <= 0) break;
      const amount = Math.min(remaining, capacity(index));
      next[index] = round(sizes[index] + (expanding ? -amount : amount));
      remaining -= amount;
    }
    next[panelIndex] = round(target);

    if (!expanding) {
      setCollapseRecords((records) => ({
        ...records,
        [panelIndex]: { restore: current, collapsedAt: next[panelIndex] },
      }));
    } else if (!isControlled) {
      setCollapseRecords((records) => {
        const updated = { ...records };
        delete updated[panelIndex];
        return updated;
      });
    }
    commitSizes(next);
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
        `rds-splitter--${resolvedOrientation}`,
        isNarrow && orientation === 'horizontal' && 'rds-splitter--stacked',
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
        const isLeftCollapsed = isCollapsed(index);
        const isRightCollapsed = isCollapsed(index + 1);

        return (
          <Fragment key={panel.key ?? index}>
            <RdsBox
              className="rds-splitter__slot"
              style={{ flexGrow: currentSize }}
            >
              {panel}
            </RdsBox>
            {index < panels.length - 1 && (
              <RdsBox className="rds-splitter__bar-wrap" onPointerDown={handlePointerDown(index)}>
                <RdsBox
                  role="separator"
                  tabIndex={disabled ? -1 : 0}
                  aria-orientation={vertical ? 'horizontal' : 'vertical'}
                  aria-valuenow={Math.round(currentSize)}
                  aria-valuemin={panel.props.min ?? 0}
                  aria-valuemax={panel.props.max ?? 100}
                  aria-label={`Resize panel ${index + 1}`}
                  aria-disabled={disabled || undefined}
                  className={clsx('rds-splitter__bar', draggingIndex === index && 'rds-splitter__bar--active')}
                  onKeyDown={handleKeyDown(index)}
                />
                {!(canCollapseLeft || canCollapseRight) && (
                  <RdsBox className="rds-splitter__handle" aria-hidden="true" />
                )}
                {(canCollapseLeft || canCollapseRight) && (
                  <RdsBox className="rds-splitter__controls">
                    {[
                      { show: canCollapseLeft, panelIndex: index, siblingIndex: index + 1, collapsed: isLeftCollapsed },
                      { show: canCollapseRight, panelIndex: index + 1, siblingIndex: index, collapsed: isRightCollapsed },
                    ].map(
                      ({ show, panelIndex, siblingIndex, collapsed }) =>
                        show && (
                          <RdsIconButton
                            key={panelIndex}
                            size="small"
                            variant="outlined"
                            className="rds-splitter__collapse-btn"
                            disabled={disabled}
                            aria-label={`${collapsed ? 'Expand' : 'Collapse'} panel ${panelIndex + 1}`}
                            onClick={() => toggleCollapse(panelIndex, siblingIndex)}
                          >
                            <CollapseIcon expand={panelIndex === index ? collapsed : !collapsed} vertical={vertical} />
                          </RdsIconButton>
                        ),
                    )}
                  </RdsBox>
                )}
              </RdsBox>
            )}
          </Fragment>
        );
      })}
    </RdsBox>
  );
};

RdsSplitter.displayName = 'RdsSplitter';
export default RdsSplitter;
