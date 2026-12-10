import type { Chart, Plugin } from "chart.js";
import { BarElement } from "chart.js";
import { componentTokens, extendedBreakpointTokens } from "../../raaghu-react-themes/tokens/design-tokens";
import {
  CHART_SERIES_VARS,
  chartMutedColor,
  getCSSVar,
} from "../chart-utils";

/** 3D view options for the cylinder plugin. */
export interface Cylinder3dViewOptions {
  /** When false, cylinders are not drawn (default bars show). @default true */
  enabled?: boolean;
  /** Vertical tilt in degrees. @default 15 */
  alpha?: number;
  /** Horizontal rotation in degrees. @default 15 */
  beta?: number;
  /** Scene depth for the 3D box / cylinder thickness. @default 50 */
  depth?: number;
  /**
   * Perspective distance — larger values flatten the 3D skew.
   * @default 25
   */
  viewDistance?: number;
}

const PLUGIN_ID = "rdsCylinder3d";

const CYLINDER_MOBILE_MAX_WIDTH = Number.parseInt(
  extendedBreakpointTokens["480"],
  10,
);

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

function applyCylinderMobileLayout(chart: CylinderChart): boolean {
  const mobile = isCylinderMobile(chart);
  const wasMobile = chart.$rdsCylinderMobile === true;
  const needsUpdate = chart.$rdsCylinderMobile !== mobile;
  chart.$rdsCylinderMobile = mobile;

  const yScale = chart.options.scales?.y;
  if (yScale && typeof yScale === "object") {
    if (!yScale.ticks) yScale.ticks = {};
    // Hide flat 2D tick text while keeping tick calculation & left margin;
    // drawScene renders the tick labels aligned with the 3D front-left edge.
    yScale.ticks.color = "transparent";
    if (mobile || wasMobile) {
      yScale.ticks.maxTicksLimit = mobile ? 5 : undefined;
    }
  }

  const xScale = chart.options.scales?.x as { title?: { display?: boolean; color?: string } } | undefined;
  if (xScale?.title?.display) {
    // Hide flat 2D x-axis title while keeping bottom margin;
    // drawScene renders it centered under the 3D floor's front edge.
    xScale.title.color = "transparent";
  }

  if (mobile) {
    if (chart.$rdsCylinderDesktopPadding === undefined) {
      chart.$rdsCylinderDesktopPadding = chart.options.layout?.padding ?? null;
    }
    if (!chart.options.layout) chart.options.layout = {};
    const c3d = componentTokens.chart.cylinder3d;
    chart.options.layout.padding = {
      top: Number(c3d.mobilePaddingTop),
      right: Number(c3d.mobilePaddingRight),
      bottom: Number(c3d.mobilePaddingBottom),
      left: Number(c3d.mobilePaddingLeft),
    };
  } else if (wasMobile && chart.$rdsCylinderDesktopPadding !== undefined) {
    if (!chart.options.layout) chart.options.layout = {};
    chart.options.layout.padding = (chart.$rdsCylinderDesktopPadding ?? undefined) as never;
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

function createProjector(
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
  const H = mobile ? Math.min(rawH, W * 0.95) : rawH;
  const D = Math.max(depth, 1) * (mobile ? 1.1 : 1.6);
  const vd = Math.max(viewDistance, 1) * Math.max(W, H) * 0.08;

  const rawProject = (u: number, v: number, w: number): Pt => {
    const x = (u - 0.5) * W;
    const y = (0.5 - v) * H;
    const z = (w - 0.5) * D;

    const x1 = x * cosB + z * sinB;
    const z1 = -x * sinB + z * cosB;

    const y2 = y * cosA - z1 * sinA;
    const z2 = y * sinA + z1 * cosA;

    const scale = vd / Math.max(vd + z2, vd * 0.25);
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

  const padLeft = mobile ? 4 : 8;
  const padRight = mobile ? 6 : 12;
  const padTop = mobile ? 6 : 10;
  const padBottom = mobile ? 14 : 20;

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
    ellipseRatio: Math.min(0.72, 0.32 + Math.abs(sinA) * 0.65),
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

  const ry = Math.max(2.5, radius * ellipseRatio);
  const topY = Math.min(top, bottom);
  const drawTop = bottom - topY < 1 ? bottom - 1 : topY;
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
  ctx.ellipse(cx, bottom - 1, radius * 1.05, Math.max(1.5, ry * 0.45), 0, 0, Math.PI * 2);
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
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(capEdge, 0.75);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(
    cx - radius * 0.2,
    drawTop - ry * 0.12,
    radius * 0.4,
    ry * 0.35,
    -0.25,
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
  ctx.lineWidth = 1;
  ctx.strokeStyle = gridStroke;

  strokePath(ctx, [bbl, bbr, tbr, tbl]);
  strokePath(ctx, [bfl, bbl, tbl, tfl]);
  strokePath(ctx, [bfl, bfr, bbr, bbl]);

  const scaleTop = yScale.top;
  const scaleBottom = yScale.bottom;
  const mapYToUnit = (yPix: number): number =>
    (scaleBottom - yPix) / Math.max(scaleBottom - scaleTop, 1);

  const tickFontPx = mobile ? 9 : 11;
  ctx.font = `${tickFontPx}px ${getCSSVar("--rds-font-family-base", "sans-serif")}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = textMuted;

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
    ctx.fillText(tickLabel, frontLeft.x - (mobile ? 6 : 10), frontLeft.y);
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
  const hitPad = 6;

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
        ? Math.max(3, Math.min(seriesSlot / 4.2, 8))
        : Math.max(5, Math.min(seriesSlot / 3.6, 12));
      const color = resolveBarColor(chart, datasetIndex, index);

      drawCylinder(ctx, cx, colTop, floorY, radius, ellipseRatio, color);

      const visualTop = value === 0 ? floorY - 1 : Math.min(colTop, floorY - 1);

      // Anchor Chart.js's tooltip caret to the 3D cylinder top instead of the flat 2D bar position.
      element.tooltipPosition = () => ({ x: cx, y: visualTop });

      hits.push({
        datasetIndex,
        index,
        left: cx - radius - hitPad,
        right: cx + radius + hitPad,
        top: visualTop - hitPad,
        bottom: floorY + hitPad,
        tipX: cx,
        tipY: visualTop,
      });
    });
  });

  (chart as CylinderChart).$rdsCylinderHits = hits;

  ctx.strokeStyle = gridStroke;
  ctx.lineWidth = 1;
  strokePath(ctx, [bfl, bfr], false);

  ctx.fillStyle = textMuted;
  const labelFontPx = mobile ? 8 : 11;
  ctx.font = `${labelFontPx}px ${getCSSVar("--rds-font-family-base", "sans-serif")}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const labelAngle = mobile ? (-35 * Math.PI) / 180 : 0;
  labels.forEach((label, index) => {
    const text = String(label);
    const u = (index + 0.5) / count;
    const anchor = project(u, 0, 0);
    const x = anchor.x;
    const y = anchor.y + (mobile ? 6 : 10);
    ctx.save();
    ctx.translate(x, y);
    if (labelAngle !== 0) ctx.rotate(labelAngle);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  });

  const xTitleOpts = (chart.options.scales?.x as { title?: { display?: boolean; text?: string | string[] } } | undefined)?.title;
  if (xTitleOpts?.display && xTitleOpts.text) {
    const titleText = Array.isArray(xTitleOpts.text) ? xTitleOpts.text.join(" ") : String(xTitleOpts.text);
    const centerX = (bfl.x + bfr.x) / 2;
    const titleY = Math.max(bfl.y, bfr.y) + (mobile ? 28 : 32);
    ctx.fillStyle = getCSSVar("--rds-text-primary") || textMuted;
    ctx.font = `${mobile ? 11 : 12}px ${getCSSVar("--rds-font-family-base", "sans-serif")}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(titleText, centerX, titleY);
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

