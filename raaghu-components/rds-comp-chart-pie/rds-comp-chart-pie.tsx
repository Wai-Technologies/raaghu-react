import React, { useRef } from "react";
import Chart, { ChartConfiguration } from "chart.js/auto";
import {
  applyChartThemeColors,
  cloneChartOptions,
  copyChartData,
  useChartInstance,
  useChartThemeMode,
} from "../chart-utils";
import Box from "@mui/material/Box";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";
import "./rds-comp-chart-pie.scss";

export interface RdsCompPieProps extends RdsStylingProps {
  labels: string[];
  options: ChartConfiguration['options'];
  dataSets: ChartConfiguration['data']['datasets'];
  radius: number;
  id: string;
  chartLabel?: string;
}

const RdsCompPieChart = React.forwardRef<HTMLDivElement, RdsCompPieProps>(function RdsCompPieChart(props, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const themeMode = useChartThemeMode();

  useChartInstance(
    canvasRef,
    () => {
      const chartOptions = cloneChartOptions(props.options || {}) as any;
      const chartData = copyChartData(props.labels, props.dataSets);
      if (!chartOptions.data) {
          chartOptions.data = chartData;
      }
      applyChartThemeColors(chartOptions, []);
      return {
        data: chartData,
        options: props.radius !== undefined ? { ...chartOptions, radius: props.radius } : chartOptions,
      };
    },
    (ctx, built, canvasElm) => {
      Chart.getChart(canvasElm)?.destroy();
      return new Chart(ctx, { type: "pie", data: built.data, options: built.options });
    },
    [props.id],
    [props.labels, props.options, props.dataSets, props.radius, themeMode]
  );

  return (
    <Box ref={ref} className={joinClassNames("rds-comp-chart-pie", props.className)} sx={props.sx} style={props.style}>
      <div className="chart-container">
        <canvas id={props.id} ref={canvasRef} role="img" aria-label={props.chartLabel ?? 'Pie chart'} />
      </div>
    </Box>
  );
});
RdsCompPieChart.displayName = 'RdsCompPieChart';
export default RdsCompPieChart;
