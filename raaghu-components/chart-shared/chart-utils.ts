import { useSyncExternalStore } from 'react';
import type { ChartArea, ChartType, Plugin } from 'chart.js';
import { warnDeprecatedProp } from '../../raaghu-elements/shared/utils/deprecation';
import { isDarkMode } from '../../raaghu-react-themes/src/provider/dark-mode';

/** Snapshot key for chart re-renders; uses the shared theme helper (G3-005). */
function getChartThemeMode(): string {
  return isDarkMode() ? 'dark' : 'light';
}

export function useChartThemeMode(): string {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {};

      let rafId: number;
      const notify = () => {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => onStoreChange());
      };

      const observer = new MutationObserver(notify);

      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'class'],
      });

      if (document.body) {
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: ['class', 'data-theme'],
        });
      }

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
      };
    },
    getChartThemeMode,
    () => 'light',
  );
}

/** Deep-clones Chart.js options, preserving functions (callbacks, generateLabels, etc.). */
function deepClonePreservingFunctions<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (typeof value === 'function') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepClonePreservingFunctions(item)) as T;
  }
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(value as object)) {
    result[key] = deepClonePreservingFunctions(
      (value as Record<string, unknown>)[key]
    );
  }
  return result as T;
}

/** Deep-clones Chart.js options to avoid mutating caller-provided objects. */
export function cloneChartOptions<T>(options: T): T {
  if (!options) {
    return {} as T;
  }
  try {
    if (typeof structuredClone === 'function') {
      return structuredClone(options);
    }
  } catch {
    return deepClonePreservingFunctions(options);
  }
  return deepClonePreservingFunctions(options);
}

export function getCSSVar(property: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(property)
    .trim();
  return value || fallback;
}

export function chartTextColor(): string {
  return getCSSVar('--rds-text-primary', 'var(--mui-palette-text-primary, currentColor)');
}

export function chartMutedColor(): string {
  return getCSSVar('--rds-text-secondary', 'var(--mui-palette-text-secondary, currentColor)');
}

/** Axis tick / label color — prefers shared chart chrome token. */
export function chartAxisColor(): string {
  return getCSSVar('--rds-chart-axis', getCSSVar('--rds-text-secondary', 'currentColor'));
}

/**
 * CSS var() references for the shared chart series palette (1–12).
 * Pass through {@link resolveDatasetColors} before handing to Chart.js.
 */
export const CHART_SERIES_VARS = [
  'var(--rds-chart-series-1)',
  'var(--rds-chart-series-2)',
  'var(--rds-chart-series-3)',
  'var(--rds-chart-series-4)',
  'var(--rds-chart-series-5)',
  'var(--rds-chart-series-6)',
  'var(--rds-chart-series-7)',
  'var(--rds-chart-series-8)',
  'var(--rds-chart-series-9)',
  'var(--rds-chart-series-10)',
  'var(--rds-chart-series-11)',
  'var(--rds-chart-series-12)',
] as const;

/** Named chart colors used by area / stacked / radar demos. */
export const CHART_NAMED_VARS = {
  cyanBright: 'var(--rds-chart-named-cyan-bright)',
  purple: 'var(--rds-chart-named-purple)',
  mint: 'var(--rds-chart-named-mint)',
  lavender: 'var(--rds-chart-named-lavender)',
  sand: 'var(--rds-chart-named-sand)',
  greenSoft: 'var(--rds-chart-named-green-soft)',
  blueBright: 'var(--rds-chart-named-blue-bright)',
  blueSolid: 'var(--rds-chart-named-blue-solid)',
} as const;

/** Resolved series colors for Chart.js (requires DOM / injected tokens). */
export function chartSeriesColors(count = CHART_SERIES_VARS.length): string[] {
  return CHART_SERIES_VARS.slice(0, count).map((v) => {
    const match = v.match(/var\((--[\w-]+)\)/);
    return match ? getCSSVar(match[1], v) : v;
  });
}

/**
 * Returns the current theme's grid line color for chart axes.
 */
function chartGridColor(): string {
  return isDarkMode()
    ? getCSSVar('--rds-comp-chart-grid-color-dark', getCSSVar('--rds-divider'))
    : getCSSVar('--rds-comp-chart-grid-color-light', getCSSVar('--rds-divider'));
}

/**
 * Returns the current theme's tooltip background color.
 */
function chartTooltipBg(): string {
  return getCSSVar('--rds-background-paper', 'var(--mui-palette-background-paper, Canvas)');
}

/**
 * Returns the current theme's tooltip text color.
 */
function chartTooltipTextColor(): string {
  return getCSSVar('--rds-text-primary', 'var(--mui-palette-text-primary, currentColor)');
}

