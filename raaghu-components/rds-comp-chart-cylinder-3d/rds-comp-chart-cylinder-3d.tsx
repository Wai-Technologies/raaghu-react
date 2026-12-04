import { useId, useMemo, type Ref } from "react";
import clsx from "clsx";
import {
  Chart,
  type ChartData,
  type ChartOptions,
  type ChartDataset,
  type Plugin,
} from "chart.js";
import RdsBox, { type RdsBoxProps } from "../../raaghu-elements/rds-box/rds-box";
import { registerBarChart } from "../chart-js-register";
import {
  applyCanvasSize,
  getCSSVar,
  resolveChartData,
  resolveChartLabel,
} from "../chart-utils";
import {
  ChartAccessibleAlternative,
  chartAccessibleDescribedBy,
} from "../chart-accessible-alternative";
import { useChart } from "../use-chart";
import {
  createCylinder3dPlugin,
  type Cylinder3dViewOptions,
} from "./chart-cylinder-3d-plugin";
import "./rds-comp-chart-cylinder-3d.scss";

export type { Cylinder3dViewOptions };
export { createCylinder3dPlugin };

registerBarChart();

/** Props for {@link RdsCompCylinder3dChart}. */
export interface RdsCompCylinder3dChartProps
  extends Omit<RdsBoxProps, "id" | "children"> {
  /** Chart.js data (labels and datasets). Takes precedence over `labels` and `dataSets`. */
  data?: ChartData<"bar">;
  /** @deprecated Use `data.labels` instead. */
  labels?: string[];
  /** Chart.js options (never mutated). `responsive` and `maintainAspectRatio` default to `true` / `false`. */
  options: ChartOptions<"bar">;
  /** @deprecated Use `data.datasets` instead. */
  dataSets?: ChartDataset<"bar">[];
  /** Extra Chart.js plugins merged after the built-in cylinder renderer. */
  plugins?: Plugin<"bar">[];
  /** Id of the canvas element. */
  id: string;
  /** Plot height (number = px). Defaults to the cylinder token height. */
  height?: string | number;
  /** Plot width (number = px). */
  width?: string | number;
  /** Accessible label of the chart. */
  ariaLabel?: string;
  /** Optional visible summary; chart data is also exposed in a screen-reader table. */
  description?: string;
  /** @deprecated Use `ariaLabel` instead. */
  chartLabel?: string;
  /**
   * Highcharts-compatible 3D view (`alpha` / `beta` / `depth` / `viewDistance`).
   * @default { enabled: true, alpha: 15, beta: 15, depth: 50, viewDistance: 25 }
   */
  options3d?: Cylinder3dViewOptions;
  /** Ref forwarded to the root {@link RdsBox}. */
  ref?: Ref<HTMLDivElement>;
}

const resolvePlotHeight = (height?: string | number): string => {
  if (height != null) {
    return typeof height === "number" ? `${height}px` : String(height);
  }
  return "var(--rds-comp-chart-cylinder-3d-height)";
};

const isDefaultCylinderHeight = (height?: string | number): boolean =>
  height == null || height === "var(--rds-comp-chart-cylinder-3d-height)";

const applyCylinderCanvasSizing = (
  chart: Chart,
  height?: string | number,
  width?: string | number,
) => {
  const plot = chart.canvas.parentElement as HTMLElement | null;
  if (plot?.classList.contains("rds-comp-chart-cylinder-3d__plot")) {
    // Leave height to SCSS (incl. mobile media query) when using the token default.
    plot.style.height = isDefaultCylinderHeight(height)
      ? ""
      : resolvePlotHeight(height);
    plot.style.width =
      width != null
        ? typeof width === "number"
          ? `${width}px`
          : String(width)
        : "100%";
  }
  chart.canvas.style.display = "block";
  chart.canvas.style.width = "100%";
  chart.canvas.style.height = "100%";
  chart.canvas.style.maxWidth = "100%";
  applyCanvasSize(chart.canvas, undefined, width);
};

