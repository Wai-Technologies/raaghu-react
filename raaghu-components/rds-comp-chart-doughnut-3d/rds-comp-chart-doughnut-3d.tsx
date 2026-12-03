import { useCallback, useId, useState, type HTMLAttributes, type Ref } from 'react';
import clsx from 'clsx';
import type { SxProps, Theme } from '@mui/material/styles';
import {
  ChartAccessibleAlternative,
  chartAccessibleDescribedBy,
} from '../chart-accessible-alternative';
import {
  resolveExtrusion,
  type Chart3DCallout,
  type Chart3DDoughnutSlice,
  type Chart3DHoverInfo,
} from '../chart-3d-doughnut';
import {
  CHART_SERIES_VARS,
  resolveChartData,
  resolveChartLabel,
  resolveDatasetColors,
} from '../chart-utils';
import { useChart3D } from '../use-chart-3d';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import { warnDeprecatedProp } from '../../raaghu-elements/shared/utils/deprecation';
import './rds-comp-chart-doughnut-3d.scss';

/** Dataset shape accepted by {@link RdsCompDoughnutChart3D} (Chart.js-compatible). */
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

/** Optional Three.js scene overrides for {@link RdsCompDoughnutChart3D}. */
export interface RdsCompDoughnut3DOptions {
  /** Slowly rotate the doughnut. @default false */
  autoRotate?: boolean;
  /** Gap between slices in radians. @default 0.008 */
  padAngle?: number;
}

/** Props for {@link RdsCompDoughnutChart3D}. */
export interface RdsCompDoughnut3DProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'children'> {
  /**
   * Chart data (labels and datasets). Takes precedence over `labels` and `dataSets`.
   */
  data?: RdsCompDoughnut3DData;
  /** @deprecated Use `data.labels` instead. */
  labels?: string[];
  /** @deprecated Use `data.datasets` instead. */
  dataSets?: RdsCompDoughnut3DDataset[];
  /**
   * Optional Three.js scene overrides (never mutated).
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
  /** @deprecated Use `title` instead. */
  titleText?: string;
  /** Visible chart subtitle under the title. */
  subtitle?: string;
  /** @deprecated Use `subtitle` instead. */
  subTitleText?: string;
  /**
   * 3D tilt angle in degrees.
   * @default 45
   */
  alpha?: number;
  /**
   * 3D rotation around the vertical axis.
   * @default 0
   */
  beta?: number;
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
   * (true = show, false = hide). Uses slice labels (e.g. Red, Orange).
   * @default false
   */
  showDataLabels?: boolean;
  /**
   * Show the colour-name legend (circular swatches). Defaults to `true` when callouts are off.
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
  /** @deprecated Use `ariaLabel` instead. */
  chartLabel?: string;
  /** Ref forwarded to the root {@link RdsBox}. */
  ref?: Ref<HTMLDivElement>;
  /** MUI system styles applied to the root {@link RdsBox}. */
  sx?: SxProps<Theme>;
}

/**
 * Preset chart heights — fixed px steps (not viewport height).
 * Storybook mobile is often 375×667; that 667 is the iframe, not the chart.
 */
const SIZE_HEIGHT: Record<'small' | 'medium' | 'large', string> = {
  small: '240px',
  medium: '300px',
  large: '360px',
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
  const values = dataset?.data ?? [];
  const labelList = Array.isArray(labels) ? labels : [];
  const backgrounds = dataset?.backgroundColor;
  const count = Math.max(values.length, labelList.length);

  return Array.from({ length: count }, (_, index) => {
    const label =
      labelList[index] !== undefined && labelList[index] !== null
        ? String(labelList[index])
        : `Slice ${index + 1}`;
    const fromData = toColor(backgrounds, index);
    return {
      label,
      value: values[index] ?? 0,
      // Treat "" (unresolved CSS var) as missing so story colours are not dropped.
      color:
        fromData && fromData.trim()
          ? fromData
          : CHART_SERIES_VARS[index % CHART_SERIES_VARS.length],
    };
  });
}

/**
 * 3D doughnut chart with a Highcharts-style Canvas 2D renderer, Raaghu theming,
 * accessibility alternatives, and the shared chart prop conventions.
 * Layout matches the Highcharts 3D donut demo (tilt, depth, callout labels).
 */
