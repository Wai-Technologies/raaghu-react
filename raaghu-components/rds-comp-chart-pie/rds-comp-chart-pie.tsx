import { useId, type HTMLAttributes, type Ref } from "react";
import clsx from "clsx";
import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ChartData, ChartOptions, ChartDataset } from "chart.js";
import { registerPieChart } from "../chart-shared/chart-js-register";

registerPieChart();
import { applyCanvasSize, resolveChartData, resolveChartLabel } from "../chart-shared/chart-utils";
import { ChartAccessibleAlternative, chartAccessibleDescribedBy } from "../chart-shared/chart-accessible-alternative";
import { useChart } from "../chart-shared/use-chart";
import { warnDeprecatedProp } from "../../raaghu-elements/shared/utils/deprecation";
import "./rds-comp-chart-pie.scss";

/** Props for {@link RdsCompPieChart}. */
export interface RdsCompPieProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "id" | "children"> {
  /** Chart.js data (labels and datasets). Takes precedence over `labels` and `dataSets`. */
  data?: ChartData<"pie">;
  /** @deprecated Use `data.labels` instead. */
  labels?: string[];
  /** Chart.js options (never mutated). */
  options: ChartOptions<"pie">;
  /** @deprecated Use `data.datasets` instead. */
  dataSets?: ChartDataset<"pie">[];
  /**
   * Chart.js pie radius. When set, it overrides `options.radius`.
   * @deprecated Use `options.radius` instead.
   */
  radius?: number;
  /** Id of the canvas element. */
  id: string;
  /** Canvas height (number = px). */
  height?: string | number;
  /** Canvas width (number = px). */
  width?: string | number;
  /** Accessible label of the chart. Default "Pie chart". */
  ariaLabel?: string;
  /** Optional visible summary; chart data is also exposed in a screen-reader table. */
  description?: string;
  /** @deprecated Use `ariaLabel` instead. */
  chartLabel?: string;
  /** Ref forwarded to the root `<div>`. */
  ref?: Ref<HTMLDivElement>;
  /** MUI system styles applied to the chart root element. */
  sx?: SxProps<Theme>;
}

const RdsCompPieChart = ({
  data,
  labels,
  options,
  dataSets,
  radius,
  id,
  height,
  width,
  ariaLabel,
  description,
  chartLabel,
  className,
  ref,
  sx,
  ...rest
}: RdsCompPieProps) => {
  const accessibleAltId = useId();
  if (radius !== undefined) warnDeprecatedProp("RdsCompPieChart", "radius", "`options.radius`");
  const resolved = resolveChartData("RdsCompPieChart", data, labels, dataSets);
  const describedBy = chartAccessibleDescribedBy(
    accessibleAltId,
    description,
    resolved.labels,
    resolved.datasets,
  );

  const pieRadius = radius ?? options?.radius;
  const fitRadius =
    typeof pieRadius === "number" && (height !== undefined || width !== undefined)
      ? ({ chart }: { chart: { chartArea?: { width: number; height: number } } }) =>
          chart.chartArea
            ? Math.min(pieRadius, Math.max(0, Math.min(chart.chartArea.width, chart.chartArea.height) / 2))
            : pieRadius
      : radius;

  const { canvasRef } = useChart(
    {
      type: "pie",
      labels: resolved.labels,
      datasets: resolved.datasets,
      options,
      themeAxes: [],
      overrides: fitRadius !== undefined ? ({ radius: fitRadius } as ChartOptions<"pie">) : undefined,
      onCreate: (chart) => applyCanvasSize(chart.canvas, height, width),
    },
    [resolved.labels, options, resolved.datasets, radius, id, height, width]
  );

  return (
    <Box {...rest} ref={ref} className={clsx("rds-comp-chart-pie", className)} sx={sx}>
      <div className="chart-container">
        <canvas
          id={id}
          ref={canvasRef}
          role="img"
          aria-label={resolveChartLabel("RdsCompPieChart", ariaLabel, chartLabel, "Pie chart")}
          aria-describedby={describedBy}
        />
      </div>
      <ChartAccessibleAlternative
        summaryId={accessibleAltId}
        description={description}
        labels={resolved.labels}
        datasets={resolved.datasets}
      />
    </Box>
  );
};

RdsCompPieChart.displayName = "RdsCompPieChart";
export default RdsCompPieChart;
