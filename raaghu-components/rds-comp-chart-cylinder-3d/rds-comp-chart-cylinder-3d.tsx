import { useId, useMemo, type Ref } from "react";
import clsx from "clsx";
import { Chart, type ChartData, type ChartOptions, type Plugin } from "chart.js";
import RdsBox, { type RdsBoxProps } from "../../raaghu-elements/rds-box/rds-box";
import { componentTokens } from "../../raaghu-react-themes/tokens/design-tokens";
import { registerBarChart, registerChartSubTitle } from "../chart-js-register";
import { getCSSVar, resolveChartData, resolveChartLabel } from "../chart-utils";
import {
  ChartAccessibleAlternative,
  chartAccessibleDescribedBy,
} from "../chart-accessible-alternative";
import { useChart } from "../use-chart";
import {
  createCylinder3dPlugin,
  type Cylinder3dViewOptions,
} from "./chart-cylinder-3d-plugin";
import "./rds-comp-chart-cylinder-3d.scss";

export type { Cylinder3dViewOptions };

registerBarChart();
registerChartSubTitle();

/** Props for {@link RdsCompCylinder3dChart}. */
export interface RdsCompCylinder3dChartProps
  extends Omit<RdsBoxProps, "id" | "children"> {
  /** Chart.js data (labels and datasets). */
  data?: ChartData<"bar">;
  /** Chart.js options (never mutated). `responsive` and `maintainAspectRatio` default to `true` / `false`. */
  options: ChartOptions<"bar">;
  /** Extra Chart.js plugins merged after the built-in cylinder renderer. */
  plugins?: Plugin<"bar">[];
  /** Id of the canvas element. */
  id: string;
  /** Plot height (number = px). Defaults to the cylinder token height. */
  height?: string | number;
  /** Plot width (number = px). */
  width?: string | number;
  /** Accessible label of the chart. */
  ariaLabel?: string;
  /** Optional visible summary; chart data is also exposed in a screen-reader table. */
  description?: string;
  /**
   * 3D view (`alpha` / `beta` / `depth` / `viewDistance`).
   * @default { enabled: true, alpha: 15, beta: 15, depth: 50, viewDistance: 25 }
   */
  options3d?: Cylinder3dViewOptions;
  /** Ref forwarded to the root {@link RdsBox}. */
  ref?: Ref<HTMLDivElement>;
}

const cssSize = (value: string | number): string =>
  typeof value === "number" ? `${value}px` : value;

const applyCylinderCanvasSizing = (
  chart: Chart,
  plotHeight: string | undefined,
  plotWidth: string,
) => {
  const plot = chart.canvas.parentElement;
  if (plot?.classList.contains("rds-comp-chart-cylinder-3d__plot")) {
    plot.style.height = plotHeight ?? "";
    plot.style.width = plotWidth;
  }
  chart.canvas.style.display = "block";
  chart.canvas.style.width = "100%";
  chart.canvas.style.height = "100%";
  chart.canvas.style.maxWidth = "100%";
};

/**
 * Vertical column chart rendered as shaded 3D cylinders on top of Chart.js
 * scales, tooltips, and accessibility helpers.
 */
