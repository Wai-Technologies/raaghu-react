import { useId, type Ref } from "react";
import clsx from "clsx";
import {
  Chart,
  type ChartData,
  type ChartOptions,
  type ChartDataset,
  type Plugin,
} from "chart.js";
import RdsBox, { type RdsBoxProps } from "../../raaghu-elements/rds-box/rds-box";
import { registerBarChart } from "../chart-shared/chart-js-register";

registerBarChart();
import { resolveChartData, resolveChartLabel } from "../chart-shared/chart-utils";
import {
  ChartAccessibleAlternative,
  chartAccessibleDescribedBy,
} from "../chart-shared/chart-accessible-alternative";
import { useChart } from "../chart-shared/use-chart";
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
   * Layout mode. `historic` uses the historic population demo shell
   * (stretch alignment, historic height tokens, summary styling).
   * @default 'default'
   */
  layout?: "default" | "historic";
  /** Ref forwarded to the root {@link RdsBox}. */
  ref?: Ref<HTMLDivElement>;
}

const cssSize = (value: string | number): string =>
  typeof value === "number" ? `${value}px` : value;

const resolveBarPlotHeight = (id: string, height?: string | number): string => {
  if (height != null) return cssSize(height);
  if (id === "barchart1") return "var(--rds-comp-chart-bar-barchart1-height, 65vh)";
  if (id === "histogram") return "var(--rds-comp-chart-bar-histogram-size)";
  return "var(--rds-comp-chart-bar-default-height, 76vh)";
};

const resolveBarPlotWidth = (
  id: string,
  height?: string | number,
  width?: string | number,
): string => {
  if (id === "histogram" && height == null) return "var(--rds-comp-chart-bar-histogram-size)";
  return width != null ? cssSize(width) : "100%";
};

const applyBarCanvasSizing = (chart: Chart, plotHeight: string, plotWidth: string) => {
  const plot = chart.canvas.parentElement;
  if (plot?.classList.contains("rds-comp-chart-bar__plot")) {
    plot.style.height = plotHeight;
    plot.style.width = plotWidth;
  }
  chart.canvas.style.display = "block";
  chart.canvas.style.width = "100%";
  chart.canvas.style.height = "100%";
  chart.canvas.style.maxWidth = "100%";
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
  const plotHeight = resolveBarPlotHeight(id, height);
  const plotWidth = resolveBarPlotWidth(id, height, width);
  const { canvasRef } = useChart(
    {
      type: "bar",
      labels: resolved.labels,
      datasets: resolved.datasets,
      options: { responsive: true, maintainAspectRatio: false, ...options },
      plugins,
      onCreate: (chart) => applyBarCanvasSizing(chart, plotHeight, plotWidth),
    },
    [options, resolved.labels, resolved.datasets, plugins, plotHeight, plotWidth]
  );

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
