import type { Chart, Plugin } from "chart.js";
import { BarElement } from "chart.js";
import { extendedBreakpointTokens } from "../../raaghu-react-themes/tokens/design-tokens";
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

/** Match `--rds-breakpoint-480` / `extendedBreakpointTokens['480']`. */
const CYLINDER_MOBILE_MAX_WIDTH = Number.parseInt(
  extendedBreakpointTokens["480"],
  10,
);

type Rgba = { r: number; g: number; b: number; a: number };
type Pt = { x: number; y: number };

/** Hit box for a drawn cylinder (Chart.js bars are remapped into the 3D box). */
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

/**
 * Mobile-only tick density. Does not overwrite consumer fonts, title, subtitle,
 * axis titles, or layout padding.
 */
function applyCylinderMobileLayout(chart: CylinderChart): boolean {
  const mobile = isCylinderMobile(chart);
  const needsUpdate = chart.$rdsCylinderMobile !== mobile;
  chart.$rdsCylinderMobile = mobile;

  const yScale = chart.options.scales?.y;
  if (yScale && typeof yScale === "object") {
    if (!yScale.ticks) yScale.ticks = {};
    yScale.ticks.maxTicksLimit = mobile ? 5 : undefined;
  }

  return needsUpdate;
}

/** Resolve `var(--rds-…)` (and plain colours) to a canvas-paintable value. */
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

/**
 * Map alpha/beta/depth/viewDistance onto screen skew for the 3D box.
 * `depth` is relative to the plot (not raw px). Larger `viewDistance` flattens skew.
 */