export function chartFont(
  weight: 'regular' | 'medium' | 'bold',
  size: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
): string {
  const weightMap: Record<string, string> = {
    regular: '--rds-font-weight-regular',
    medium: '--rds-font-weight-medium',
    bold: '--rds-font-weight-bold',
  };

  const sizeMap: Record<string, string> = {
    xs: '--rds-font-size-xs',
    sm: '--rds-font-size-sm',
    md: '--rds-font-size-md',
    lg: '--rds-font-size-lg',
    xl: '--rds-font-size-xl',
    '2xl': '--rds-font-size-2xl',
  };

  const weightVal = getCSSVar(weightMap[weight] || '--rds-font-weight-regular');
  const sizeVal = getCSSVar(sizeMap[size] || '--rds-font-size-md');
  const family = getCSSVar('--rds-font-family-base', 'var(--rds-font-family, sans-serif)');

  return `${weightVal} ${sizeVal} ${family}`;
}

/** Options for {@link createCenterTextPlugin}. */
export interface CenterTextPluginOptions {
  /** Chart.js plugin id. */
  id: string;
  /** Large text, drawn in the theme's text colour. */
  title: string;
  /** Smaller text, drawn in the theme's muted colour. */
  subTitle: string;
  /** Baseline y of the title, from the chart area. */
  titleY: (area: ChartArea) => number;
  /** Baseline y of the subtitle, from the chart area. */
  subTitleY: (area: ChartArea) => number;
  /** Font size of the subtitle. Default `'lg'`. */
  subTitleSize?: Parameters<typeof chartFont>[1];
  /** Line join left on the context after drawing. */
  lineJoin?: CanvasLineJoin;
}

/** Inline plugin that draws a title and a muted subtitle centred in the chart (doughnut, gauge). */
export function createCenterTextPlugin<TType extends ChartType = ChartType>({
  id,
  title,
  subTitle,
  titleY,
  subTitleY,
  subTitleSize = 'lg',
  lineJoin,
}: CenterTextPluginOptions): Plugin<TType> {
  return {
    id,
    beforeDraw(chart) {
      const { ctx, chartArea } = chart;
      const x = chartArea.left + chartArea.width / 2;

      ctx.save();
      ctx.font = chartFont('bold', 'xl');
      ctx.textAlign = 'center';
      ctx.fillStyle = chartTextColor();
      ctx.fillText(title, x, titleY(chartArea));
      ctx.restore();

      ctx.save();
      ctx.font = chartFont('medium', subTitleSize);
      ctx.textAlign = 'center';
      ctx.fillStyle = chartMutedColor();
      ctx.fillText(subTitle, x, subTitleY(chartArea));
      ctx.restore();

      if (lineJoin) ctx.lineJoin = lineJoin;
    },
  };
}

/** Loose view of Chart.js options used internally while writing theme colours. */
type ChartScaleConfig = {
  grid?: { color?: string };
  ticks?: { color?: string; backdropColor?: string };
  border?: { color?: string };
  title?: { color?: string };
};

type ChartOptionsLike = {
  scales?: Record<string, ChartScaleConfig | undefined>;
  plugins?: {
    legend?: { labels?: { color?: string } };
    title?: { color?: string };
    tooltip?: {
      backgroundColor?: string;
      titleColor?: string;
      bodyColor?: string;
    };
  };
};

/**
 * Applies dark/light theme colors to a Chart.js options object in-place.
 *
 * Handles:
 *  - axis ticks, grid lines, borders, and titles (for x/y/r axes)
 *  - legend label color
 *  - chart title color
 *  - tooltip background / title / body colours (series swatches keep Chart.js defaults)
 *
 * Dataset colours are resolved separately by {@link resolveDatasetColors}.
 *
 * @param options  A Chart.js options object that the caller owns (clone consumer options first)
 * @param axes     Which axis keys to apply scale colors to (default: ['x', 'y'])
 */
export function applyChartThemeColors<TOptions extends object>(
  options: TOptions,
  axes: string[] = ['x', 'y']
): void {
  const chartOptions = options as ChartOptionsLike;
  const textColor   = chartTextColor();
  const gridColor   = chartGridColor();
  const tooltipBg   = chartTooltipBg();
  const tooltipText = chartTooltipTextColor();

  if (axes.length > 0) {
    if (!chartOptions.scales) chartOptions.scales = {};
    const scales = chartOptions.scales;
    axes.forEach(axis => {
      if (!scales[axis]) scales[axis] = {};
      if (!scales[axis].grid)   scales[axis].grid   = {};
      if (!scales[axis].ticks)  scales[axis].ticks  = {};
      if (!scales[axis].border) scales[axis].border = {};
      if (!scales[axis].title)  scales[axis].title  = {};

      scales[axis].grid.color   = gridColor;
      scales[axis].ticks.color  = textColor;
      scales[axis].border.color = textColor;
      scales[axis].title.color  = textColor;
      if (axis === 'r') scales[axis].ticks.backdropColor ??= 'transparent';
    });
  }

  if (!chartOptions.plugins) chartOptions.plugins = {};

  if (!chartOptions.plugins.legend)        chartOptions.plugins.legend        = {};
  if (!chartOptions.plugins.legend.labels) chartOptions.plugins.legend.labels = {};
  chartOptions.plugins.legend.labels.color = textColor;

  if (!chartOptions.plugins.title) chartOptions.plugins.title = {};
  chartOptions.plugins.title.color = textColor;

  if (!chartOptions.plugins.tooltip) chartOptions.plugins.tooltip = {};
  chartOptions.plugins.tooltip.backgroundColor = tooltipBg;
  chartOptions.plugins.tooltip.titleColor      = tooltipText;
  chartOptions.plugins.tooltip.bodyColor       = tooltipText;
}

