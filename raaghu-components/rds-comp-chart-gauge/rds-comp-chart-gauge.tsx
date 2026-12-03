import React, { useRef } from "react";
import Chart, { ChartConfiguration } from "chart.js/auto";
import {
    applyChartThemeColors,
    chartTextColor,
    chartMutedColor,
    chartFont,
    cloneChartOptions,
    copyChartData,
    useChartInstance,
    useChartThemeMode,
} from "../chart-utils";
import Box from "@mui/material/Box";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";
import "./rds-comp-chart-gauge.scss";

export interface RdsCompGaugeProps extends RdsStylingProps {
    labels: string[];
    options: ChartConfiguration['options'];
    dataSets: ChartConfiguration['data']['datasets'];
    id: string;
    titleText?: string;
    subTitleText?: string;
    value?: number;
    maxValue?: number;
    chartLabel?: string;
}

const RdsCompGaugeChart = React.forwardRef<HTMLDivElement, RdsCompGaugeProps>(function RdsCompGaugeChart(props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const CanvasId = props.id;

    const themeMode = useChartThemeMode();
    // Read by the centre-text plugin at draw time so title changes only need an update.
    const centerTextRef = useRef({ title: "", subTitle: "" });

    const buildGaugeConfig = () => {
        centerTextRef.current = {
            title: props.titleText || "",
            subTitle: props.subTitleText || "",
        };

        const chartOptions = cloneChartOptions(props.options || {}) as any;

        const useValue = props.value !== undefined && !props.dataSets?.length;
        const datasets = useValue
            ? [{ data: [props.value as number, Math.max((props.maxValue ?? 100) - (props.value as number), 0)] }]
            : props.dataSets;
        const chartData = copyChartData(props.labels, datasets as typeof props.dataSets);
        if (!chartOptions.data) {
            chartOptions.data = chartData;
        }

        applyChartThemeColors(chartOptions, []);

        return {
            data: chartData,
            options: {
                ...chartOptions,
                rotation: -90,
                circumference: 180,
                maintainAspectRatio: false,
                responsive: true,
                plugins: {
                    ...chartOptions?.plugins,
                    legend: {
                        position: "top",
                        ...chartOptions?.plugins?.legend,
                        display: chartOptions?.plugins?.legend?.display !== false,
                        labels: {
                            usePointStyle: true,
                            pointStyle: 'circle',
                            ...chartOptions?.plugins?.legend?.labels,
                        },
                    },
                },
            },
        };
    };

    useChartInstance(
        canvasRef,
        buildGaugeConfig,
        (ctx, built) => {
        const centerText = {
            id: "gaugeText",
            beforeDraw(chart: Chart) {
                const { ctx: c, chartArea: { top, width, height } } = chart;
                const { title, subTitle } = centerTextRef.current;

                const primaryColor = chartTextColor();
                const mutedColor   = chartMutedColor();

                c.save();
                c.font = chartFont('bold', 'xl');
                c.textAlign = "center";
                c.fillStyle = primaryColor;
                c.fillText(title, width / 2, top + (height / 1.5));
                c.restore();

                c.save();
                c.font = chartFont('medium', 'md');
                c.textAlign = "center";
                c.fillStyle = mutedColor;
                c.fillText(subTitle, width / 2, top + (height / 1.2));
                c.restore();
            }
        };

        return new Chart(ctx, {
            type: "doughnut",
            plugins: [centerText],
            data: built.data,
            options: built.options,
        });
        },
        [props.id],
        [props.labels, props.options, props.dataSets, props.titleText, props.subTitleText, props.value, props.maxValue, themeMode],
        (gaugeCanvas) => {
            gaugeCanvas.canvas.style.width  = "45vh";
            gaugeCanvas.canvas.style.height = "45vh";
        }
    );

    return (
        <Box ref={ref} className={joinClassNames("rds-comp-chart-gauge", props.className)} sx={props.sx} style={props.style}>
            <canvas data-testid={CanvasId} id={CanvasId} ref={canvasRef} role="img" aria-label={props.chartLabel ?? 'Gauge chart'} />
        </Box>
    );
});
RdsCompGaugeChart.displayName = 'RdsCompGaugeChart';
export default RdsCompGaugeChart;
