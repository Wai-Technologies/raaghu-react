import React, { useRef } from "react";
import Chart, { ChartConfiguration } from "chart.js/auto";
import {
    applyChartThemeColors,
    cloneChartOptions,
    copyChartData,
    getCSSVar,
    useChartInstance,
    useChartThemeMode,
} from "../chart-utils";
import Box from "@mui/material/Box";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";
import "./rds-comp-chart-line.scss";

export interface RdsCompLineProps extends RdsStylingProps {
    labels: string[];
    options: ChartConfiguration['options'];
    dataSets: ChartConfiguration['data']['datasets'];
    id: string;
    chartLabel?: string;
}

const RdsCompLineChart = React.forwardRef<HTMLDivElement, RdsCompLineProps>(function RdsCompLineChart(props, ref) {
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
            applyChartThemeColors(chartOptions);
            return { data: chartData, options: chartOptions };
        },
        (ctx, built) => new Chart(ctx, { type: "line", data: built.data, options: built.options }),
        [props.id],
        [props.labels, props.options, props.dataSets, themeMode],
        (lineCanvas) => {
            if (props.id === "linechart1") {
                lineCanvas.canvas.style.height = "65vh";
                lineCanvas.canvas.style.width = "100vh";
            } else if (props.id === "linechart2") {
                const smallSize = getCSSVar('--rds-spacing-2xl', '50px');
                lineCanvas.canvas.style.height = smallSize;
                lineCanvas.canvas.style.width = smallSize;
            } else {
                lineCanvas.canvas.style.height = "76vh";
                lineCanvas.canvas.style.width = "100vh";
            }
        }
    );

    return (
        <Box ref={ref} className={joinClassNames("rds-comp-chart-line", props.className)} sx={props.sx} style={props.style}>
            <canvas data-testid={props.id} id={props.id} ref={canvasRef} role="img" aria-label={props.chartLabel ?? 'Line chart'} />
        </Box>
    );
});
RdsCompLineChart.displayName = 'RdsCompLineChart';
export default RdsCompLineChart;
