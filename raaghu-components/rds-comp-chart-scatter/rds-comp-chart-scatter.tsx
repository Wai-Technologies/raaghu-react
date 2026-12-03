import React, { useRef } from "react";
import Box from "@mui/material/Box";
import Chart, { ChartConfiguration } from "chart.js/auto";
import {
  applyChartThemeColors,
  attachChartData,
  cloneChartOptions,
  useChartInstance,
  useChartThemeMode,
} from "../chart-utils";
import "./rds-comp-chart-scatter.scss";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";

export type ScatterChartType = "scatter" | "bar" | "line";

const VALID_CHART_TYPES: ScatterChartType[] = ["scatter", "bar", "line"];

function resolveDatasetColor(
  color: string | string[] | undefined,
  fallback: string
): string {
  if (Array.isArray(color)) {
    return color[0] ?? fallback;
  }
  return color ?? fallback;
}

function normalizeScatterDataset(
  dataset: NonNullable<ChartConfiguration["data"]["datasets"]>[number],
  chartType: ScatterChartType
) {
  const normalized = {
    ...dataset,
    type: chartType,
  };

  if (chartType !== "line") {
    return normalized;
  }

  const lineColor = resolveDatasetColor(
    (dataset.borderColor ?? dataset.backgroundColor) as string | string[] | undefined,
    "rgb(255, 99, 132)"
  );

  return {
    ...normalized,
    showLine: true,
    fill: false,
    borderColor: lineColor,
    borderWidth: dataset.borderWidth ?? 2,
    pointBackgroundColor: resolveDatasetColor(
      ((dataset as any).pointBackgroundColor ?? dataset.backgroundColor) as string | string[] | undefined,
      lineColor
    ),
    pointBorderColor: resolveDatasetColor(
      ((dataset as any).pointBorderColor ?? dataset.backgroundColor) as string | string[] | undefined,
      lineColor
    ),
  };
}

export function resolveScatterChartType(
  chartType?: string
): ScatterChartType {
  if (
    chartType &&
    VALID_CHART_TYPES.includes(chartType as ScatterChartType)
  ) {
    return chartType as ScatterChartType;
  }
  return "scatter";
}

export interface RdsCompScatterChartProps extends RdsStylingProps {
  labels: any[];
  options: ChartConfiguration["options"];
  dataSets: ChartConfiguration["data"]["datasets"];
  id: string;
  chartLabel?: string;
  chartType?: ScatterChartType;
}

const RdsCompScatterChart = React.forwardRef<HTMLDivElement, RdsCompScatterChartProps>(function RdsCompScatterChart({
  id,
  labels,
  options,
  dataSets,
  chartLabel,
  chartType,
  className,
  sx,
  style,
}, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeMode = useChartThemeMode();
  const resolvedChartType = resolveScatterChartType(chartType);

  useChartInstance(
    canvasRef,
    () => {
      const chartOptions = cloneChartOptions(options);
      const chartData = attachChartData(chartOptions as { data?: unknown }, {
        labels,
        datasets: dataSets.map((dataset) =>
          normalizeScatterDataset(dataset, resolvedChartType)
        ),
      });
      applyChartThemeColors(chartOptions as any);
      return { data: chartData as any, options: chartOptions };
    },
    (ctx, built) =>
      new Chart(ctx, {
        type: resolvedChartType,
        data: built.data,
        options: built.options,
      }),
    // The chart type cannot be changed in place, so it recreates the chart.
    [id, resolvedChartType],
    [labels, options, dataSets, themeMode]
  );

  return (
    <Box ref={ref} className={joinClassNames("rds-comp-chart-scatter", className)} sx={sx} style={style}>
      <canvas
        id={id}
        ref={canvasRef}
        role="img"
        aria-label={chartLabel ?? "Scatter chart"}
      />
    </Box>
  );
});

RdsCompScatterChart.displayName = "RdsCompScatterChart";
export default RdsCompScatterChart;