const RdsCompCylinder3dChart = ({
  data,
  options,
  plugins,
  id,
  height,
  width,
  ariaLabel,
  description,
  options3d,
  className,
  ref,
  sx,
  ...rest
}: RdsCompCylinder3dChartProps) => {
  const accessibleAltId = useId();
  const resolved = resolveChartData("RdsCompCylinder3dChart", data, undefined, undefined, false);
  const describedBy = chartAccessibleDescribedBy(
    accessibleAltId,
    description,
    resolved.labels,
    resolved.datasets,
  );

  const { enabled, alpha, beta, depth, viewDistance } = options3d ?? {};
  const allPlugins = useMemo(
    () => [
      createCylinder3dPlugin({ enabled, alpha, beta, depth, viewDistance }),
      ...(plugins ?? []),
    ],
    [enabled, alpha, beta, depth, viewDistance, plugins],
  );

  const plotHeight = height == null ? undefined : cssSize(height);
  const plotWidth = width == null ? "100%" : cssSize(width);

  const { canvasRef } = useChart(
    {
      type: "bar",
      labels: resolved.labels,
      datasets: resolved.datasets,
      options: { responsive: true, maintainAspectRatio: false, ...options },
      plugins: allPlugins,
      overrides: (themed) => {
        const tooltipColor = getCSSVar("--rds-tooltip-color");
        return {
          ...themed,
          plugins: {
            ...themed.plugins,
            ...(themed.plugins?.subtitle
              ? {
                  subtitle: {
                    ...themed.plugins.subtitle,
                    color: getCSSVar("--rds-text-secondary"),
                  },
                }
              : {}),
            tooltip: {
              xAlign: "center",
              yAlign: "bottom",
              caretPadding: Number(componentTokens.chart.cylinder3d.tooltipCaretPadding),
              padding: {
                top: Number(componentTokens.chart.cylinder3d.tooltipPaddingY),
                right: Number(componentTokens.chart.cylinder3d.tooltipPaddingX),
                bottom: Number(componentTokens.chart.cylinder3d.tooltipPaddingY),
                left: Number(componentTokens.chart.cylinder3d.tooltipPaddingX),
              },
              titleFont: { size: Number(componentTokens.chart.cylinder3d.tooltipFontSize), weight: "bold" },
              bodyFont: { size: Number(componentTokens.chart.cylinder3d.tooltipFontSize) },
              titleMarginBottom: Number(componentTokens.chart.cylinder3d.tooltipTitleMarginBottom),
              boxWidth: Number(componentTokens.chart.cylinder3d.tooltipBoxSize),
              boxHeight: Number(componentTokens.chart.cylinder3d.tooltipBoxSize),
              boxPadding: Number(componentTokens.chart.cylinder3d.tooltipBoxPadding),
              cornerRadius: Number(componentTokens.chart.cylinder3d.tooltipCornerRadius),
              ...themed.plugins?.tooltip,
              backgroundColor: getCSSVar("--rds-tooltip-bg"),
              titleColor: tooltipColor,
              bodyColor: tooltipColor,
              footerColor: tooltipColor,
              borderColor: getCSSVar("--rds-tooltip-border"),
              borderWidth: 1,
            },
          },
        };
      },
      onCreate: (chart) => applyCylinderCanvasSizing(chart, plotHeight, plotWidth),
    },
    [options, resolved.labels, resolved.datasets, allPlugins, plotHeight, plotWidth],
  );

  return (
    <RdsBox
      {...rest}
      ref={ref}
      display="flex"
      flexDirection="column"
      justifyContent="flex-start"
      alignItems="stretch"
      position="relative"
      width="100%"
      minWidth={0}
      className={clsx("rds-comp-chart-cylinder-3d", className)}
      sx={sx}
    >
      <RdsBox
        className="rds-comp-chart-cylinder-3d__plot"
        position="relative"
        width={plotWidth}
        maxWidth="100%"
        minWidth={0}
        flex="0 0 auto"
        sx={plotHeight ? { height: plotHeight } : undefined}
      >
        <canvas
          data-testid={id}
          id={id}
          ref={canvasRef}
          role="img"
          aria-label={resolveChartLabel("RdsCompCylinder3dChart", ariaLabel, undefined, "3D cylinder chart")}
          aria-describedby={describedBy}
        />
      </RdsBox>
      <ChartAccessibleAlternative
        summaryId={accessibleAltId}
        description={description}
        labels={resolved.labels}
        datasets={resolved.datasets}
      />
    </RdsBox>
  );
};

RdsCompCylinder3dChart.displayName = "RdsCompCylinder3dChart";
export default RdsCompCylinder3dChart;
