import { useEffect, useRef, useSyncExternalStore, type DependencyList } from 'react';
import { isDarkMode } from '../raaghu-react-themes/src/provider/theme-utils';
import { typographyTokens } from '../raaghu-react-themes/tokens/design-tokens';
import { resolveSemanticPalette } from '../raaghu-react-themes/tokens/semantic-palette';

function chartSemantic() {
  return resolveSemanticPalette(isDarkMode() ? 'dark' : 'light');
}

function getChartThemeMode(): string {
  if (typeof document === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme') || 'light';
  const hasDarkClass =
    document.documentElement.classList.contains('theme-dark') ||
    document.documentElement.classList.contains('rds-theme--dark') ||
    document.body?.classList.contains('theme-dark') ||
    document.body?.classList.contains('dark-theme');
  return hasDarkClass ? 'dark' : attr;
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

/** Deep-clones Chart.js options to avoid mutating caller-provided objects. */
export function cloneChartOptions<T>(options: T): T {
  const clone = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(clone);
    if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]));
    }
    return value;
  };
  return clone(options || {}) as T;
}

/**
 * Returns chart data whose dataset objects are shallow copies of the caller's,
 * so theming (which resolves CSS-variable colours in place) never mutates props.
 */
export function copyChartData<L, D extends object>(
  labels: L,
  datasets: readonly D[] | undefined
): { labels: L; datasets: D[] } {
  return {
    labels,
    datasets: (datasets || []).map((dataset) => ({ ...dataset })),
  };
}

/**
 * Attaches chart data to options when callers have not already done so.
 * Dataset objects are copied first so the caller's data is never mutated.
 * Returns the (copied) data object that should be handed to Chart.js.
 */
export function attachChartData<T extends { labels?: unknown; datasets?: readonly object[] }>(
  chartOptions: { data?: unknown },
  chartData: T
): T {
  const safeData = {
    ...chartData,
    datasets: (chartData.datasets || []).map((dataset) => ({ ...dataset })),
  } as T;
  if (!chartOptions.data) {
    chartOptions.data = safeData;
  }
  return safeData;
}

/** Minimal surface of a Chart.js instance used by {@link useChartInstance}. */
export interface ChartInstanceLike {
  data: unknown;
  options: unknown;
  update: (mode?: 'none') => void;
  destroy: () => void;
}

export interface ChartBuildResult {
  data: unknown;
  options: unknown;
}

/**
 * Owns the lifecycle of a Chart.js instance:
 *  - creates the chart once (and again only when `createDeps` change, e.g. `id`
 *    or the chart type),
 *  - on later changes to `updateDeps` (data, options, theme) assigns the newly
 *    built `data`/`options` and calls `chart.update('none')` instead of
 *    destroying and recreating the chart,
 *  - destroys the chart on unmount.
 *
 * `build` is called for both creation and updates and must return fresh
 * (non-shared) data/options objects. `create` constructs the Chart.js instance.
 * `afterRender` runs after creation and after each update (e.g. canvas sizing).
 */