const RdsCompDoughnutChart3D = ({
  data,
  labels,
  dataSets,
  options,
  id,
  size = 'medium',
  height,
  width,
  title,
  titleText,
  subtitle,
  subTitleText,
  alpha = 45,
  beta = 0,
  depth = 45,
  innerSize = '35%',
  showDataLabels = false,
  showLegend,
  enableHover = true,
  ariaLabel,
  description,
  chartLabel,
  className,
  ref,
  sx,
  ...rest
}: RdsCompDoughnut3DProps) => {
  const accessibleAltId = useId();
  const [callouts, setCallouts] = useState<Chart3DCallout[]>([]);
  const [hover, setHover] = useState<Chart3DHoverInfo | null>(null);
  const handleCalloutsChange = useCallback((next: Chart3DCallout[]) => {
    setCallouts(next);
  }, []);
  const handleHoverChange = useCallback((next: Chart3DHoverInfo | null) => {
    setHover(next);
  }, []);

  if (titleText !== undefined) {
    warnDeprecatedProp('RdsCompDoughnutChart3D', 'titleText', '`title`');
  }
  if (subTitleText !== undefined) {
    warnDeprecatedProp('RdsCompDoughnutChart3D', 'subTitleText', '`subtitle`');
  }

  const chartTitle = title ?? titleText;
  const chartSubtitle = subtitle ?? subTitleText;
  const resolved = resolveChartData('RdsCompDoughnutChart3D', data, labels, dataSets);
  const themedDatasets = resolveDatasetColors(resolved.datasets);
  const primaryDataset = themedDatasets[0];
  const slices = buildSlices(resolved.labels, primaryDataset);
  // false showDataLabels → colour-name legend; true → callouts (legend off by default).
  const legendVisible = showLegend ?? !showDataLabels;

  const describedBy = chartAccessibleDescribedBy(
    accessibleAltId,
    description,
    resolved.labels,
    resolved.datasets,
  );

  const defaultLabelParts = [
    '3D doughnut chart:',
    ...[chartTitle, chartSubtitle].filter(Boolean),
  ];
  const resolvedAriaLabel = resolveChartLabel(
    'RdsCompDoughnutChart3D',
    ariaLabel,
    chartLabel,
    defaultLabelParts.length > 1 ? defaultLabelParts.join(' ') : '3D doughnut chart',
  );

  const resolvedHeight = cssSize(height) ?? SIZE_HEIGHT[size] ?? SIZE_HEIGHT.medium;

  const { containerRef } = useChart3D(
    {
      buildOptions: () => ({
        slices,
        alpha,
        beta,
        extrusion: resolveExtrusion(depth),
        innerSize,
        autoRotate: options?.autoRotate ?? false,
        padAngle: options?.padAngle ?? 0,
        showDataLabels,
        enableHover,
        presetSize: size,
        onCalloutsChange: handleCalloutsChange,
        onHoverChange: handleHoverChange,
      }),
      onReady: (container) => {
        const nextWidth = cssSize(width);
        container.style.aspectRatio = '';
        container.style.height = resolvedHeight;
        if (nextWidth) container.style.width = nextWidth;
        else container.style.removeProperty('width');
      },
    },
    [
      slices,
      options,
      alpha,
      beta,
      depth,
      innerSize,
      size,
      resolvedHeight,
      width,
      showDataLabels,
      enableHover,
      handleCalloutsChange,
      handleHoverChange,
    ],
  );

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
      {(chartTitle || chartSubtitle) && (
        <RdsBox
          className="rds-comp-chart-doughnut-3d__header"
          textAlign="center"
          width="100%"
        >
          {chartTitle ? (
            <h3 className="rds-comp-chart-doughnut-3d__title">{chartTitle}</h3>
          ) : null}
          {chartSubtitle ? (
            <p className="rds-comp-chart-doughnut-3d__subtitle">{chartSubtitle}</p>
          ) : null}
        </RdsBox>
      )}
      {legendVisible && slices.length > 0 ? (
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
        overflow={showDataLabels ? 'visible' : 'hidden'}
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
          height={resolvedHeight}
          overflow="hidden"
          style={{ height: resolvedHeight }}
        />
        {showDataLabels && callouts.length > 0 ? (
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
                    key={`connector-${callout.label}`}
                    className={clsx(
                      'rds-comp-chart-doughnut-3d__connector',
                      hover?.label === callout.label &&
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
                  key={`callout-${callout.label}`}
                  className={clsx(
                    'rds-comp-chart-doughnut-3d__callout',
                    callout.alignRight
                      ? 'rds-comp-chart-doughnut-3d__callout--right'
                      : 'rds-comp-chart-doughnut-3d__callout--left',
                    hover?.label === callout.label &&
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
                  {callout.label}
                </RdsBox>
              ))}
            </RdsBox>
          </>
        ) : null}
        {enableHover && hover ? (
          <RdsBox
            className="rds-comp-chart-doughnut-3d__tooltip"
            role="tooltip"
            display="flex"
            flexDirection="column"
            gap="var(--rds-spacing-xs)"
            position="absolute"
            zIndex="var(--rds-z-index-layer-2)"
            sx={{ pointerEvents: 'none' }}
            style={{
              left: `${hover.localX + 12}px`,
              top: `${Math.max(hover.localY - 52, 8)}px`,
            }}
          >
            <RdsBox className="rds-comp-chart-doughnut-3d__tooltip-header">
              {hover.label}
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
                style={{ backgroundColor: hover.color }}
              />
              <RdsBox
                component="span"
                className="rds-comp-chart-doughnut-3d__tooltip-series"
              >
                {primaryDataset?.label ?? primaryDataset?.name ?? 'Value'}
                {': '}
                <strong className="rds-comp-chart-doughnut-3d__tooltip-value">
                  {hover.value}
                </strong>
              </RdsBox>
            </RdsBox>
          </RdsBox>
        ) : null}
      </RdsBox>
      <ChartAccessibleAlternative
        summaryId={accessibleAltId}
        description={description}
        labels={resolved.labels}
        datasets={resolved.datasets}
      />
    </RdsBox>
  );
};

RdsCompDoughnutChart3D.displayName = 'RdsCompDoughnutChart3D';
export default RdsCompDoughnutChart3D;
