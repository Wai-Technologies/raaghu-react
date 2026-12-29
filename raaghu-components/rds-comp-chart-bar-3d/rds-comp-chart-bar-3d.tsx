import { useMemo } from "react";
import clsx from "clsx";
import { BarElement, type Chart, type Plugin } from "chart.js";
import RdsCompBarChart, { type RdsCompBarChartProps } from "../rds-comp-chart-bar/rds-comp-chart-bar";
import { registerChartSubTitle } from "../chart-shared/chart-js-register";
import {
  createScene3dHooks,
  createShadedGradient,
  parseColor,
  resolveBarColor,
  rgba,
  shade,
} from "../rds-comp-chart-cylinder-3d/chart-cylinder-3d-plugin";

registerChartSubTitle();

export interface Bar3dViewOptions {
  /** Draw bars in 3D. @default true */
  enabled?: boolean;
  /** Strength of the 3D depth (0–24). @default 8 */
  depth?: number;
  /** Lighting angle in degrees (0–90). @default 45 */
  alpha?: number;
}

/** Props for {@link RdsCompBar3dChart}. */
export interface RdsCompBar3dChartProps extends RdsCompBarChartProps {
  /** 3D look of the bars. */
  options3d?: Bar3dViewOptions;
}

const DEFAULT_DEPTH = 8;
const DEFAULT_ALPHA = 45;
const MAX_DEPTH = 24;
const MAX_EXTRA_STRENGTH = 0.8;
const LIGHT_SHADE = 0.35;
const DARK_SHADE = -0.3;
const SHADOW_SHADE = -0.5;
const SHADOW_ALPHA = 0.3;
/** Shadow offset as a fraction of the bar's thickness at `MAX_DEPTH`. */
const SHADOW_RATIO = 0.3;

type Skipped = Partial<Record<"top" | "right" | "bottom" | "left", boolean>>;

/** Corner radii in canvas order: top-left, top-right, bottom-right, bottom-left. */
function barCorners(bar: BarElement, max: number): number[] {
  const { borderRadius } = bar.options;
  const skip = (bar as BarElement & { borderSkipped?: Skipped }).borderSkipped ?? {};
  const r =
    typeof borderRadius === "number"
      ? { topLeft: borderRadius, topRight: borderRadius, bottomRight: borderRadius, bottomLeft: borderRadius }
      : (borderRadius ?? {});
  const corner = (value: number | undefined, skipped?: boolean) =>
    skipped ? 0 : Math.min(Math.max(value ?? 0, 0), max);
  return [
    corner(r.topLeft, skip.top || skip.left),
    corner(r.topRight, skip.top || skip.right),
    corner(r.bottomRight, skip.bottom || skip.right),
    corner(r.bottomLeft, skip.bottom || skip.left),
  ];
}

function drawBar3d(
  ctx: CanvasRenderingContext2D,
  bar: BarElement,
  color: string,
  depth: number,
  light: number,
  pixelRatio: number,
) {
  const props = bar.getProps(["x", "y", "base", "width", "height", "horizontal"], false);
  const { base, horizontal } = props;
  const x = props.x ?? 0;
  const y = props.y ?? 0;
  const left = horizontal ? Math.min(x, base) : x - props.width / 2;
  const top = horizontal ? y - props.height / 2 : Math.min(y, base);
  const width = horizontal ? Math.abs(x - base) : props.width;
  const height = horizontal ? props.height : Math.abs(y - base);
  const thickness = horizontal ? height : width;
  const corners = barCorners(bar, Math.min(width, height) / 2);

  const fill = parseColor(ctx, color);
  const strength =
    depth <= DEFAULT_DEPTH
      ? depth / DEFAULT_DEPTH
      : 1 + ((depth - DEFAULT_DEPTH) / (MAX_DEPTH - DEFAULT_DEPTH)) * MAX_EXTRA_STRENGTH;
  const shadow = ((thickness * SHADOW_RATIO * depth) / MAX_DEPTH) * pixelRatio;
  const gradient = createShadedGradient(
    ctx,
    fill,
    horizontal ? [0, top, 0, top + height] : [left, 0, left + width, 0],
    [
      [0, LIGHT_SHADE * strength * 0.4],
      [light, LIGHT_SHADE * strength],
      [Math.min(light + 0.3, 0.9), 0],
      [1, DARK_SHADE * strength],
    ],
  );

  if (shadow > 0) {
    ctx.shadowColor = rgba(shade(fill, SHADOW_SHADE), SHADOW_ALPHA * fill.a);
    ctx.shadowOffsetX = horizontal ? 0 : shadow / 2;
    ctx.shadowOffsetY = horizontal ? shadow / 2 : 0;
    ctx.shadowBlur = shadow;
  }
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, corners);
  ctx.fillStyle = gradient;
  ctx.fill();
}

function drawBars3d(chart: Chart<"bar">, depth: number, light: number) {
  const { ctx } = chart;
  ctx.save();
  chart.data.datasets.forEach((dataset, datasetIndex) => {
    const meta = chart.getDatasetMeta(datasetIndex);
    if (meta.hidden) return;
    meta.data.forEach((element, index) => {
      if (!(element instanceof BarElement) || dataset.data[index] == null) return;
      if (typeof element.options.backgroundColor !== "string") {
        ctx.save();
        ctx.shadowColor = "transparent";
        element.draw(ctx);
        ctx.restore();
        return;
      }
      drawBar3d(
        ctx,
        element,
        resolveBarColor(chart, datasetIndex, index),
        depth,
        light,
        chart.currentDevicePixelRatio || 1,
      );
    });
  });
  ctx.restore();
}

function createBar3dPlugin({ enabled = true, depth = DEFAULT_DEPTH, alpha = DEFAULT_ALPHA }: Bar3dViewOptions = {}): Plugin<"bar"> {
  const clamped = Math.min(Math.max(depth, 0), MAX_DEPTH);
  const light = 0.15 + (Math.min(Math.max(alpha, 0), 90) / 90) * 0.3;
  return {
    id: "rdsBar3d",
    ...createScene3dHooks(enabled, (chart) => drawBars3d(chart, clamped, light)),
  };
}

/** Bar chart whose bars are drawn in 3D, built on {@link RdsCompBarChart}. */
const RdsCompBar3dChart = ({
  options3d,
  plugins,
  ariaLabel = "3D bar chart",
  className,
  ...rest
}: RdsCompBar3dChartProps) => {
  const { enabled, depth, alpha } = options3d ?? {};
  const allPlugins = useMemo(
    () => [createBar3dPlugin({ enabled, depth, alpha }), ...(plugins ?? [])],
    [enabled, depth, alpha, plugins],
  );

  return (
    <RdsCompBarChart
      {...rest}
      plugins={allPlugins}
      ariaLabel={ariaLabel}
      className={clsx("rds-comp-chart-bar-3d", className)}
    />
  );
};

RdsCompBar3dChart.displayName = "RdsCompBar3dChart";
export default RdsCompBar3dChart;
