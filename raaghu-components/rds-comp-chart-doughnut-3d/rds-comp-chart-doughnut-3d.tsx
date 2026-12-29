import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type HTMLAttributes,
  type Ref,
  type SetStateAction,
} from 'react';
import clsx from 'clsx';
import type { SxProps, Theme } from '@mui/material/styles';
import {
  ChartAccessibleAlternative,
  chartAccessibleDescribedBy,
} from '../chart-shared/chart-accessible-alternative';
import {
  resolveExtrusion,
  type Chart3DCallout,
  type Chart3DCenter,
  type Chart3DDoughnutSlice,
  type Chart3DHoverInfo,
} from './chart-3d-doughnut';
import {
  CHART_SERIES_VARS,
  isChartDeepEqual,
  resolveChartLabel,
  resolveDatasetColors,
} from '../chart-shared/chart-utils';
import { useChart3D } from './use-chart-3d';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import './rds-comp-chart-doughnut-3d.scss';

/** Dataset shape accepted by {@link RdsCompDoughnutChart3D}. */
export interface RdsCompDoughnut3DDataset {
  /** Series name shown in the legend. */
  label?: string;
  /** Alias for series name. Prefer `label`. */
  name?: string;
  /** Numeric values for each label. */
  data: number[];
  /** Slice colours; prefer `var(--rds-chart-series-*)`. */
  backgroundColor?: string | string[];
  /** Kept for Chart.js-compatible data shapes; not drawn as a stroke in 3D. */
  borderColor?: string | string[];
}

/** Chart data accepted by {@link RdsCompDoughnutChart3D}. */
export interface RdsCompDoughnut3DData {
  labels?: string[];
  datasets: RdsCompDoughnut3DDataset[];
}

/** Optional scene overrides for {@link RdsCompDoughnutChart3D}. */
export interface RdsCompDoughnut3DOptions {
  /** Slowly rotate the doughnut (honours prefers-reduced-motion). @default false */
  autoRotate?: boolean;
  /** Gap between slices in radians. @default 0 */
  padAngle?: number;
}

type HoverSlice = Pick<Chart3DHoverInfo, 'index' | 'label' | 'value' | 'color'>;

function keepEqual<T>(set: Dispatch<SetStateAction<T>>) {
  return (next: T) => set((prev) => (isChartDeepEqual(prev, next) ? prev : next));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(max, min));
}

/** Props for {@link RdsCompDoughnutChart3D}. */
export interface RdsCompDoughnut3DProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'children'> {
  /**
   * Chart data (labels and datasets).
   */
  data?: RdsCompDoughnut3DData;
  /**
   * Optional scene overrides (never mutated).
   * Prefer dedicated props (`alpha`, `depth`, `innerSize`, `title`, `subtitle`) when possible.
   */
  options?: RdsCompDoughnut3DOptions;
  /** Id of the chart container element. */
  id: string;
  /**
   * Preset chart size. Sets height unless `height` is also provided.
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large';
  /**
   * Chart height (number = px, or CSS size such as `66vh`).
   * Overrides {@link size} when set.
   */
  height?: string | number;
  /** Chart width (number = px, or CSS size). */
  width?: string | number;
  /** Visible chart title above the canvas. */
  title?: string;
  /** Visible chart subtitle under the title. */
  subtitle?: string;
  /** Text shown in the centre of the doughnut hole. Truncated with an ellipsis when wider than the hole. */
  centerText?: string;
  /**
   * 3D tilt angle in degrees.
   * @default 45
   */
  alpha?: number;
  /**
   * Extrusion depth of the doughnut (typical range 20–80).
   * @default 45
   */
  depth?: number;
  /**
   * Inner hole size (`"35%"`, `0.35`, or px-like numbers such as `100`).
   * @default '35%'
   */
  innerSize?: number | string;
  /**
   * Show colour-name callout labels with coloured connectors
   * (true = show, false = hide). Shows slice labels with their percentage (e.g. Red 15.0%).
   * @default false
   */
  showDataLabels?: boolean;
  /**
   * Show the colour-name legend. Defaults to `true` when callouts are off.
   * @default true
   */
  showLegend?: boolean;
  /**
   * Enable slice hover highlight / tooltip. Does not change 3D tilt or depth.
   * @default true
   */
  enableHover?: boolean;
  /** Accessible label of the chart. Defaults to "3D doughnut chart" plus title/subtitle when set. */
  ariaLabel?: string;
  /** Optional visible summary; chart data is also exposed in a screen-reader table. */
  description?: string;
  /** Ref forwarded to the root {@link RdsBox}. */
  ref?: Ref<HTMLDivElement>;
  /** MUI system styles applied to the root {@link RdsBox}. */
  sx?: SxProps<Theme>;
}

