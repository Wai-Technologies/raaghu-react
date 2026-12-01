import React, { useRef } from "react";
import Chart, { type ChartOptions, type ChartDataset } from "chart.js/auto";
import Box from "@mui/material/Box";
import type { RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";
import {
  applyChartThemeColors,
  attachChartData,
  cloneChartOptions,
  useChartInstance,
  useChartThemeMode,
} from "../chart-utils";
import "./rds-comp-chart-bubble.scss";

export interface RdsCompBubbleChartProps extends RdsStylingProps {
  id: string;
  labels: string[];
  options: ChartOptions<"bubble">;
  dataSets: ChartDataset<"bubble">[];
  chartLabel?: string;
}

const RdsCompBubbleChart = React.forwardRef<HTMLDivElement, RdsCompBubbleChartProps>(function RdsCompBubbleChart({
  id,
  labels,
  options,
  dataSets,
  chartLabel,
  className,
  sx,
  style,
}, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeMode = useChartThemeMode();

  useChartInstance(
    canvasRef,
    () => {
      const chartOptions = cloneChartOptions(options);
      const chartData = attachChartData(chartOptions as { data?: unknown }, { labels, datasets: dataSets });
      applyChartThemeColors(chartOptions as any);
      return { data: chartData, options: chartOptions };
    },
    (ctx, built) => new Chart(ctx, { type: "bubble", data: built.data, options: built.options }),
    [id],
    [labels, options, dataSets, themeMode]
  );

  return (
    <Box ref={ref} className={className} sx={sx} style={style}>
      <canvas
        data-testid={id}
        id={id}
        ref={canvasRef}
        width={300}
        height={300}
        role="img"
        aria-label={chartLabel ?? "Bubble chart"}
      />
    </Box>
  );
});

RdsCompBubbleChart.displayName = "RdsCompBubbleChart";
export default RdsCompBubbleChart;
