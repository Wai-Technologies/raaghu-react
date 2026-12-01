import React, { useRef } from "react";
import Chart, { type ChartOptions, type ChartDataset } from "chart.js/auto";
import Box from "@mui/material/Box";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";
import {
  applyChartThemeColors,
  attachChartData,
  chartTextColor,
  cloneChartOptions,
  useChartInstance,
  useChartThemeMode,
} from "../chart-utils";
import "./rds-comp-chart-radar.scss";

export interface RdsCompRadarProps extends RdsStylingProps {
  labels: string[];
  options: ChartOptions<"radar">;
  dataSets: ChartDataset<"radar">[];
  id: string;
  chartLabel?: string;
  radius?: number;
}

const getFontSizeFromVar = (varName: string, fallback = 12) => {
  try {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(varName)
      .trim();
    if (!value) return fallback;
    const parsed = parseInt(value.replace(/px$/, ""), 10);
    return Number.isNaN(parsed) ? fallback : parsed;
  } catch {
    return fallback;
  }
};

const getFontWeightFromVar = (varName: string, fallback: number | string = "500") => {
  try {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(varName)
      .trim();
    return value || fallback;
  } catch {
    return fallback;
  }
};

const RdsCompRadarChart = React.forwardRef<HTMLDivElement, RdsCompRadarProps>(function RdsCompRadarChart({
  labels,
  options,
  dataSets,
  id,
  chartLabel,
  radius,
  className,
  sx,
  style,
}, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeMode = useChartThemeMode();

  const buildRadarConfig = () => {
    const chartOptions = cloneChartOptions(options);
    const chartData = attachChartData(chartOptions as { data?: unknown }, { labels, datasets: dataSets });
    applyChartThemeColors(chartOptions as any, ["r"]);

    if (!chartOptions.scales) chartOptions.scales = {};
    if (!chartOptions.scales.r) chartOptions.scales.r = {};
    if (!chartOptions.scales.r.pointLabels) chartOptions.scales.r.pointLabels = {};
    chartOptions.scales.r.pointLabels.color = chartTextColor();

    const textColor = chartTextColor();

    const passedLegend = chartOptions?.plugins?.legend || {};
    const passedLabels = passedLegend.labels || {};

    return {
      data: chartData,
      options: {
        ...chartOptions,
        plugins: {
          ...((chartOptions && chartOptions.plugins) || {}),
          legend: {
            position: "top",
            align: "start",
            ...passedLegend,
            labels: {
              usePointStyle: true,
              pointStyle: "circle",
              boxWidth: 8,
              boxHeight: 8,
              padding: 20,
              ...passedLabels,
              pointStyleWidth: undefined,
              font: {
                size: getFontSizeFromVar("--rds-font-size-md", 12),
                weight: getFontWeightFromVar("--rds-font-weight-medium", "500") as any,
                family: "inherit",
                ...(typeof passedLabels.font === "object" && passedLabels.font !== null
                  ? passedLabels.font
                  : {}),
              },
              color: textColor,
            },
          },
        },
      } as ChartOptions<"radar">,
    };
  };

  useChartInstance(
    canvasRef,
    buildRadarConfig,
    (ctx, built) => new Chart(ctx, { type: "radar", data: built.data, options: built.options }),
    [id],
    [labels, options, dataSets, radius, themeMode],
    (radarCanvas) => {
      if (radarCanvas?.canvas) {
        if (radius) {
          radarCanvas.canvas.style.height = `${radius}px`;
        } else {
          radarCanvas.canvas.style.height = "";
          radarCanvas.canvas.style.width = "";
        }
      }
    }
  );

  return (
    <Box ref={ref} className={joinClassNames("rds-comp-chart-radar-container", className)} sx={sx} style={style}>
      <canvas
        id={id}
        ref={canvasRef}
        role="img"
        aria-label={chartLabel ?? "Radar chart"}
      />
    </Box>
  );
});

RdsCompRadarChart.displayName = "RdsCompRadarChart";
export default RdsCompRadarChart;
