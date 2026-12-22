import { useId, type HTMLAttributes, type ReactNode, type Ref } from "react";
import clsx from "clsx";
import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import {
    Chart,
    type ChartData,
    type ChartOptions,
    type ChartDataset,
} from "chart.js";
import { registerDoughnutChart } from "../chart-shared/chart-js-register";

registerDoughnutChart();
import { ChartIcons, type ChartIconName } from "./chart-icons";
import {
    applyCanvasSize,
    getCSSVar,
    resolveChartData,
    resolveChartLabel,
} from "../chart-shared/chart-utils";
import { ChartAccessibleAlternative, chartAccessibleDescribedBy } from "../chart-shared/chart-accessible-alternative";
import { useChart } from "../chart-shared/use-chart";
import { warnDeprecatedProp } from "../../raaghu-elements/shared/utils/deprecation";
import "./rds-comp-chart-boolean.scss";

/** Props for {@link RdsCompBooleanChart}. */
export interface RdsCompBooleanChartProps
    extends Omit<HTMLAttributes<HTMLDivElement>, "id" | "children"> {
    /** Chart.js data (labels and datasets). Takes precedence over `labels` and `dataSets`. */
    data?: ChartData<"doughnut">;

    /** @deprecated Use `data.labels` instead. */
    labels?: string[];

    /** Chart.js options (never mutated). */
    options: ChartOptions<"doughnut">;

    /** @deprecated Use `data.datasets` instead. */
    dataSets?: ChartDataset<"doughnut">[];

    /** @deprecated It has no effect. */
    chartStyle?: string;

    /** Id of the canvas element. */
    id: string;

    /** Canvas height (number = px). */
    height?: string | number;

    /** Canvas width (number = px). */
    width?: string | number;

    /** Node shown over the centre of the chart. Takes precedence over `centerIconName`. */
    centerIcon?: ReactNode;

    /** @deprecated Use `centerIcon` instead. Name of the icon drawn in the centre (a key of `ChartIcons`). */
    centerIconName?: ChartIconName;

    /** Accessible label of the chart. Defaults to "Boolean chart". */
    ariaLabel?: string;

    /** Optional visible summary; chart data is also exposed in a screen-reader table. */
    description?: string;

    /** @deprecated Use `ariaLabel` instead. */
    chartLabel?: string;

    /** Ref forwarded to the root `div`. */
    ref?: Ref<HTMLDivElement>;

    /** MUI system styles applied to the chart root element. */
    sx?: SxProps<Theme>;
}

/** Resolves CSS variables in SVG by replacing them with computed color values. */
function resolveSvgCssVariables(svgString: string): string {
    return svgString.replace(
        /var\(([^,)]+)(?:,\s*([^)]+))?\)/g,
        (_match, varName, fallback) => {
            const cleanVarName = varName.trim();
            const cleanFallback = fallback ? fallback.trim() : "";
            return getCSSVar(cleanVarName, cleanFallback);
        },
    );
}

const RdsCompBooleanChart = ({
    data,
    labels,
    options,
    dataSets,
    id,
    height,
    width,
    centerIcon,
    centerIconName,
    ariaLabel,
    description,
    chartLabel,
    chartStyle,
    className,
    ref,
    sx,
    ...rest
}: RdsCompBooleanChartProps) => {
    const accessibleAltId = useId();
    if (chartStyle !== undefined) {
        warnDeprecatedProp(
            "RdsCompBooleanChart",
            "chartStyle",
            "nothing (it has no effect)",
        );
    }

    if (centerIconName !== undefined) {
        warnDeprecatedProp(
            "RdsCompBooleanChart",
            "centerIconName",
            "`centerIcon`",
        );
    }

    const resolved = resolveChartData(
        "RdsCompBooleanChart",
        data,
        labels,
        dataSets,
    );
    const describedBy = chartAccessibleDescribedBy(
        accessibleAltId,
        description,
        resolved.labels,
        resolved.datasets,
    );

    const hasCenterIcon = centerIcon !== undefined && centerIcon !== null;
    const iconName = centerIconName;

    const svg =
        !hasCenterIcon && iconName && iconName in ChartIcons
            ? ChartIcons[iconName]
            : undefined;

    const { canvasRef } = useChart(
        () => {
            const dataURL = svg
                ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                      resolveSvgCssVariables(svg),
                  )}`
                : "";

            const iconImage = dataURL ? new Image() : null;
            if (iconImage) {
                iconImage.src = dataURL;
            }

            const centerIconPlugin = {
                id: "rdsBooleanCenterIcon",
                afterDraw(chart: Chart) {
                    if (!iconImage?.complete) return;
                    const chartCtx = chart.ctx;
                    chartCtx.save();
                    const iconSize = 30;
                    const x = chart.width / 2 - iconSize / 2;
                    const y = chart.height / 2 - iconSize / 2;
                    chartCtx.drawImage(iconImage, x, y, iconSize, iconSize);
                    chartCtx.restore();
                },
            };

            return {
                type: "doughnut",
                labels: resolved.labels,
                datasets: resolved.datasets,
                options,
                themeAxes: [],
                ...(svg ? { plugins: [centerIconPlugin] } : {}),
                onCreate: (chart) => {
                    chart.canvas.style.height =
                        "var(--rds-comp-chart-boolean-size, 20vh)";
                    chart.canvas.style.width =
                        "var(--rds-comp-chart-boolean-size, 20vh)";

                    applyCanvasSize(chart.canvas, height, width);

                    if (iconImage && !iconImage.complete) {
                        iconImage.onload = () => {
                            chart.draw();
                        };
                    }
                },
            };
        },
        [
            resolved.labels,
            options,
            resolved.datasets,
            svg,
            height,
            width,
            hasCenterIcon,
        ],
    );

    const canvas = (
        <canvas
            data-testid={id}
            id={id}
            ref={canvasRef}
            role="img"
            aria-label={resolveChartLabel(
                "RdsCompBooleanChart",
                ariaLabel,
                chartLabel,
                "Boolean chart",
            )}
            aria-describedby={describedBy}
        />
    );

    return (
        <Box {...rest} ref={ref} className={clsx("rds-comp-chart-boolean", className)} sx={sx}>
            {hasCenterIcon ? (
                <span
                    style={{
                        position: "relative",
                        display: "inline-block",
                    }}
                >
                    {canvas}

                    <span
                        style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            pointerEvents: "none",
                        }}
                    >
                        {centerIcon}
                    </span>
                </span>
            ) : (
                canvas
            )}
            <ChartAccessibleAlternative
                summaryId={accessibleAltId}
                description={description}
                labels={resolved.labels}
                datasets={resolved.datasets}
            />
        </Box>
    );
};

RdsCompBooleanChart.displayName = "RdsCompBooleanChart";

export default RdsCompBooleanChart;