export function useChartInstance<C extends ChartInstanceLike, B extends ChartBuildResult>(
  canvasRef: { current: HTMLCanvasElement | null },
  build: () => B,
  create: (ctx: CanvasRenderingContext2D, built: B, canvas: HTMLCanvasElement) => C,
  createDeps: DependencyList,
  updateDeps: DependencyList,
  afterRender?: (chart: C) => void
): { current: C | null } {
  const chartRef = useRef<C | null>(null);
  const justCreatedRef = useRef(false);
  const latestRef = useRef({ build, create, afterRender });

  // Keep the latest callbacks; declared first so it runs before the effects below.
  useEffect(() => {
    latestRef.current = { build, create, afterRender };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;

    const { build: buildConfig, create: createChart, afterRender: after } = latestRef.current;
    const chart = createChart(ctx, buildConfig(), canvas);
    chartRef.current = chart;
    justCreatedRef.current = true;
    after?.(chart);

    return () => {
      chart.destroy();
      if (chartRef.current === chart) chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, createDeps);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    if (justCreatedRef.current) {
      // The chart was just created from the current props; nothing to update.
      justCreatedRef.current = false;
      return;
    }
    const { build: buildConfig, afterRender: after } = latestRef.current;
    const built = buildConfig();
    const target = chart as ChartInstanceLike;
    target.data = built.data;
    target.options = built.options;
    target.update('none');
    after?.(chart);
    // createDeps are included so this effect always runs after a (re)creation
    // and clears the "just created" flag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...createDeps, ...updateDeps]);

  return chartRef;
}

export function getCSSVar(property: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(property)
    .trim();
  return value || fallback;
}

export function chartTextColor(): string {
  return getCSSVar('--rds-text-primary', chartSemantic().text.primary);
}

export function chartMutedColor(): string {
  return getCSSVar('--rds-text-secondary', chartSemantic().text.secondary);
}

/**
 * Returns the current theme's grid line color for chart axes.
 */
function chartGridColor(): string {
  return isDarkMode()
    ? getCSSVar('--rds-comp-chart-grid-color-dark', 'rgba(255,255,255,0.28)')
    : getCSSVar('--rds-comp-chart-grid-color-light', 'rgba(0,0,0,0.12)');
}

/**
 * Returns the current theme's tooltip background color.
 */
function chartTooltipBg(): string {
  return getCSSVar('--rds-background-paper', chartSemantic().background.paper);
}

/**
 * Returns the current theme's tooltip text color.
 */
function chartTooltipTextColor(): string {
  return getCSSVar('--rds-text-primary', chartSemantic().text.primary);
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

  const weightVal = getCSSVar(weightMap[weight] || '--rds-font-weight-regular', '400');
  const sizeVal = getCSSVar(sizeMap[size] || '--rds-font-size-md', typographyTokens.fontSize.sm);
  const family = getCSSVar('--rds-font-family-base', 'Poppins');

  return `${weightVal} ${sizeVal} ${family}`;
}

/** Minimal mutable shape expected by {@link applyChartThemeColors}. */
interface ChartOptionsLike {
  scales?: Record<string, {
    grid?: Record<string, unknown>;
    ticks?: Record<string, unknown>;
    border?: Record<string, unknown>;
    title?: Record<string, unknown>;
  }>;
  data?: {
    datasets?: Array<{
      backgroundColor?: string | string[];
      borderColor?: string | string[];
    }>;
  };
  plugins?: {
    legend?: { labels?: Record<string, unknown> };
    title?: Record<string, unknown>;
    tooltip?: {
      backgroundColor?: string;
      titleColor?: string;
      bodyColor?: string;
      labelColor?: () => { borderColor: string; backgroundColor: string };
    };
  };
}

/**
 * Applies dark/light theme colors to a Chart.js options object in-place.
 *
 * Handles:
 *  - axis ticks, grid lines, borders, and titles (for x/y/r axes)
 *  - legend label color
 *  - chart title color
 *  - tooltip title/body/label colors
 *  - dataset colors (resolves CSS variables in backgroundColor and borderColor)
 *
 * @param chartOptions  A mutable Chart.js options object (already deep-cloned)
 * @param axes          Which axis keys to apply scale colors to (default: ['x', 'y'])
 */
export function applyChartThemeColors(
  chartOptions: ChartOptionsLike,
  axes: string[] = ['x', 'y']
): void {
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
    });
  }

  if (chartOptions.data && chartOptions.data.datasets && Array.isArray(chartOptions.data.datasets)) {
    chartOptions.data.datasets.forEach((dataset) => {
      if (dataset.backgroundColor) {
        dataset.backgroundColor = resolveColorValue(dataset.backgroundColor);
      }
      if (dataset.borderColor) {
        dataset.borderColor = resolveColorValue(dataset.borderColor);
      }
    });
  }

  if (!chartOptions.plugins) chartOptions.plugins = {};

  if (!chartOptions.plugins.legend)        chartOptions.plugins.legend        = {};
  if (!chartOptions.plugins.legend.labels) chartOptions.plugins.legend.labels = {};
  chartOptions.plugins.legend.labels.color = textColor;

  if (!chartOptions.plugins.title) chartOptions.plugins.title = {};
  chartOptions.plugins.title.color = textColor;

  if (chartOptions.plugins.tooltip) {
    chartOptions.plugins.tooltip.backgroundColor = tooltipBg;
    chartOptions.plugins.tooltip.titleColor      = tooltipText;
    chartOptions.plugins.tooltip.bodyColor       = tooltipText;
    chartOptions.plugins.tooltip.labelColor      = () => ({
      borderColor:     textColor,
      backgroundColor: textColor,
    });
  }
}

/**
 * Resolves CSS variable references in color values.
 * Handles both single color strings and arrays of color strings.
 * 
 * @param colorValue A color string with possible CSS var() syntax or array of such strings
 * @returns The resolved color value(s)
 */
function resolveColorValue(colorValue: string | string[]): string | string[] {
  if (Array.isArray(colorValue)) {
    return colorValue.map(color => resolveColorValue(color) as string);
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
