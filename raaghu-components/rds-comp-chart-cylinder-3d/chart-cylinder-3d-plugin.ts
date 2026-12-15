import type { Chart, Plugin } from "chart.js";
import { BarElement } from "chart.js";
import { extendedBreakpointTokens } from "../../raaghu-react-themes/tokens/design-tokens";
import {
  CHART_SERIES_VARS,
  chartMutedColor,
  getCSSVar,
} from "../chart-utils";

export interface Cylinder3dViewOptions {
  enabled?: boolean;
  alpha?: number;
  beta?: number;
  depth?: number;
  viewDistance?: number;
}

const PLUGIN_ID = "rdsCylinder3d";

const CYLINDER_MOBILE_MAX_WIDTH = Number.parseInt(
  extendedBreakpointTokens["480"],
  10,
);

const MOBILE_LAYOUT_PADDING = { top: 16, right: 8, bottom: 20, left: 4 } as const;

const PROJECTOR_PAD_DESKTOP = { left: 8, right: 12, top: 10, bottom: 20 } as const;
const PROJECTOR_PAD_MOBILE = { left: 4, right: 6, top: 6, bottom: 14 } as const;

const DEPTH_SCALE_DESKTOP = 1.6;
const DEPTH_SCALE_MOBILE = 1.1;
const VIEW_DISTANCE_SCALE = 0.08;
const MOBILE_HEIGHT_CAP_RATIO = 0.95;
const ELLIPSE_RATIO_MAX = 0.72;
const ELLIPSE_RATIO_BASE = 0.32;
const ELLIPSE_RATIO_SIN_SCALE = 0.65;
const PROJECTOR_Z_FLOOR = 0.25;

const TICK_FONT_PX_DESKTOP = 11;
const TICK_FONT_PX_MOBILE = 9;
const LABEL_FONT_PX_DESKTOP = 11;
const LABEL_FONT_PX_MOBILE = 8;
const AXIS_TITLE_FONT_PX_DESKTOP = 12;
const AXIS_TITLE_FONT_PX_MOBILE = 11;
const X_TITLE_OFFSET_DESKTOP = 32;
const X_TITLE_OFFSET_MOBILE = 28;
/** Gap between the left edge of y-tick labels and the rotated y-axis title. */
const Y_TITLE_GAP = 10;
const TICK_LABEL_GAP_DESKTOP = 10;
const TICK_LABEL_GAP_MOBILE = 6;
const CATEGORY_LABEL_GAP_DESKTOP = 10;
const CATEGORY_LABEL_GAP_MOBILE = 6;
const CATEGORY_LABEL_ANGLE_MOBILE_DEG = -35;
const MOBILE_Y_MAX_TICKS = 5;

const CYLINDER_HIT_PAD = 6;
const CYLINDER_RADIUS_MIN_DESKTOP = 5;
const CYLINDER_RADIUS_MIN_MOBILE = 3;
const CYLINDER_RADIUS_MAX_DESKTOP = 12;
const CYLINDER_RADIUS_MAX_MOBILE = 8;
const CYLINDER_RADIUS_SLOT_DIV_DESKTOP = 3.6;
const CYLINDER_RADIUS_SLOT_DIV_MOBILE = 4.2;

const FOOT_ELLIPSE_RX_SCALE = 1.05;
const FOOT_ELLIPSE_RY_SCALE = 0.45;
const FOOT_ELLIPSE_RY_MIN = 1.5;
const CAP_HIGHLIGHT_RX_SCALE = 0.4;
const CAP_HIGHLIGHT_RY_SCALE = 0.35;
const CAP_HIGHLIGHT_OFFSET_X = 0.2;
const CAP_HIGHLIGHT_OFFSET_Y = 0.12;
const CAP_HIGHLIGHT_ROTATION = -0.25;
const CYLINDER_CAP_LINE_WIDTH = 1;
const SCENE_LINE_WIDTH = 1;
const ZERO_BAR_VISUAL_OFFSET = 1;
const MIN_CYLINDER_DRAW_HEIGHT = 1;
const MIN_ELLIPSE_RY = 2.5;

type Rgba = { r: number; g: number; b: number; a: number };
type Pt = { x: number; y: number };

type CylinderHit = {
  datasetIndex: number;
  index: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  tipX: number;
  tipY: number;
};

