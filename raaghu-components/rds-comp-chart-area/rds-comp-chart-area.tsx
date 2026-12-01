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
import "./rds-comp-chart-area.scss";

export interface lineprops extends RdsStylingProps {
    labels: string[];
    options: ChartConfiguration['options'];
    dataSets: ChartConfiguration['data']['datasets'];
    id: string;
    isGradient: boolean;
    chartLabel?: string;
}

const RdsCompAreaChart = React.forwardRef<HTMLDivElement, lineprops>(function RdsCompAreaChart(props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const themeMode = useChartThemeMode();

    useChartInstance(
        canvasRef,
        () => {
            const chartOptions = cloneChartOptions(props.options || {}) as any;
            // Dataset objects are always copied so theming never mutates caller props.
            const chartData = copyChartData(props.labels, props.dataSets);
            if (!chartOptions.data) {
                chartOptions.data = chartData;
            }
            applyChartThemeColors(chartOptions);
            return { data: chartData as any, options: chartOptions };
        },
        (ctx, built) => new Chart(ctx, { type: "line", data: built.data, options: built.options }),
        [props.id],
        [props.labels, props.dataSets, props.options, props.isGradient, themeMode],
        (AreaCanvas) => {
            AreaCanvas.canvas.style.height = "76vh";
            AreaCanvas.canvas.style.width = "100vh";
        }
    );

    return (
        <Box ref={ref} className={joinClassNames("rds-comp-chart-area", props.className)} sx={props.sx} style={props.style}>
            <canvas id={props.id} ref={canvasRef} role="img" aria-label={props.chartLabel ?? 'Area chart'} />
        </Box>
    );
});
RdsCompAreaChart.displayName = 'RdsCompAreaChart';
export default RdsCompAreaChart;
