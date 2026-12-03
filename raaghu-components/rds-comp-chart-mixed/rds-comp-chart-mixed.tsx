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
import "./rds-comp-chart-mixed.scss";

export interface RdsCompMixedChartProps extends RdsStylingProps {
    labels: string[];
    options: ChartConfiguration['options'];
    dataSets: ChartConfiguration['data']['datasets'];
    id: string;
    chartLabel?: string;
}

const RdsCompMixedChart = React.forwardRef<HTMLDivElement, RdsCompMixedChartProps>(function RdsCompMixedChart(props, ref) {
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
        (ctx, built) => new Chart(ctx, { type: "bar", data: built.data, options: built.options }),
        [props.id],
        [props.labels, props.options, props.dataSets, themeMode]
    );

    return (
        <Box ref={ref} className={joinClassNames("rds-comp-chart-mixed", props.className)} sx={props.sx} style={props.style}>
            <canvas className="rds-chart-canvas" data-testid={props.id} id={props.id} ref={canvasRef} role="img" aria-label={props.chartLabel ?? 'Mixed chart'} />
        </Box>
    );
});
RdsCompMixedChart.displayName = 'RdsCompMixedChart';
export default RdsCompMixedChart;