/**
 * Vertical column chart rendered as shaded 3D cylinders (Highcharts cylinder look)
 * on top of Chart.js scales, tooltips, and accessibility helpers.
 */
const RdsCompCylinder3dChart = ({
  data,
  labels,
  options,
  dataSets,
  plugins,
  id,
  height,
  width,
  ariaLabel,
  description,
  chartLabel,
  options3d,
  className,
  ref,
  sx,
  ...rest
}: RdsCompCylinder3dChartProps) => {
  const accessibleAltId = useId();
  const resolved = resolveChartData("RdsCompCylinder3dChart", data, labels, dataSets);
  const describedBy = chartAccessibleDescribedBy(
    accessibleAltId,
    description,
    resolved.labels,
    resolved.datasets,
  );

  const cylinderPlugin = useMemo(
    () =>
      createCylinder3dPlugin({
        enabled: options3d?.enabled !== false,
        alpha: options3d?.alpha ?? 15,
        beta: options3d?.beta ?? 15,
        depth: options3d?.depth ?? 50,
        viewDistance: options3d?.viewDistance ?? 25,
      }),
    [
      options3d?.enabled,
      options3d?.alpha,
      options3d?.beta,
      options3d?.depth,
      options3d?.viewDistance,
    ],
  );

  const allPlugins = useMemo(
    () => [cylinderPlugin, ...(plugins ?? [])],
    [cylinderPlugin, plugins],
  );

  const chartOptions = useMemo<ChartOptions<"bar">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      ...options,
    }),
    [options],
  );

  const { canvasRef } = useChart(
    {
      type: "bar",
      labels: resolved.labels,
      datasets: resolved.datasets,
      options: chartOptions,
      plugins: allPlugins,
      /**
       * After theme apply: force RDS tooltip tokens so dark mode stays white
       * (`--rds-tooltip-bg` / `--rds-tooltip-color`), not paper gray.
       */
      overrides: (themed) => {
        const tooltipBg = getCSSVar("--rds-tooltip-bg");
        const tooltipFg = getCSSVar("--rds-tooltip-color");
        const tooltipBorder = getCSSVar("--rds-tooltip-border");
        return {
          ...themed,
          plugins: {
            ...themed.plugins,
            tooltip: {
              ...themed.plugins?.tooltip,
              backgroundColor: tooltipBg,
              titleColor: tooltipFg,
              bodyColor: tooltipFg,
              footerColor: tooltipFg,
              borderColor: tooltipBorder,
              borderWidth: 1,
            },
          },
        };
      },
      onCreate: (chart) => applyCylinderCanvasSizing(chart, height, width),
    },
    [chartOptions, resolved.labels, resolved.datasets, allPlugins, height, width],
  );

  const plotWidth =
    width != null
      ? typeof width === "number"
        ? `${width}px`
        : String(width)
      : "100%";
  const plotHeightSx = isDefaultCylinderHeight(height)
    ? undefined
    : { height: resolvePlotHeight(height) };

  return (
    <RdsBox
      {...rest}
      ref={ref}
      display="flex"
      flexDirection="column"
      justifyContent="flex-start"
      alignItems="stretch"
      position="relative"
      width="100%"
      minWidth={0}
      className={clsx("rds-comp-chart-cylinder-3d", className)}
      sx={sx}
    >
      <RdsBox
        className="rds-comp-chart-cylinder-3d__plot"
        position="relative"
        width={plotWidth}
        maxWidth="100%"
        minWidth={0}
        flex="0 0 auto"
        sx={plotHeightSx}
      >
        <canvas
          data-testid={id}
          id={id}
          ref={canvasRef}
          role="img"
          aria-label={resolveChartLabel(
            "RdsCompCylinder3dChart",
            ariaLabel,
            chartLabel,
            "3D cylinder chart",
          )}
          aria-describedby={describedBy}
        />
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

RdsCompCylinder3dChart.displayName = "RdsCompCylinder3dChart";
export default RdsCompCylinder3dChart;