function skewFromView(
  alphaDeg: number,
  betaDeg: number,
  depth: number,
  viewDistance: number,
  plotWidth: number,
  plotHeight: number,
  mobile: boolean,
) {
  const alpha = (alphaDeg * Math.PI) / 180;
  const beta = (betaDeg * Math.PI) / 180;
  const perspective = 25 / Math.max(viewDistance, 1);
  const depthFactor =
    (Math.max(depth, 1) / 50) * (mobile ? 0.62 : 1) * perspective;
  const base =
    Math.min(plotWidth, plotHeight) * (mobile ? 0.11 : 0.16) * depthFactor;
  const betaNorm = Math.sin(beta) / Math.sin((15 * Math.PI) / 180);
  const alphaNorm = Math.sin(alpha) / Math.sin((15 * Math.PI) / 180);
  const rawX = base * 1.15 * betaNorm;
  const rawY = base * alphaNorm;
  return {
    skewX: Math.min(
      plotWidth * (mobile ? 0.16 : 0.22),
      Math.max(plotWidth * (mobile ? 0.06 : 0.08), rawX),
    ),
    skewY: Math.min(
      plotHeight * (mobile ? 0.1 : 0.14),
      Math.max(plotHeight * (mobile ? 0.04 : 0.06), rawY),
    ),
    ellipseRatio: Math.min(0.72, 0.38 + Math.sin(alpha) * 0.55),
    depth,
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

function fillPath(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * Cylinder sitting ON the floor: upright body + elliptical top —
 * no bottom bulge hanging below the floor. Height follows the y-scale.
 */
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
  // Zero / near-zero: draw a flat disc so the category is still visible.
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

  // Soft contact oval on the floor (fully above the floor line — does not hang below).
  ctx.beginPath();
  ctx.ellipse(cx, bottom - 1, radius * 1.05, Math.max(1.5, ry * 0.45), 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba(foot, 0.35);
  ctx.fill();

  // Body: vertical sides flush to the floor (straight bottom, no underside bulge).
  ctx.beginPath();
  ctx.moveTo(cx - radius, drawTop);
  ctx.lineTo(cx - radius, bottom);
  ctx.lineTo(cx + radius, bottom);
  ctx.lineTo(cx + radius, drawTop);
  ctx.ellipse(cx, drawTop, radius, ry, 0, 0, Math.PI, true);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Cap
  ctx.beginPath();
  ctx.ellipse(cx, drawTop, radius, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba(cap);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(capEdge, 0.75);
  ctx.stroke();

  // Soft highlight on cap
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
  const { left, right, top, bottom, width, height } = chartArea;
  const { skewX, skewY, ellipseRatio } = skewFromView(
    alpha,
    beta,
    depth,
    viewDistance,
    width,
    height,
    mobile,
  );

  // Center the 3D front face in chartArea; reserve depth pad on the right/top.
  // Extra top inset so tall candle caps are not clipped by the box lid / title.
  const hInset = mobile ? 4 : 8;
  const vInsetTop = mobile ? 10 : 14;
  const vInsetBottom = mobile ? 6 : 8;
  const depthPadX = Math.max(skewX * (mobile ? 0.22 : 0.32), mobile ? 6 : 14);
  const depthPadY = Math.max(skewY * (mobile ? 0.22 : 0.32), mobile ? 6 : 10);
  const frontWidth = Math.max(0, right - left - hInset * 2 - depthPadX);
  const frontHeight = Math.max(
    0,
    bottom - top - vInsetTop - vInsetBottom - depthPadY,
  );
  const boxLeft = left + hInset + (right - left - hInset * 2 - depthPadX - frontWidth) / 2;
  const boxRight = boxLeft + frontWidth;
  const boxTop = top + vInsetTop;
  const boxBottom = boxTop + frontHeight;

  const bfl: Pt = { x: boxLeft, y: boxBottom };
  const bfr: Pt = { x: boxRight, y: boxBottom };
  const bbl: Pt = { x: boxLeft + skewX, y: boxBottom - skewY };
  const bbr: Pt = { x: boxRight + skewX, y: boxBottom - skewY };
  const tfl: Pt = { x: boxLeft, y: boxTop };
  const tfr: Pt = { x: boxRight, y: boxTop };
  const tbl: Pt = { x: boxLeft + skewX, y: boxTop - skewY };
  const tbr: Pt = { x: boxRight + skewX, y: boxTop - skewY };

  const gridStroke = getCSSVar("--rds-divider") || chartMutedColor();
  const textMuted = chartMutedColor();

  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = gridStroke;

  // Transparent faces — only grid edges (no solid chart background fill).
  const faceFill = getCSSVar("--rds-action-hover") || "transparent";
  fillPath(ctx, [bfl, bfr, bbr, bbl], faceFill);
  fillPath(ctx, [bfr, bbr, tbr, tfr], faceFill);

  strokePath(ctx, [bbl, bbr, tbr, tbl]);
  strokePath(ctx, [bfl, bfr, bbr, bbl]);
  strokePath(ctx, [bfr, bbr, tbr, tfr]);
  strokePath(ctx, [bfl, bbl], false);
  strokePath(ctx, [tfl, tbl], false);
  strokePath(ctx, [tbl, tfl, tfr, tbr]);

  // Map Chart.js y pixels into the 3D front face so grids and cylinders share one scale.
  const scaleTop = yScale.top;
  const scaleBottom = yScale.bottom;
  const mapYToBox = (yPix: number): number => {
    const t = (scaleBottom - yPix) / Math.max(scaleBottom - scaleTop, 1);
    return boxBottom - t * (boxBottom - boxTop);
  };

  // Horizontal grid from y ticks on back + right wall
  (yScale.ticks ?? []).forEach((tick) => {
    const yFront = mapYToBox(yScale.getPixelForValue(tick.value));
    if (yFront < boxTop - 2 || yFront > boxBottom + 2) return;
    const yBack = yFront - skewY;
    strokePath(
      ctx,
      [
        { x: boxLeft + skewX, y: yBack },
        { x: boxRight + skewX, y: yBack },
      ],
      false,
    );
    strokePath(
      ctx,
      [
        { x: boxRight + skewX, y: yBack },
        { x: boxRight, y: yFront },
      ],
      false,
    );
  });

  // Vertical grid on back wall + floor
  const labels = chart.data.labels ?? [];
  const count = Math.max(labels.length, 1);
  for (let i = 0; i <= count; i += 1) {
    const u = i / count;
    const xFront = boxLeft + (boxRight - boxLeft) * u;
    const xBack = xFront + skewX;
    strokePath(
      ctx,
      [
        { x: xBack, y: boxBottom - skewY },
        { x: xBack, y: boxTop - skewY },
      ],
      false,
    );
    strokePath(
      ctx,
      [
        { x: xBack, y: boxBottom - skewY },
        { x: xFront, y: boxBottom },
      ],
      false,
    );
  }

  // Sit halfway into the box depth so columns align with mid-depth grids.
  const midT = 0.5;
  const hits: CylinderHit[] = [];
  const hitPad = 6;

  const visibleDatasetIndexes = chart.data.datasets
    .map((_, datasetIndex) => datasetIndex)
    .filter((datasetIndex) => !chart.getDatasetMeta(datasetIndex).hidden);
  const seriesCount = Math.max(visibleDatasetIndexes.length, 1);
  const slot = (boxRight - boxLeft) / Math.max(count, 1);
  const seriesSlot = slot / seriesCount;

  visibleDatasetIndexes.forEach((datasetIndex, seriesSlotIndex) => {
    const meta = chart.getDatasetMeta(datasetIndex);

    meta.data.forEach((element, index) => {
      if (!(element instanceof BarElement)) return;
      const raw = chart.data.datasets[datasetIndex]?.data?.[index];
      const value = typeof raw === "number" ? raw : Number(raw);
      if (!Number.isFinite(value)) return;

      // Category + series offset so multiple datasets do not stack on one X.
      const u =
        (index + (seriesSlotIndex + 0.5) / seriesCount) / Math.max(count, 1);
      const cxFront = boxLeft + (boxRight - boxLeft) * u;
      const cx = cxFront + skewX * midT;

      // Same scale→box map as gridlines so a 100k cylinder meets the 100k line.
      const yValue = mapYToBox(yScale.getPixelForValue(value));
      const yZero = mapYToBox(yScale.getPixelForValue(0));
      const frontTop = Math.min(yValue, yZero);
      const frontBase = Math.max(yValue, yZero);
      const colTop = frontTop - skewY * midT;
      const floorY = frontBase - skewY * midT;

      const radius = mobile
        ? Math.max(3, Math.min(seriesSlot / 4.2, 8))
        : Math.max(5, Math.min(seriesSlot / 3.6, 12));
      const color = resolveBarColor(chart, datasetIndex, index);

      drawCylinder(ctx, cx, colTop, floorY, radius, ellipseRatio, color);

      const visualTop = value === 0 ? floorY - 1 : Math.min(colTop, floorY - 1);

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

  // Redraw floor front edge so candles sit cleanly on the plane (covers any base).
  ctx.strokeStyle = gridStroke;
  ctx.lineWidth = 1;
  strokePath(ctx, [bfl, bfr], false);

  // Age labels under the matching cylinder (same mid-depth X as each candle).
  // Mobile: keep labels horizontal (readable) — not the vertical -90° style.
  ctx.fillStyle = textMuted;
  const labelFontPx = mobile ? 8 : 11;
  ctx.font = `${labelFontPx}px ${getCSSVar("--rds-font-family-base", "sans-serif")}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const labelAngle = ((mobile ? -35 : -12) * Math.PI) / 180;
  labels.forEach((label, index) => {
    const text = String(label);
    const u = (index + 0.5) / count;
    // Match cylinder `cx` so each age sits under the same candle.
    const x = boxLeft + (boxRight - boxLeft) * u + skewX * midT;
    const y = boxBottom + (mobile ? 6 : 12);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(labelAngle);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Chart.js plugin that draws a 3D cylinder column chart:
 * perspective floor/walls and upright shaded cylindrical columns.
 * Hover uses custom hit-boxes (default bar geometry is not rewritten).
 */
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
      // Suppress default bars; cylinders are drawn in afterDatasetsDraw.
      return false;
    },
    afterDatasetsDraw(chart) {
      if (!enabled) return;
      drawScene(chart as Chart<"bar">, alpha, beta, depth, viewDistance);
    },
    /**
     * Cylinders are drawn offset from default bar positions, so built-in
     * intersect can miss. Hit-test our remapped boxes and drive the tooltip.
     */
    afterEvent(chart, args) {
      if (!enabled || args.replay) return;
      const event = args.event;
      if (!event) return;
      const type = event.type;
      if (type !== "mousemove" && type !== "mouseout" && type !== "click") return;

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

export { PLUGIN_ID as CYLINDER_3D_PLUGIN_ID };
