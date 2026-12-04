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

registerBarChart();
import { applyCanvasSize, resolveChartData, resolveChartLabel } from "../chart-utils";
import {
  ChartAccessibleAlternative,
  chartAccessibleDescribedBy,
} from "../chart-accessible-alternative";
import { useChart } from "../use-chart";
import {
  createBarChartExternalTooltip,
  type BarChartExternalTooltipOptions,
} from "./chart-bar-external-tooltip";
import "./rds-comp-chart-bar.scss";

/** Props for {@link RdsCompBarChart}. */
export interface RdsCompBarChartProps
  extends Omit<RdsBoxProps, "id" | "children"> {
  /** Chart.js data (labels and datasets). Takes precedence over `labels` and `dataSets`. */
  data?: ChartData<"bar">;
  /** @deprecated Use `data.labels` instead. */
  labels?: string[];
  /** Chart.js options (never mutated). `responsive` and `maintainAspectRatio` default to `true` / `false`. */
  options: ChartOptions<"bar">;
  /** @deprecated Use `data.datasets` instead. */
  dataSets?: ChartDataset<"bar">[];
  /** Optional Chart.js plugins (e.g. end value labels). */
  plugins?: Plugin<"bar">[];
  /** Id of the canvas element. */
  id: string;
  /** Canvas height (number = px). */
  height?: string | number;
  /** Canvas width (number = px). */
  width?: string | number;
  /** Accessible label of the chart. */
  ariaLabel?: string;
  /** Optional visible summary; chart data is also exposed in a screen-reader table. */
  description?: string;
  /** @deprecated Use `ariaLabel` instead. */
  chartLabel?: string;
  /**
   * When true, uses the Raaghu HTML accent tooltip instead of the default Chart.js tooltip.
   * Ignored if `options.plugins.tooltip.external` is already set.
   * @default false
   */
  customTooltip?: boolean;
  /** Suffix for custom tooltip values (e.g. `" million"`). */
  tooltipValueSuffix?: string;
  /** Extra options for {@link customTooltip}. */
  customTooltipOptions?: Omit<BarChartExternalTooltipOptions, "valueSuffix">;
  /**
   * Layout mode. `historic` uses the historic population demo shell
   * (stretch alignment, historic height tokens, summary styling).
   * @default 'default'
   */
  layout?: "default" | "historic";
  /** Ref forwarded to the root {@link RdsBox}. */
  ref?: Ref<HTMLDivElement>;
}

function withCustomTooltip(
  options: ChartOptions<"bar">,
  enabled: boolean,
  valueSuffix: string | undefined,
  extra: Omit<BarChartExternalTooltipOptions, "valueSuffix"> | undefined,
): ChartOptions<"bar"> {
  if (!enabled || options.plugins?.tooltip?.external) return options;
  return {
    ...options,
    plugins: {
      ...options.plugins,
      tooltip: {
        ...options.plugins?.tooltip,
        enabled: false,
        external: createBarChartExternalTooltip({ ...extra, valueSuffix }),
      },
    },
  };
}

const resolveBarPlotHeight = (
  id: RdsCompBarChartProps["id"],
  height?: string | number,
): string => {
  if (height != null) {
    return typeof height === "number" ? `${height}px` : String(height);
  }
  if (id === "barchart1") {
    return "var(--rds-comp-chart-bar-barchart1-height, 65vh)";
  }
  if (id === "histogram") {
    return "var(--rds-comp-chart-bar-histogram-size)";
  }
  return "var(--rds-comp-chart-bar-default-height, 76vh)";
};

/**
 * Size the fixed plot box (Chart.js parent). Never grow the canvas from its own
 * content — that feedback loop blew Historic up to ~13k px tall.
 */
const applyBarCanvasSizing = (
  chart: Chart,
  id: RdsCompBarChartProps["id"],
  height?: string | number,
  width?: string | number,
) => {
  const plot = chart.canvas.parentElement as HTMLElement | null;
  const plotHeight = resolveBarPlotHeight(id, height);
  if (plot?.classList.contains("rds-comp-chart-bar__plot")) {
    plot.style.height = plotHeight;
    if (id === "histogram" && height == null) {
      plot.style.width = "var(--rds-comp-chart-bar-histogram-size)";
    } else {
      plot.style.width = width != null
        ? typeof width === "number"
          ? `${width}px`
          : String(width)
        : "100%";
    }
  }
  chart.canvas.style.display = "block";
  chart.canvas.style.width = "100%";
  chart.canvas.style.height = "100%";
  chart.canvas.style.maxWidth = "100%";
  applyCanvasSize(chart.canvas, undefined, width);
};

const RdsCompBarChart = ({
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
  customTooltip = false,
  tooltipValueSuffix,
  customTooltipOptions,
  layout = "default",
  className,
  ref,
  sx,
  ...rest
}: RdsCompBarChartProps) => {
  const accessibleAltId = useId();
  const resolved = resolveChartData("RdsCompBarChart", data, labels, dataSets);
  const describedBy = chartAccessibleDescribedBy(
    accessibleAltId,
    description,
    resolved.labels,
    resolved.datasets,
  );
  const chartOptions = useMemo(
    () =>
      withCustomTooltip(
        { responsive: true, maintainAspectRatio: false, ...options },
        customTooltip,
        tooltipValueSuffix,
        customTooltipOptions,
      ),
    [options, customTooltip, tooltipValueSuffix, customTooltipOptions],
  );
  const { canvasRef } = useChart(
    {
      type: "bar",
      labels: resolved.labels,
      datasets: resolved.datasets,
      options: chartOptions,
      plugins,
      onCreate: (chart) => applyBarCanvasSizing(chart, id, height, width),
    },
    [chartOptions, resolved.labels, resolved.datasets, plugins, height, width, id]
  );

  const plotHeight = resolveBarPlotHeight(id, height);
  const plotWidth =
    width != null
      ? typeof width === "number"
        ? `${width}px`
        : String(width)
      : "100%";
  const isHistoric = layout === "historic";

  return (
    <RdsBox
      {...rest}
      ref={ref}
      display="flex"
      flexDirection="column"
      justifyContent={isHistoric ? "flex-start" : "center"}
      alignItems={isHistoric ? "stretch" : "center"}
      position="relative"
      width={isHistoric ? "100%" : undefined}
      className={clsx(
        "rds-comp-chart-bar",
        isHistoric && "rds-comp-chart-bar--historic",
        customTooltip && "rds-comp-chart-bar--custom-tooltip",
        className,
      )}
      sx={sx}
    >
      <RdsBox
        className="rds-comp-chart-bar__plot"
        position="relative"
        width={plotWidth}
        maxWidth="100%"
        flex="0 0 auto"
        sx={{ height: plotHeight }}
      >
        <canvas
          data-testid={id}
          id={id}
          ref={canvasRef}
          role="img"
          aria-label={resolveChartLabel("RdsCompBarChart", ariaLabel, chartLabel, "Bar chart")}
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

RdsCompBarChart.displayName = "RdsCompBarChart";
export default RdsCompBarChart;
export type { BarChartExternalTooltipOptions };
export { createBarChartExternalTooltip };
