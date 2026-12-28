import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type Ref,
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
  /** Text shown in the centre of the doughnut hole. */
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

function toColor(
  colors: string | string[] | undefined,
  index: number,
): string | undefined {
  if (!colors) return undefined;
  if (typeof colors === 'string') return colors;
  return colors[index];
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
    const label =
      labelList[index] !== undefined && labelList[index] !== null
        ? String(labelList[index])
        : `Slice ${index + 1}`;
    const fromData = toColor(backgrounds, index);
    const value = values[index];
    return {
      label,
      value: Number.isFinite(value) && value > 0 ? value : 0,
      color:
        fromData && fromData.trim()
          ? fromData
          : CHART_SERIES_VARS[index % CHART_SERIES_VARS.length],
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
  const chartLeft =
    chart && stageRect && chartRect ? chartRect.left - stageRect.left : 0;
  const chartTop =
    chart && stageRect && chartRect ? chartRect.top - stageRect.top : 0;
  const chartW = chart?.clientWidth ?? stageW;
  const chartH = chart?.clientHeight ?? stageH;
  const cx = chartLeft + chartW / 2;
  const cy = chartTop + chartH / 2;
  const outerR = Math.min(chartW, chartH) * 0.5;
  const ringLeft = cx - outerR;
  const ringRight = cx + outerR;
  const ringTop = cy - outerR;

  const viewportW =
    typeof window !== 'undefined' ? window.innerWidth : stageW;
  const stageLeft = stageRect?.left ?? 0;
  const spaceRightInStage = Math.max(stageW - ringRight - pad, 0);
  const spaceLeftInStage = Math.max(ringLeft - pad, 0);
  const spaceRightInView = Math.max(viewportW - (stageLeft + ringRight) - pad, 0);
  const spaceLeftInView = Math.max(stageLeft + ringLeft - pad, 0);
  const canRight = Math.min(spaceRightInStage, spaceRightInView) >= tipW;
  const canLeft = Math.min(spaceLeftInStage, spaceLeftInView) >= tipW;

  const preferRight = chartLeft + localX >= cx;
  let left: number;
  let top: number;
  let side: 'left' | 'right' | 'bottom';

  if (preferRight && canRight) {
    left = ringRight + pad;
    side = 'right';
  } else if (!preferRight && canLeft) {
    left = ringLeft - tipW - pad;
    side = 'left';
  } else if (canRight) {
    left = ringRight + pad;
    side = 'right';
  } else if (canLeft) {
    left = ringLeft - tipW - pad;
    side = 'left';
  } else {
    left = Math.min(
      Math.max(chartLeft + localX - tipW / 2, pad),
      Math.max(stageW - tipW - pad, pad),
    );
    top = Math.max(pad, Math.min(ringTop - tipH - pad, stageH - tipH - pad));
    side = 'bottom';
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.dataset.tooltipSide = side;
    return;
  }

  const pointerY = chartTop + localY;
  top = Math.min(
    Math.max(pointerY - tipH / 2, pad),
    Math.max(stageH - tipH - pad, pad),
  );

  const minLeft = Math.max(pad, pad - stageLeft);
  const maxLeft = Math.min(
    stageW - tipW - pad,
    viewportW - tipW - pad - stageLeft,
  );
  left = Math.min(Math.max(left, minLeft), Math.max(maxLeft, minLeft));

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

  const handleCalloutsChange = useCallback((next: Chart3DCallout[]) => {
    setCallouts((prev) => (isChartDeepEqual(prev, next) ? prev : next));
  }, []);

  const handleCenterChange = useCallback((next: Chart3DCenter | null) => {
    setCenter((prev) => (isChartDeepEqual(prev, next) ? prev : next));
  }, []);

  const handleHoverChange = useCallback((next: Chart3DHoverInfo | null) => {
    if (!next) {
      hoverPointerRef.current = null;
      setHoverSlice(null);
      return;
    }
    hoverPointerRef.current = { localX: next.localX, localY: next.localY };
    if (tooltipRef.current) {
      placeTooltip(tooltipRef.current, next.localX, next.localY);
    }
    setHoverSlice((prev) => {
      if (
        prev &&
        prev.index === next.index &&
        prev.label === next.label &&
        prev.value === next.value &&
        prev.color === next.color
      ) {
        return prev;
      }
      return {
        index: next.index,
        label: next.label,
        value: next.value,
        color: next.color,
      };
    });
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
  const hoverPercent = hoverSlice && sliceTotal > 0 ? percentOf(hoverSlice.value) : null;
  const legendVisible = showLegend ?? !showDataLabels;

  const describedBy = chartAccessibleDescribedBy(
    accessibleAltId,
    description,
    labels,
    datasets,
  );

  const headingParts = [title, subtitle].filter(Boolean);
  const labelParts = [...headingParts, centerText].filter(Boolean);
  const resolvedAriaLabel = resolveChartLabel(
    'RdsCompDoughnutChart3D',
    ariaLabel,
    undefined,
    labelParts.length ? `3D doughnut chart: ${labelParts.join(' ')}` : '3D doughnut chart',
  );

  const resolvedHeight = cssSize(height) ?? SIZE_HEIGHT[size] ?? SIZE_HEIGHT.medium;

  const containerRef = useChart3D(
    () => ({
      slices,
      alpha,
      extrusion: resolveExtrusion(depth),
      innerSize,
      autoRotate: options?.autoRotate ?? false,
      padAngle: options?.padAngle ?? 0,
      showDataLabels,
      enableHover,
      presetSize: size,
      onCalloutsChange: handleCalloutsChange,
      onCenterChange: handleCenterChange,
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
      handleCalloutsChange,
      handleCenterChange,
      handleHoverChange,
    ],
  );

  const containerStyle = {
    height: resolvedHeight,
    ...(cssSize(width) ? { width: cssSize(width) } : {}),
  };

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
      {headingParts.length > 0 && (
        <RdsBox
          className="rds-comp-chart-doughnut-3d__header"
          textAlign="center"
          width="100%"
        >
          {title ? (
            <h3 className="rds-comp-chart-doughnut-3d__title">{title}</h3>
          ) : null}
          {subtitle ? (
            <p className="rds-comp-chart-doughnut-3d__subtitle">{subtitle}</p>
          ) : null}
        </RdsBox>
      )}
      {legendVisible && sliceTotal > 0 ? (
        <RdsBox
          component="ul"
          className="rds-comp-chart-doughnut-3d__legend"
          aria-hidden="true"
          display="flex"
          flexWrap="wrap"
          justifyContent="center"
          alignItems="center"
          columnGap={{
            xs: 'var(--rds-spacing-md)',
            sm: 'var(--rds-spacing-lg)',
            md: 'var(--rds-spacing-xl)',
          }}
          rowGap="var(--rds-spacing-sm)"
          width="100%"
          minWidth={0}
          overflow="hidden"
          px={{ xs: 'var(--rds-spacing-sm)', sm: 'var(--rds-spacing-none)' }}
          boxSizing="border-box"
        >
          {slices.map((slice, index) => (
            <RdsBox
              component="li"
              key={`${slice.label}-${index}`}
              className="rds-comp-chart-doughnut-3d__legend-item"
              display="inline-flex"
              alignItems="center"
              gap="var(--rds-spacing-sm)"
            >
              <RdsBox
                component="span"
                className="rds-comp-chart-doughnut-3d__swatch"
                flexShrink={0}
                style={{ backgroundColor: slice.color }}
              />
              <RdsBox
                component="span"
                className="rds-comp-chart-doughnut-3d__legend-label"
              >
                {slice.label}
              </RdsBox>
            </RdsBox>
          ))}
        </RdsBox>
      ) : null}
      <RdsBox
        className={clsx(
          'rds-comp-chart-doughnut-3d__stage',
          showDataLabels && 'rds-comp-chart-doughnut-3d__stage--labels',
        )}
        position="relative"
        width="100%"
        minWidth={0}
        overflow="visible"
      >
        <RdsBox
          id={id}
          data-testid={id}
          ref={containerRef}
          className="rds-comp-chart-doughnut-3d__container"
          role="img"
          aria-label={resolvedAriaLabel}
          aria-describedby={describedBy}
          width="100%"
          minWidth={0}
          overflow="hidden"
          style={containerStyle}
        />
        {centerText && center && sliceTotal > 0 ? (
          <RdsBox
            component="span"
            className="rds-comp-chart-doughnut-3d__center-text"
            aria-hidden="true"
            position="absolute"
            textAlign="center"
            style={{
              left: `${center.x}px`,
              top: `${center.y}px`,
              maxWidth: center.width > 0 ? `${center.width}px` : undefined,
            }}
            sx={{ pointerEvents: 'none' }}
          >
            {centerText}
          </RdsBox>
        ) : null}
        {showDataLabels && sliceTotal > 0 && callouts.length > 0 ? (
          <>
            <RdsBox
              className="rds-comp-chart-doughnut-3d__connectors"
              aria-hidden="true"
              position="absolute"
              top={0}
              right={0}
              bottom={0}
              left={0}
              width="100%"
              height="100%"
              sx={{ pointerEvents: 'none' }}
            >
              <svg width="100%" height="100%">
                {callouts.map((callout) => (
                  <polyline
                    key={`connector-${callout.index}`}
                    className={clsx(
                      'rds-comp-chart-doughnut-3d__connector',
                      hoverSlice?.index === callout.index &&
                        'rds-comp-chart-doughnut-3d__connector--active',
                    )}
                    fill="none"
                    stroke={callout.color}
                    points={`${callout.rimX},${callout.rimY} ${callout.elbowX},${callout.elbowY} ${callout.labelX},${callout.labelY}`}
                  />
                ))}
              </svg>
            </RdsBox>
            <RdsBox
              className="rds-comp-chart-doughnut-3d__callouts"
              aria-hidden="true"
              position="absolute"
              top={0}
              right={0}
              bottom={0}
              left={0}
              sx={{ pointerEvents: 'none' }}
            >
              {callouts.map((callout) => (
                <RdsBox
                  component="span"
                  key={`callout-${callout.index}`}
                  className={clsx(
                    'rds-comp-chart-doughnut-3d__callout',
                    callout.alignRight
                      ? 'rds-comp-chart-doughnut-3d__callout--right'
                      : 'rds-comp-chart-doughnut-3d__callout--left',
                    hoverSlice?.index === callout.index &&
                      'rds-comp-chart-doughnut-3d__callout--active',
                  )}
                  position="absolute"
                  whiteSpace="nowrap"
                  textAlign={callout.alignRight ? 'left' : 'right'}
                  style={{
                    left: `${callout.labelX}px`,
                    top: `${callout.labelY}px`,
                  }}
                >
                  {callout.label}{' '}
                  <RdsBox component="span" className="rds-comp-chart-doughnut-3d__callout-percent">
                    {percentOf(callout.value)}%
                  </RdsBox>
                </RdsBox>
              ))}
            </RdsBox>
          </>
        ) : null}
        {enableHover && hoverSlice ? (
          <RdsBox
            ref={tooltipRef}
            className="rds-comp-chart-doughnut-3d__tooltip"
            role="tooltip"
            display="flex"
            flexDirection="column"
            gap="var(--rds-spacing-xxs)"
            position="absolute"
            zIndex="var(--rds-z-index-tooltip)"
            sx={{ pointerEvents: 'none' }}
          >
            <RdsBox className="rds-comp-chart-doughnut-3d__tooltip-header">
              {hoverSlice.label}
            </RdsBox>
            <RdsBox
              className="rds-comp-chart-doughnut-3d__tooltip-row"
              display="inline-flex"
              alignItems="center"
              gap="var(--rds-spacing-xs)"
            >
              <RdsBox
                component="span"
                className="rds-comp-chart-doughnut-3d__tooltip-swatch"
                flexShrink={0}
                style={{ backgroundColor: hoverSlice.color }}
              />
              <RdsBox
                component="span"
                className="rds-comp-chart-doughnut-3d__tooltip-series"
              >
                {primaryDataset?.label ?? primaryDataset?.name ?? 'Value'}
                {': '}
                <RdsBox
                  component="span"
                  className="rds-comp-chart-doughnut-3d__tooltip-value"
                >
                  {hoverSlice.value.toLocaleString()}
                  {hoverPercent != null ? ` (${hoverPercent}%)` : ''}
                </RdsBox>
              </RdsBox>
            </RdsBox>
          </RdsBox>
        ) : null}
      </RdsBox>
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