type CylinderChart = Chart<"bar"> & {
  $rdsCylinderHits?: CylinderHit[];
  $rdsCylinderMobile?: boolean;
  $rdsCylinderDesktopPadding?: unknown;
  $rdsCylinderDesktopYMaxTicks?: number | undefined;
};

function chartCssWidth(chart: Chart): number {
  const el = chart.canvas;
  const client = el?.clientWidth ?? 0;
  if (client > 0) return client;
  return chart.width > 0 ? chart.width : 0;
}

function isCylinderMobile(chart: Chart): boolean {
  const w = chartCssWidth(chart);
  return w > 0 && w < CYLINDER_MOBILE_MAX_WIDTH;
}

export function applyCylinderMobileLayout(chart: CylinderChart): boolean {
  const mobile = isCylinderMobile(chart);
  const wasMobile = chart.$rdsCylinderMobile === true;
  const needsUpdate = chart.$rdsCylinderMobile !== mobile;
  chart.$rdsCylinderMobile = mobile;

  const yScale = chart.options.scales?.y;
  if (yScale && typeof yScale === "object") {
    if (!yScale.ticks) yScale.ticks = {};
    yScale.ticks.color = "transparent";
    if (mobile) {
      if (chart.$rdsCylinderDesktopYMaxTicks === undefined) {
        chart.$rdsCylinderDesktopYMaxTicks = yScale.ticks.maxTicksLimit;
      }
      yScale.ticks.maxTicksLimit = MOBILE_Y_MAX_TICKS;
    } else if (wasMobile) {
      yScale.ticks.maxTicksLimit = chart.$rdsCylinderDesktopYMaxTicks;
    }
    if (yScale.title?.display) {
      yScale.title.color = "transparent";
    }
  }

  const xScale = chart.options.scales?.x as
    | { title?: { display?: boolean; color?: string } }
    | undefined;
  if (xScale?.title?.display) {
    xScale.title.color = "transparent";
  }

  if (mobile) {
    if (chart.$rdsCylinderDesktopPadding === undefined) {
      chart.$rdsCylinderDesktopPadding = chart.options.layout?.padding ?? null;
    }
    if (!chart.options.layout) chart.options.layout = {};
    chart.options.layout.padding = { ...MOBILE_LAYOUT_PADDING };
  } else if (wasMobile && chart.$rdsCylinderDesktopPadding !== undefined) {
    if (!chart.options.layout) chart.options.layout = {};
    chart.options.layout.padding = (chart.$rdsCylinderDesktopPadding ??
      undefined) as never;
  }

  return needsUpdate;
}

function resolvePaintColor(input: string): string {
  const seriesFallback = getCSSVar("--rds-chart-series-1");
  if (!input) return seriesFallback || chartMutedColor();
  if (!input.includes("var(")) return input;
  const match = input.match(/var\(\s*(--[^,\s)]+)\s*(?:,\s*([^)]+))?\)/);
  if (!match) return input;
  const resolved = getCSSVar(match[1].trim(), match[2]?.trim() ?? "");
  return resolved || seriesFallback || chartMutedColor();
}

function parseColor(ctx: CanvasRenderingContext2D, input: string): Rgba {
  const prev = ctx.fillStyle;
  ctx.fillStyle = "black";
  ctx.fillStyle = input;
  const computed = String(ctx.fillStyle);
  ctx.fillStyle = prev;
  if (computed.startsWith("#")) {
    const hex = computed.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((c) => c + c)
            .join("")
        : hex;
    return {
      r: Number.parseInt(full.slice(0, 2), 16),
      g: Number.parseInt(full.slice(2, 4), 16),
      b: Number.parseInt(full.slice(4, 6), 16),
      a: 1,
    };
  }
  const m = computed.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i,
  );
  if (!m) return { r: 100, g: 100, b: 100, a: 1 };
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] == null ? 1 : Number(m[4]),
  };
}

function rgba({ r, g, b, a }: Rgba, alpha = a): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
}

function shade(color: Rgba, amount: number): Rgba {
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  return {
    r: color.r + (t - color.r) * p,
    g: color.g + (t - color.g) * p,
    b: color.b + (t - color.b) * p,
    a: color.a,
  };
}

