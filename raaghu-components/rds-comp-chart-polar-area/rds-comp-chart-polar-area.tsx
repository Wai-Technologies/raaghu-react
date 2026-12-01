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
import "./rds-comp-chart-polar-area.scss";

export interface RdsCompPolarAreaChartProps extends RdsStylingProps {
    labels: string[];
    options: ChartConfiguration['options'];
    dataSets: ChartConfiguration['data']['datasets'];
    radius?: number;
    id: string;
    chartLabel?: string;
}

const RdsCompPolarAreaChart = React.forwardRef<HTMLDivElement, RdsCompPolarAreaChartProps>(function RdsCompPolarAreaChart(props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const CanvasId = props.id;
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
            return { data: chartData, options: chartOptions };
        },
        (ctx, built) => new Chart(ctx, { type: "polarArea", data: built.data, options: built.options }),
        [props.id],
        [props.labels, props.options, props.dataSets, props.radius, themeMode],
        (PolarCanvas) => {
            if (props.radius) PolarCanvas.canvas.style.height = props.radius + "px";
        }
    );

    return (
        <Box ref={ref} className={joinClassNames("rds-comp-chart-polar-area-container", props.className)} sx={props.sx} style={props.style}>
            <canvas id={CanvasId} ref={canvasRef} role="img" aria-label={props.chartLabel ?? 'Polar area chart'} />
        </Box>
    );
});
RdsCompPolarAreaChart.displayName = 'RdsCompPolarAreaChart';
export default RdsCompPolarAreaChart;