/**
 * Returns new dataset objects with `var(--rds-…)` colours in `backgroundColor` / `borderColor`
 * resolved for the current theme. The consumer's datasets are never mutated, so the original
 * `var()` strings are still there to re-resolve after a light/dark switch.
 */
export function resolveDatasetColors<T>(datasets: T[]): T[] {
  return datasets.map((dataset) => {
    const { backgroundColor, borderColor } = dataset as { backgroundColor?: unknown; borderColor?: unknown };
    return {
      ...dataset,
      ...(backgroundColor ? { backgroundColor: resolveColorValue(backgroundColor) } : {}),
      ...(borderColor ? { borderColor: resolveColorValue(borderColor) } : {}),
    };
  });
}

/**
 * Resolves CSS variable references in color values.
 * Handles both single color strings and arrays of color strings.
 * 
 * @param colorValue A color string with possible CSS var() syntax or array of such strings
 * @returns The resolved color value(s)
 */
function resolveColorValue(colorValue: unknown): unknown {
  if (Array.isArray(colorValue)) {
    return colorValue.map((color) => resolveColorValue(color));
  }
  
  if (typeof colorValue === 'string' && colorValue.includes('var(')) {
    const varMatch = colorValue.match(/var\(([^,)]+)(?:,\s*([^)]+))?\)/);
    if (varMatch) {
      const varName = varMatch[1].trim();
      const fallback = varMatch[2] ? varMatch[2].trim() : '';
      return getCSSVar(varName, fallback);
    }
  }
  
  return colorValue;
}

export {
  buildChartDataTableProps,
  chartAccessibleDescribedBy,
  formatChartDataCell,
  hasChartAccessibleTableData,
  renderChartDataAlternative,
  ChartAccessibleAlternative,
} from './chart-accessible-alternative';
export type {
  BuildChartDataTablePropsInput,
  ChartAccessibleAlternativeProps,
  ChartAccessibleDataset,
  ChartDataTableProps,
  RenderChartDataAlternativeInput,
} from './chart-accessible-alternative';

export function resolveChartLabel(
  component: string,
  ariaLabel: string | undefined,
  chartLabel: string | undefined,
  fallback: string,
): string {
  if (chartLabel !== undefined) warnDeprecatedProp(component, 'chartLabel', '`ariaLabel`');
  return ariaLabel ?? chartLabel ?? fallback;
}

/**
 * Shared fallback for charts with no datasets, so `resolveChartData` returns the same reference
 * on every render. Deliberately not frozen: Chart.js attaches array listeners to `data.datasets`.
 */
const EMPTY_DATASETS: unknown[] = [];

export function resolveChartData<L, D extends unknown[]>(
  component: string,
  data: { labels?: L; datasets: D } | undefined,
  labels: L | undefined,
  dataSets: D | undefined,
  warn = true,
): { labels: L | undefined; datasets: D } {
  if (warn && labels !== undefined) warnDeprecatedProp(component, 'labels', '`data`');
  if (warn && dataSets !== undefined) warnDeprecatedProp(component, 'dataSets', '`data`');
  return {
    labels: data?.labels ?? labels,
    datasets: data?.datasets ?? dataSets ?? (EMPTY_DATASETS as D),
  };
}

const MAX_EQUAL_DEPTH = 32;

function isPlainObject(value: object): boolean {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isDeepEqualAt(a: unknown, b: unknown, depth: number): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (depth > MAX_EQUAL_DEPTH) return false;

  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!isDeepEqualAt(a[i], b[i], depth + 1)) return false;
    }
    return true;
  }
  if (Array.isArray(b)) return false;

  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }

  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || a.constructor !== b.constructor) return false;
    if (a instanceof DataView) return false;
    const x = a as unknown as ArrayLike<number | bigint>;
    const y = b as unknown as ArrayLike<number | bigint>;
    if (x.length !== y.length) return false;
    for (let i = 0; i < x.length; i += 1) {
      if (!Object.is(x[i], y[i])) return false;
    }
    return true;
  }

  // Class instances (DOM nodes, gradients, Chart.js helpers…) are compared by reference only.
  if (!isPlainObject(a) || !isPlainObject(b)) return false;

  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  for (const key of aKeys) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!isDeepEqualAt((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], depth + 1)) {
      return false;
    }
  }
  return true;
}

/**
 * Structural equality for chart props (options, labels, datasets). Plain objects, arrays, typed
 * arrays and dates are compared by value; functions and class instances by reference.
 */
export function isChartDeepEqual(a: unknown, b: unknown): boolean {
  return isDeepEqualAt(a, b, 0);
}

export function applyCanvasSize(
  canvas: HTMLCanvasElement,
  height?: string | number,
  width?: string | number,
) {
  const css = (value: string | number) => (typeof value === 'number' ? `${value}px` : value);
  if (height !== undefined) canvas.style.height = css(height);
  if (width !== undefined) canvas.style.width = css(width);
}