function resolveBarColor(chart: Chart<"bar">, datasetIndex: number, index: number): string {
  const dataset = chart.data.datasets[datasetIndex];
  const meta = chart.getDatasetMeta(datasetIndex);
  const el = meta.data[index] as BarElement | undefined;
  const fromStyle = el?.options?.backgroundColor;
  if (typeof fromStyle === "string" && fromStyle) {
    return resolvePaintColor(fromStyle);
  }
  const bg = dataset?.backgroundColor;
  if (Array.isArray(bg)) {
    const c = bg[index] ?? bg[0];
    if (typeof c === "string" && c) return resolvePaintColor(c);
  } else if (typeof bg === "string" && bg) {
    return resolvePaintColor(bg);
  }
  const seriesFallback =
    CHART_SERIES_VARS[datasetIndex % CHART_SERIES_VARS.length] ??
    CHART_SERIES_VARS[0];
  return resolvePaintColor(seriesFallback);
}

export function createProjector(
  alphaDeg: number,
  betaDeg: number,
  depth: number,
  viewDistance: number,
  chartArea: { left: number; right: number; top: number; bottom: number; width: number; height: number },
  mobile: boolean,
) {
  const a = (alphaDeg * Math.PI) / 180;
  const b = (betaDeg * Math.PI) / 180;
  const sinA = Math.sin(a);
  const cosA = Math.cos(a);
  const sinB = Math.sin(b);
  const cosB = Math.cos(b);

  const W = Math.max(chartArea.width, 1);
  const rawH = Math.max(chartArea.height, 1);
  const H = mobile ? Math.min(rawH, W * MOBILE_HEIGHT_CAP_RATIO) : rawH;
  const D =
    Math.max(depth, 1) * (mobile ? DEPTH_SCALE_MOBILE : DEPTH_SCALE_DESKTOP);
  const vd =
    Math.max(viewDistance, 1) * Math.max(W, H) * VIEW_DISTANCE_SCALE;

  const rawProject = (u: number, v: number, w: number): Pt => {
    const x = (u - 0.5) * W;
    const y = (0.5 - v) * H;
    const z = (w - 0.5) * D;

    const x1 = x * cosB + z * sinB;
    const z1 = -x * sinB + z * cosB;

    const y2 = y * cosA - z1 * sinA;
    const z2 = y * sinA + z1 * cosA;

    const scale = vd / Math.max(vd + z2, vd * PROJECTOR_Z_FLOOR);
    return { x: x1 * scale, y: y2 * scale };
  };

  const corners: Pt[] = [];
  for (const u of [0, 1]) {
    for (const v of [0, 1]) {
      for (const w of [0, 1]) {
        corners.push(rawProject(u, v, w));
      }
    }
  }

  const minX = Math.min(...corners.map((p) => p.x));
  const maxX = Math.max(...corners.map((p) => p.x));
  const minY = Math.min(...corners.map((p) => p.y));
  const maxY = Math.max(...corners.map((p) => p.y));

  const pad = mobile ? PROJECTOR_PAD_MOBILE : PROJECTOR_PAD_DESKTOP;
  const padLeft = pad.left;
  const padRight = pad.right;
  const padTop = pad.top;
  const padBottom = pad.bottom;

  const availW = Math.max(chartArea.width - padLeft - padRight, 1);
  const availH = Math.max(chartArea.height - padTop - padBottom, 1);
  const scaleX = availW / Math.max(maxX - minX, 1);
  const scaleY = availH / Math.max(maxY - minY, 1);
  const fit = Math.min(scaleX, scaleY);

  const offsetX = chartArea.left + padLeft - minX * fit;
  const offsetY =
    chartArea.top + padTop + (availH - (maxY - minY) * fit) / 2 - minY * fit;

  const project = (u: number, v: number, w: number): Pt => {
    const p = rawProject(u, v, w);
    return { x: p.x * fit + offsetX, y: p.y * fit + offsetY };
  };

  return {
    project,
    ellipseRatio: Math.min(
      ELLIPSE_RATIO_MAX,
      ELLIPSE_RATIO_BASE + Math.abs(sinA) * ELLIPSE_RATIO_SIN_SCALE,
    ),
  };
}

function strokePath(ctx: CanvasRenderingContext2D, pts: Pt[], close = true): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  if (close) ctx.closePath();
  ctx.stroke();
}