const SIZE_HEIGHT: Record<'small' | 'medium' | 'large', string> = {
  small: 'var(--rds-comp-chart-doughnut-3d-height-sm)',
  medium: 'var(--rds-comp-chart-doughnut-3d-height-md)',
  large: 'var(--rds-comp-chart-doughnut-3d-height-lg)',
};

function cssSize(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

function buildSlices(
  labels: unknown,
  dataset: RdsCompDoughnut3DDataset | undefined,
): Chart3DDoughnutSlice[] {
  const values = Array.isArray(dataset?.data) ? dataset.data : [];
  const labelList = Array.isArray(labels) ? labels : [];
  const backgrounds = dataset?.backgroundColor;
  const count = Math.max(values.length, labelList.length);

  return Array.from({ length: count }, (_, index) => {
    const fromData = typeof backgrounds === 'string' ? backgrounds : backgrounds?.[index];
    const value = values[index];
    return {
      label: String(labelList[index] ?? `Slice ${index + 1}`),
      value: Number.isFinite(value) && value > 0 ? value : 0,
      color: fromData?.trim() ? fromData : CHART_SERIES_VARS[index % CHART_SERIES_VARS.length],
    };
  });
}

function placeTooltip(el: HTMLElement, localX: number, localY: number): void {
  const stage = el.offsetParent as HTMLElement | null;
  const chart = stage?.querySelector(
    '.rds-comp-chart-doughnut-3d__container',
  ) as HTMLElement | null;
  const stageW = stage?.clientWidth ?? el.parentElement?.clientWidth ?? 0;
  const stageH = stage?.clientHeight ?? el.parentElement?.clientHeight ?? 0;
  const pad = 8;

  const maxTipW = Math.max(stageW - pad * 2, 0);
  if (maxTipW > 0) el.style.maxWidth = `${maxTipW}px`;

  const tipW = Math.min(el.offsetWidth || 160, maxTipW || 160);
  const tipH = el.offsetHeight || 64;

  const stageRect = stage?.getBoundingClientRect();
  const chartRect = chart?.getBoundingClientRect();
  const chartLeft = stageRect && chartRect ? chartRect.left - stageRect.left : 0;
  const chartTop = stageRect && chartRect ? chartRect.top - stageRect.top : 0;
  const chartW = chart?.clientWidth ?? stageW;
  const chartH = chart?.clientHeight ?? stageH;
  const cx = chartLeft + chartW / 2;
  const cy = chartTop + chartH / 2;
  const outerR = Math.min(chartW, chartH) * 0.5;
  const ringLeft = cx - outerR;
  const ringRight = cx + outerR;
  const ringTop = cy - outerR;

  const viewportW = window.innerWidth;
  const stageLeft = stageRect?.left ?? 0;
  const canRight =
    Math.max(Math.min(stageW - ringRight, viewportW - (stageLeft + ringRight)) - pad, 0) >= tipW;
  const canLeft = Math.max(Math.min(ringLeft, stageLeft + ringLeft) - pad, 0) >= tipW;

  const preferRight = chartLeft + localX >= cx;
  let left: number;
  let top: number;
  let side: 'left' | 'right' | 'bottom';

  if (canRight || canLeft) {
    side = canRight && (preferRight || !canLeft) ? 'right' : 'left';
    top = clamp(chartTop + localY - tipH / 2, pad, stageH - tipH - pad);
    left = clamp(
      side === 'right' ? ringRight + pad : ringLeft - tipW - pad,
      Math.max(pad, pad - stageLeft),
      Math.min(stageW, viewportW - stageLeft) - tipW - pad,
    );
  } else {
    left = clamp(chartLeft + localX - tipW / 2, pad, stageW - tipW - pad);
    top = Math.max(pad, Math.min(ringTop - tipH - pad, stageH - tipH - pad));
    side = 'bottom';
  }

  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.dataset.tooltipSide = side;
}

/**
 * 3D doughnut chart with Canvas 2D rendering, Raaghu theming,
 * accessibility alternatives, and shared chart prop conventions.
 */
const RdsCompDoughnutChart3D = ({
  data,
  options,
  id,
  size = 'medium',
  height,
  width,
  title,
  subtitle,
  centerText,
  alpha = 45,
  depth = 45,
  innerSize = '35%',
  showDataLabels = false,
  showLegend,
  enableHover = true,
  ariaLabel,
  description,
  className,
  ref,
  sx,
  ...rest
}: RdsCompDoughnut3DProps) => {
  const accessibleAltId = useId();
  const [callouts, setCallouts] = useState<Chart3DCallout[]>([]);
  const [hoverSlice, setHoverSlice] = useState<HoverSlice | null>(null);
  const hoverPointerRef = useRef<{ localX: number; localY: number } | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const [center, setCenter] = useState<Chart3DCenter | null>(null);

  const handleHoverChange = useCallback((next: Chart3DHoverInfo | null) => {
    hoverPointerRef.current = next;
    if (!next) {
      setHoverSlice(null);
      return;
    }
    const { index, label, value, color, localX, localY } = next;
    if (tooltipRef.current) {
      placeTooltip(tooltipRef.current, localX, localY);
    }
    keepEqual(setHoverSlice)({ index, label, value, color });
  }, []);

  useLayoutEffect(() => {
    if (!hoverSlice || !tooltipRef.current || !hoverPointerRef.current) return;
    placeTooltip(
      tooltipRef.current,
      hoverPointerRef.current.localX,
      hoverPointerRef.current.localY,
    );
  }, [hoverSlice]);

  const labels = data?.labels;
  const datasets = Array.isArray(data?.datasets) ? data.datasets : [];
  const primaryDataset = resolveDatasetColors(datasets)[0];
  const slices = buildSlices(labels, primaryDataset);
  const sliceTotal = slices.reduce((sum, slice) => sum + slice.value, 0);
  const percentOf = (value: number) => ((value / sliceTotal) * 100).toFixed(1);
  const legendVisible = showLegend ?? !showDataLabels;

  const describedBy = chartAccessibleDescribedBy(
    accessibleAltId,
    description,
    labels,
    datasets,
  );

  const labelText = [title, subtitle, centerText].filter(Boolean).join(' ');
  const resolvedAriaLabel = resolveChartLabel(
    'RdsCompDoughnutChart3D',
    ariaLabel,
    undefined,
    labelText ? `3D doughnut chart: ${labelText}` : '3D doughnut chart',
  );

  const resolvedHeight = cssSize(height) ?? SIZE_HEIGHT[size] ?? SIZE_HEIGHT.medium;

  const containerRef = useChart3D(
    () => ({
      slices,
      alpha,
      extrusion: resolveExtrusion(depth),
      innerSize,
      autoRotate: options?.autoRotate,
      padAngle: options?.padAngle,
      showDataLabels,
      enableHover,
      presetSize: size,
      onCalloutsChange: keepEqual(setCallouts),
      onCenterChange: keepEqual(setCenter),
      onHoverChange: handleHoverChange,
    }),
    [
      slices,
      options,
      alpha,
      depth,
      innerSize,
      size,
      resolvedHeight,
      width,
      showDataLabels,
      enableHover,
    ],
  );

  const containerStyle = { height: resolvedHeight, width: cssSize(width) };

  return (
    <RdsBox
      {...rest}
      ref={ref}
      className={clsx('rds-comp-chart-doughnut-3d', className)}
      display="flex"
      flexDirection="column"
      gap="var(--rds-spacing-sm)"
      width="100%"
      maxWidth="var(--rds-breakpoint-800)"
      minWidth={0}
      overflow="hidden"
      sx={sx}
    >
      {(title || subtitle) && (
        <div className="rds-comp-chart-doughnut-3d__header">
          {title ? (
            <h3 className="rds-comp-chart-doughnut-3d__title">{title}</h3>
          ) : null}
          {subtitle ? (
            <p className="rds-comp-chart-doughnut-3d__subtitle">{subtitle}</p>
          ) : null}
        </div>
      )}
      {legendVisible && sliceTotal > 0 ? (
        <ul className="rds-comp-chart-doughnut-3d__legend" aria-hidden="true">
          {slices.map((slice, index) => (
            <li key={`${slice.label}-${index}`} className="rds-comp-chart-doughnut-3d__legend-item">
              <span
                className="rds-comp-chart-doughnut-3d__swatch"
                style={{ backgroundColor: slice.color }}
              />
              <span className="rds-comp-chart-doughnut-3d__legend-label">{slice.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div
        className={clsx(
          'rds-comp-chart-doughnut-3d__stage',
          showDataLabels && 'rds-comp-chart-doughnut-3d__stage--labels',
        )}
      >
        <div
          id={id}
          data-testid={id}
          ref={containerRef}
          className="rds-comp-chart-doughnut-3d__container"
          role="img"
          aria-label={resolvedAriaLabel}
          aria-describedby={describedBy}
          style={containerStyle}
        />
        {centerText && center && sliceTotal > 0 ? (
          <span
            className="rds-comp-chart-doughnut-3d__center-text"
            aria-hidden="true"
            style={{ left: center.x, top: center.y, maxWidth: center.width || undefined }}
          >
            {centerText}
          </span>
        ) : null}
        {showDataLabels && sliceTotal > 0 && callouts.length > 0 ? (
          <>
            <div className="rds-comp-chart-doughnut-3d__connectors" aria-hidden="true">
              <svg width="100%" height="100%">
                {callouts.map((callout) => (
                  <polyline
                    key={callout.index}
                    className="rds-comp-chart-doughnut-3d__connector"
                    fill="none"
                    stroke={callout.color}
                    points={`${callout.rimX},${callout.rimY} ${callout.elbowX},${callout.elbowY} ${callout.labelX},${callout.labelY}`}
                  />
                ))}
              </svg>
            </div>
            <div className="rds-comp-chart-doughnut-3d__callouts" aria-hidden="true">
              {callouts.map((callout) => (
                <span
                  key={callout.index}
                  className={clsx(
                    'rds-comp-chart-doughnut-3d__callout',
                    callout.alignRight
                      ? 'rds-comp-chart-doughnut-3d__callout--right'
                      : 'rds-comp-chart-doughnut-3d__callout--left',
                    hoverSlice?.index === callout.index &&
                      'rds-comp-chart-doughnut-3d__callout--active',
                  )}
                  style={{ left: callout.labelX, top: callout.labelY }}
                >
                  {callout.label}{' '}
                  <span className="rds-comp-chart-doughnut-3d__callout-percent">
                    {percentOf(callout.value)}%
                  </span>
                </span>
              ))}
            </div>
          </>
        ) : null}
        {enableHover && hoverSlice ? (
          <div ref={tooltipRef} className="rds-comp-chart-doughnut-3d__tooltip" role="tooltip">
            <div className="rds-comp-chart-doughnut-3d__tooltip-header">{hoverSlice.label}</div>
            <div className="rds-comp-chart-doughnut-3d__tooltip-row">
              <span
                className="rds-comp-chart-doughnut-3d__tooltip-swatch"
                style={{ backgroundColor: hoverSlice.color }}
              />
              <span className="rds-comp-chart-doughnut-3d__tooltip-series">
                {primaryDataset?.label ?? primaryDataset?.name ?? 'Value'}
                {': '}
                <span className="rds-comp-chart-doughnut-3d__tooltip-value">
                  {hoverSlice.value.toLocaleString()}
                  {sliceTotal > 0 ? ` (${percentOf(hoverSlice.value)}%)` : ''}
                </span>
              </span>
            </div>
          </div>
        ) : null}
      </div>
      <ChartAccessibleAlternative
        summaryId={accessibleAltId}
        description={description}
        labels={labels}
        datasets={datasets}
      />
    </RdsBox>
  );
};

RdsCompDoughnutChart3D.displayName = 'RdsCompDoughnutChart3D';
export default RdsCompDoughnutChart3D;
