import { useId, useMemo, type Ref } from "react";
import clsx from "clsx";
import { Chart, type ChartData, type ChartOptions, type Plugin } from "chart.js";
import RdsBox, { type RdsBoxProps } from "../../raaghu-elements/rds-box/rds-box";
import { registerBarChart, registerChartSubTitle } from "../chart-shared/chart-js-register";
import { getCSSVar, resolveChartData, resolveChartLabel } from "../chart-shared/chart-utils";
import {
  ChartAccessibleAlternative,
  chartAccessibleDescribedBy,
} from "../chart-shared/chart-accessible-alternative";
import { useChart } from "../chart-shared/use-chart";
import {
  createCylinder3dPlugin,
  type Cylinder3dViewOptions,
} from "./chart-cylinder-3d-plugin";
import "./rds-comp-chart-cylinder-3d.scss";

export type { Cylinder3dViewOptions };

registerBarChart();
registerChartSubTitle();

const TOOLTIP_CARET_PADDING = 12;
const TOOLTIP_PADDING_Y = 5;
const TOOLTIP_PADDING_X = 8;
const TOOLTIP_FONT_SIZE = 11;
const TOOLTIP_TITLE_MARGIN_BOTTOM = 3;
const TOOLTIP_BOX_SIZE = 8;
const TOOLTIP_BOX_PADDING = 4;
const TOOLTIP_CORNER_RADIUS = 5;
const TOOLTIP_BORDER_WIDTH = 1;

export interface RdsCompCylinder3dChartProps
  extends Omit<RdsBoxProps, "id" | "children"> {
  data?: ChartData<"bar">;
  options: ChartOptions<"bar">;
  plugins?: Plugin<"bar">[];
  id: string;
  height?: string | number;
  width?: string | number;
  ariaLabel?: string;
  description?: string;
  options3d?: Cylinder3dViewOptions;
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
              caretPadding: TOOLTIP_CARET_PADDING,
              padding: {
                top: TOOLTIP_PADDING_Y,
                right: TOOLTIP_PADDING_X,
                bottom: TOOLTIP_PADDING_Y,
                left: TOOLTIP_PADDING_X,
              },
              titleFont: { size: TOOLTIP_FONT_SIZE, weight: "bold" },
              bodyFont: { size: TOOLTIP_FONT_SIZE },
              titleMarginBottom: TOOLTIP_TITLE_MARGIN_BOTTOM,
              boxWidth: TOOLTIP_BOX_SIZE,
              boxHeight: TOOLTIP_BOX_SIZE,
              boxPadding: TOOLTIP_BOX_PADDING,
              cornerRadius: TOOLTIP_CORNER_RADIUS,
              ...themed.plugins?.tooltip,
              backgroundColor: getCSSVar("--rds-tooltip-bg"),
              titleColor: tooltipColor,
              bodyColor: tooltipColor,
              footerColor: tooltipColor,
              borderColor: getCSSVar("--rds-tooltip-border"),
              borderWidth: TOOLTIP_BORDER_WIDTH,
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