function drawCylinder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  top: number,
  bottom: number,
  radius: number,
  ellipseRatio: number,
  colorStr: string,
): void {
  if (radius <= 0) return;

  const ry = Math.max(MIN_ELLIPSE_RY, radius * ellipseRatio);
  const topY = Math.min(top, bottom);
  const drawTop =
    bottom - topY < MIN_CYLINDER_DRAW_HEIGHT
      ? bottom - MIN_CYLINDER_DRAW_HEIGHT
      : topY;
  if (bottom - drawTop <= 0) return;

  const base = parseColor(ctx, colorStr);
  const leftC = shade(base, -0.3);
  const midC = shade(base, 0.08);
  const rightC = shade(base, -0.14);
  const cap = shade(base, 0.28);
  const capEdge = shade(base, -0.18);
  const foot = shade(base, -0.22);

  const grad = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0);
  grad.addColorStop(0, rgba(leftC));
  grad.addColorStop(0.42, rgba(midC));
  grad.addColorStop(1, rgba(rightC));

  ctx.beginPath();
  ctx.ellipse(
    cx,
    bottom - 1,
    radius * FOOT_ELLIPSE_RX_SCALE,
    Math.max(FOOT_ELLIPSE_RY_MIN, ry * FOOT_ELLIPSE_RY_SCALE),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = rgba(foot, 0.35);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - radius, drawTop);
  ctx.lineTo(cx - radius, bottom);
  ctx.lineTo(cx + radius, bottom);
  ctx.lineTo(cx + radius, drawTop);
  ctx.ellipse(cx, drawTop, radius, ry, 0, 0, Math.PI, true);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, drawTop, radius, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba(cap);
  ctx.fill();
  ctx.lineWidth = CYLINDER_CAP_LINE_WIDTH;
  ctx.strokeStyle = rgba(capEdge, 0.75);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(
    cx - radius * CAP_HIGHLIGHT_OFFSET_X,
    drawTop - ry * CAP_HIGHLIGHT_OFFSET_Y,
    radius * CAP_HIGHLIGHT_RX_SCALE,
    ry * CAP_HIGHLIGHT_RY_SCALE,
    CAP_HIGHLIGHT_ROTATION,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = rgba(shade(base, 0.55), 0.4);
  ctx.fill();
}

