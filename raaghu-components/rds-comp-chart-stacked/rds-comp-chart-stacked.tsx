import React, { useRef } from "react";
import Chart, { ChartConfiguration } from "chart.js/auto";
import {
    applyChartThemeColors,
    cloneChartOptions,
    copyChartData,
    useChartInstance,
    useChartThemeMode,
} from "../chart-utils";
import "./rds-comp-chart-stacked.scss";
import Box from "@mui/material/Box";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";

export interface RdsCompStackedProps extends RdsStylingProps {
    labels: string[];
    options: ChartConfiguration['options'];
    dataSets: ChartConfiguration['data']['datasets'];
    id: string;
    chartLabel?: string;
}

const RdsCompStackedChart = React.forwardRef<HTMLDivElement, RdsCompStackedProps>(function RdsCompStackedChart(props, ref) {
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

        applyChartThemeColors(chartOptions);

        return {
            data: chartData,
            options: {
                ...chartOptions,
                maintainAspectRatio: false,
                scales: {
                    ...(chartOptions?.scales || {}),
                    x: {
                        stacked: true,
                        ...(chartOptions?.scales?.x || {}),
                        offset: true,
                        ticks: {
                            ...(chartOptions?.scales?.x?.ticks || {}),
                            padding: 20,
                            align: 'center',
                        },
                    },
                    y: {
                        stacked: true,
                        ...(chartOptions?.scales?.y || {}),
                    },
                },
            },
        };
        },
        (ctx, built) => new Chart(ctx, { type: "bar", data: built.data, options: built.options }),
        [props.id],
        [props.labels, props.options, props.dataSets, themeMode]
    );

    return (
        <Box ref={ref} className={joinClassNames("stack-chart-container", props.className)} sx={props.sx} style={props.style}>
            <canvas id={CanvasId} ref={canvasRef} role="img" aria-label={props.chartLabel ?? 'Stacked chart'} />
        </Box>
    );
});
RdsCompStackedChart.displayName = 'RdsCompStackedChart';
export default RdsCompStackedChart;