function drawScene(
  chart: Chart<"bar">,
  alpha: number,
  beta: number,
  depth: number,
  viewDistance: number,
): void {
  const { ctx, chartArea, scales } = chart;
  if (!chartArea) return;
  const yScale = scales.y;
  if (!yScale) return;

  const mobile = isCylinderMobile(chart);
  const { project, ellipseRatio } = createProjector(
    alpha,
    beta,
    depth,
    viewDistance,
    chartArea,
    mobile,
  );

  const bfl = project(0, 0, 0);
  const bfr = project(1, 0, 0);
  const bbl = project(0, 0, 1);
  const bbr = project(1, 0, 1);
  const tfl = project(0, 1, 0);
  const tbl = project(0, 1, 1);
  const tbr = project(1, 1, 1);

  const gridStroke = getCSSVar("--rds-divider") || chartMutedColor();
  const textMuted = chartMutedColor();

  ctx.save();
  ctx.lineWidth = SCENE_LINE_WIDTH;
  ctx.strokeStyle = gridStroke;

  strokePath(ctx, [bbl, bbr, tbr, tbl]);
  strokePath(ctx, [bfl, bbl, tbl, tfl]);
  strokePath(ctx, [bfl, bfr, bbr, bbl]);

  const scaleTop = yScale.top;
  const scaleBottom = yScale.bottom;
  const mapYToUnit = (yPix: number): number =>
    (scaleBottom - yPix) / Math.max(scaleBottom - scaleTop, 1);

  const tickFontPx = mobile ? TICK_FONT_PX_MOBILE : TICK_FONT_PX_DESKTOP;
  const fontFamily = getCSSVar("--rds-font-family-base", "sans-serif");
  ctx.font = `${tickFontPx}px ${fontFamily}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = textMuted;

  const tickGap = mobile ? TICK_LABEL_GAP_MOBILE : TICK_LABEL_GAP_DESKTOP;
  let maxTickLabelWidth = 0;
  (yScale.ticks ?? []).forEach((tick) => {
    const v = mapYToUnit(yScale.getPixelForValue(tick.value));
    if (v < -0.01 || v > 1.01) return;
    const clampedV = Math.max(0, Math.min(1, v));
    const frontLeft = project(0, clampedV, 0);
    const backLeft = project(0, clampedV, 1);
    const backRight = project(1, clampedV, 1);
    strokePath(ctx, [frontLeft, backLeft], false);
    strokePath(ctx, [backLeft, backRight], false);

    const tickLabel = Array.isArray(tick.label)
      ? tick.label.join(" ")
      : (tick.label ?? String(tick.value));
    maxTickLabelWidth = Math.max(
      maxTickLabelWidth,
      ctx.measureText(String(tickLabel)).width,
    );
    ctx.fillText(tickLabel, frontLeft.x - tickGap, frontLeft.y);
  });

  const labels = chart.data.labels ?? [];
  const count = Math.max(labels.length, 1);
  for (let i = 0; i <= count; i += 1) {
    const u = i / count;
    const backBottom = project(u, 0, 1);
    const backTop = project(u, 1, 1);
    const frontBottom = project(u, 0, 0);
    strokePath(ctx, [backBottom, backTop], false);
    strokePath(ctx, [backBottom, frontBottom], false);
  }

  const midW = 0.5;
  const hits: CylinderHit[] = [];

  const visibleDatasetIndexes = chart.data.datasets
    .map((_, datasetIndex) => datasetIndex)
    .filter((datasetIndex) => !chart.getDatasetMeta(datasetIndex).hidden);
  const seriesCount = Math.max(visibleDatasetIndexes.length, 1);
  const frontSpan = Math.hypot(bfr.x - bfl.x, bfr.y - bfl.y);
  const slot = frontSpan / Math.max(count, 1);
  const seriesSlot = slot / seriesCount;

  visibleDatasetIndexes.forEach((datasetIndex, seriesSlotIndex) => {
    const meta = chart.getDatasetMeta(datasetIndex);

    meta.data.forEach((element, index) => {
      if (!(element instanceof BarElement)) return;
      const raw = chart.data.datasets[datasetIndex]?.data?.[index];
      const value = typeof raw === "number" ? raw : Number(raw);
      if (!Number.isFinite(value)) return;

      const u =
        (index + (seriesSlotIndex + 0.5) / seriesCount) / Math.max(count, 1);
      const vValue = Math.max(0, Math.min(1, mapYToUnit(yScale.getPixelForValue(value))));
      const vZero = Math.max(0, Math.min(1, mapYToUnit(yScale.getPixelForValue(0))));

      const basePt = project(u, Math.min(vValue, vZero), midW);
      const topPt = project(u, Math.max(vValue, vZero), midW);
      const cx = basePt.x;
      const floorY = basePt.y;
      const colTop = topPt.y;

      const radius = mobile
        ? Math.max(
            CYLINDER_RADIUS_MIN_MOBILE,
            Math.min(seriesSlot / CYLINDER_RADIUS_SLOT_DIV_MOBILE, CYLINDER_RADIUS_MAX_MOBILE),
          )
        : Math.max(
            CYLINDER_RADIUS_MIN_DESKTOP,
            Math.min(seriesSlot / CYLINDER_RADIUS_SLOT_DIV_DESKTOP, CYLINDER_RADIUS_MAX_DESKTOP),
          );
      const color = resolveBarColor(chart, datasetIndex, index);

      drawCylinder(ctx, cx, colTop, floorY, radius, ellipseRatio, color);

      const visualTop =
        value === 0
          ? floorY - ZERO_BAR_VISUAL_OFFSET
          : Math.min(colTop, floorY - ZERO_BAR_VISUAL_OFFSET);

      element.tooltipPosition = () => ({ x: cx, y: visualTop });

      hits.push({
        datasetIndex,
        index,
        left: cx - radius - CYLINDER_HIT_PAD,
        right: cx + radius + CYLINDER_HIT_PAD,
        top: visualTop - CYLINDER_HIT_PAD,
        bottom: floorY + CYLINDER_HIT_PAD,
        tipX: cx,
        tipY: visualTop,
      });
    });
  });

  (chart as CylinderChart).$rdsCylinderHits = hits;

  ctx.strokeStyle = gridStroke;
  ctx.lineWidth = SCENE_LINE_WIDTH;
  strokePath(ctx, [bfl, bfr], false);

  ctx.fillStyle = textMuted;
  const labelFontPx = mobile ? LABEL_FONT_PX_MOBILE : LABEL_FONT_PX_DESKTOP;
  ctx.font = `${labelFontPx}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const labelAngle = mobile
    ? (CATEGORY_LABEL_ANGLE_MOBILE_DEG * Math.PI) / 180
    : 0;
  const categoryGap = mobile ? CATEGORY_LABEL_GAP_MOBILE : CATEGORY_LABEL_GAP_DESKTOP;
  labels.forEach((label, index) => {
    const text = String(label);
    const u = (index + 0.5) / count;
    const anchor = project(u, 0, 0);
    const x = anchor.x;
    const y = anchor.y + categoryGap;
    ctx.save();
    ctx.translate(x, y);
    if (labelAngle !== 0) ctx.rotate(labelAngle);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  });

  const titleColor = getCSSVar("--rds-text-primary") || textMuted;
  const titleFontPx = mobile ? AXIS_TITLE_FONT_PX_MOBILE : AXIS_TITLE_FONT_PX_DESKTOP;
  ctx.fillStyle = titleColor;
  ctx.font = `${titleFontPx}px ${fontFamily}`;

  const xTitleOpts = (
    chart.options.scales?.x as
      | { title?: { display?: boolean; text?: string | string[] } }
      | undefined
  )?.title;
  if (xTitleOpts?.display && xTitleOpts.text) {
    const titleText = Array.isArray(xTitleOpts.text)
      ? xTitleOpts.text.join(" ")
      : String(xTitleOpts.text);
    const centerX = (bfl.x + bfr.x) / 2;
    const titleY =
      Math.max(bfl.y, bfr.y) +
      (mobile ? X_TITLE_OFFSET_MOBILE : X_TITLE_OFFSET_DESKTOP);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(titleText, centerX, titleY);
  }

  const yTitleOpts = (
    chart.options.scales?.y as
      | { title?: { display?: boolean; text?: string | string[] } }
      | undefined
  )?.title;
  if (yTitleOpts?.display && yTitleOpts.text) {
    const titleText = Array.isArray(yTitleOpts.text)
      ? yTitleOpts.text.join(" ")
      : String(yTitleOpts.text);
    const midLeft = project(0, 0.5, 0);
    const titleX =
      midLeft.x - tickGap - maxTickLabelWidth - Y_TITLE_GAP;
    ctx.save();
    ctx.translate(titleX, midLeft.y);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(titleText, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}

export function createCylinder3dPlugin(
  view: Cylinder3dViewOptions = {},
): Plugin<"bar"> {
  const enabled = view.enabled !== false;
  const alpha = view.alpha ?? 15;
  const beta = view.beta ?? 15;
  const depth = view.depth ?? 50;
  const viewDistance = view.viewDistance ?? 25;

  return {
    id: PLUGIN_ID,
    beforeUpdate(chart) {
      if (!enabled) return;
      applyCylinderMobileLayout(chart as CylinderChart);
    },
    resize(chart) {
      if (!enabled) return;
      if (applyCylinderMobileLayout(chart as CylinderChart)) {
        chart.update("none");
      }
    },
    beforeDatasetDraw() {
      if (!enabled) return;
      return false;
    },
    afterDatasetsDraw(chart) {
      if (!enabled) return;
      drawScene(chart as Chart<"bar">, alpha, beta, depth, viewDistance);
    },
    afterEvent(chart, args) {
      if (!enabled || args.replay) return;
      const event = args.event;
      if (!event) return;
      const type = event.type;
      if (type !== "mousemove" && type !== "mousedown" && type !== "mouseout" && type !== "click") return;

      const cylinderChart = chart as CylinderChart;
      const hits = cylinderChart.$rdsCylinderHits ?? [];
      const tooltip = chart.tooltip;

      const clearHover = () => {
        chart.setActiveElements([]);
        tooltip?.setActiveElements([], { x: 0, y: 0 });
        chart.canvas.style.cursor = "";
        args.changed = true;
      };

      if (type === "mouseout") {
        clearHover();
        return;
      }

      const { x, y } = event;
      if (x == null || y == null) {
        clearHover();
        return;
      }

      const hit = hits.find(
        (h) => x >= h.left && x <= h.right && y >= h.top && y <= h.bottom,
      );

      if (!hit) {
        clearHover();
        return;
      }

      const active = [{ datasetIndex: hit.datasetIndex, index: hit.index }];
      chart.setActiveElements(active);
      tooltip?.setActiveElements(active, { x: hit.tipX, y: hit.tipY });
      chart.canvas.style.cursor = "pointer";
      args.changed = true;
    },
  };
}

