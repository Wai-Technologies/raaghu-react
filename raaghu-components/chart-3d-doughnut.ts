import { CHART_SERIES_VARS, getCSSVar } from './chart-utils';

/** One resolved slice ready for the 3D doughnut scene. */
export interface Chart3DDoughnutSlice {
  label: string;
  value: number;
  color: string;
}

/** Screen-space callout for external colour-name labels. */
export interface Chart3DCallout {
  index: number;
  label: string;
  color: string;
  value: number;
  rimX: number;
  rimY: number;
  elbowX: number;
  elbowY: number;
  labelX: number;
  labelY: number;
  alignRight: boolean;
}

/** Payload when the pointer hovers a slice. */
export interface Chart3DHoverInfo {
  index: number;
  label: string;
  value: number;
  color: string;
  localX: number;
  localY: number;
}

export interface Chart3DDoughnutSceneOptions {
  slices: Chart3DDoughnutSlice[];
  /** Tilt in degrees. @default 45 */
  alpha?: number;
  /** Extrusion depth units (depth prop / 80). @default 0.55 */
  extrusion?: number;
  /**
   * Inner hole size. Prefer this over `innerRadiusRatio` so px values
   * resolve against the live radius.
   */
  innerSize?: number | string;
  /** Inner radius as a 0–1 ratio of the outer radius. @default 0.5 */
  innerRadiusRatio?: number;
  /** Gap between slices in radians. @default 0 */
  padAngle?: number;
  /** Slowly rotate the doughnut (honours prefers-reduced-motion). @default false */
  autoRotate?: boolean;
  /** Draw external callout labels. @default true */
  showDataLabels?: boolean;
  /**
   * Enable slice hover highlight. Does not change alpha/depth/3D tilt.
   * @default true
   */
  enableHover?: boolean;
  /**
   * Preset frame scale (Small / Medium / Large). Required on narrow viewports
   * where `min(width, height)` alone cannot differentiate sizes.
   * @default 'medium'
   */
  presetSize?: 'small' | 'medium' | 'large';
  onCalloutsChange?: (callouts: Chart3DCallout[]) => void;
  onHoverChange?: (info: Chart3DHoverInfo | null) => void;
}

export interface Chart3DDoughnutScene {
  mount: (container: HTMLElement) => void;
  update: (options: Chart3DDoughnutSceneOptions) => void;
  resize: () => void;
  getCallouts: () => Chart3DCallout[];
  destroy: () => void;
}

interface SliceArc {
  label: string;
  color: string;
  sideColor: string;
  hoverColor: string;
  value: number;
  start: number;
  end: number;
  mid: number;
  index: number;
}

interface LayoutCache {
  cx: number;
  cy: number;
  outerRx: number;
  outerRy: number;
  innerRx: number;
  innerRy: number;
  depthY: number;
  arcs: SliceArc[];
}

const DEG = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const HOVER_EXPLODE = 16;
const INACTIVE_OPACITY = 0.25;
const ACTIVE_OPACITY = 1;

let colorParseCtx: CanvasRenderingContext2D | null = null;
const rgbCache = new Map<string, [number, number, number] | null>();

function clearColorCache(): void {
  rgbCache.clear();
}

function getColorParseCtx(): CanvasRenderingContext2D | null {
  if (colorParseCtx) return colorParseCtx;
  if (typeof document === 'undefined') return null;
  const el = document.createElement('canvas');
  el.width = 1;
  el.height = 1;
  colorParseCtx = el.getContext('2d');
  return colorParseCtx;
}

function resolveCssColorValue(
  input: string,
  fallback = 'var(--rds-chart-axis)',
): string {
  if (input.includes('var(')) {
    const match = input.match(/var\(([^,)]+)(?:,\s*([^)]+))?\)/);
    if (match) {
      const varName = match[1].trim();
      const varFallback = match[2]?.trim();
      const resolved = getCSSVar(varName, varFallback || '');
      if (resolved) return resolved;
      if (varFallback && !varFallback.includes('var(')) return varFallback;
      return getCSSVar('--rds-chart-axis', getCSSVar('--rds-text-secondary', '')) || input;
    }
  }
  return input || getCSSVar('--rds-chart-axis', getCSSVar('--rds-text-secondary', '')) || fallback;
}

function parseRgb(input: string): [number, number, number] | null {
  const resolved = resolveCssColorValue(input);
  if (rgbCache.has(resolved)) return rgbCache.get(resolved) ?? null;
  const ctx = getColorParseCtx();
  if (!ctx) {
    rgbCache.set(resolved, null);
    return null;
  }
  ctx.fillStyle = getCSSVar('--rds-color-black', 'black');
  ctx.fillStyle = resolved;
  const hex = /^#([0-9a-f]{6})$/i.exec(ctx.fillStyle);
  if (!hex) {
    rgbCache.set(resolved, null);
    return null;
  }
  const n = Number.parseInt(hex[1], 16);
  const rgb: [number, number, number] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  rgbCache.set(resolved, rgb);
  return rgb;
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
}

function darkenColor(input: string, amount = 0.22): string {
  const rgb = parseRgb(input);
  if (!rgb) return resolveCssColorValue(input);
  return toHex(rgb[0] * (1 - amount), rgb[1] * (1 - amount), rgb[2] * (1 - amount));
}

function mixTowardWhite(input: string, amount = 0.18): string {
  const rgb = parseRgb(input);
  if (!rgb) return resolveCssColorValue(input);
  return toHex(
    rgb[0] + (255 - rgb[0]) * amount,
    rgb[1] + (255 - rgb[1]) * amount,
    rgb[2] + (255 - rgb[2]) * amount,
  );
}

function withAlpha(input: string, alpha: number): string {
  const rgb = parseRgb(input);
  if (!rgb) return input;
  const a = Math.min(Math.max(alpha, 0), 1);
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${a})`;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function buildArcs(slices: Chart3DDoughnutSlice[], padAngle: number): SliceArc[] {
  const values = slices.map((s) => Math.max(0, s.value));
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return [];

  let angle = -Math.PI / 2;
  const arcs: SliceArc[] = [];

  slices.forEach((slice, index) => {
    const value = values[index];
    if (value <= 0) return;
    const sweep = (value / total) * TWO_PI;
    const start = angle + padAngle / 2;
    const end = angle + sweep - padAngle / 2;
    angle += sweep;
    if (end <= start) return;
    const color = resolveCssColorValue(
      slice.color || CHART_SERIES_VARS[index % CHART_SERIES_VARS.length],
    );
    arcs.push({
      label: slice.label,
      color,
      sideColor: darkenColor(color, 0.2),
      hoverColor: mixTowardWhite(color, 0.16),
      value: slice.value,
      start,
      end,
      mid: (start + end) / 2,
      index,
    });
  });

  return arcs;
}

function ellipsePoint(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
): { x: number; y: number } {
  return {
    x: cx + Math.cos(angle) * rx,
    y: cy + Math.sin(angle) * ry,
  };
}

function ellipseArcSteps(delta: number): number {
  return Math.max(24, Math.ceil((Math.abs(delta) / TWO_PI) * 180));
}

function drawEllipseArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  start: number,
  end: number,
  anticlockwise = false,
): void {
  const delta = anticlockwise ? start - end : end - start;
  const steps = ellipseArcSteps(delta);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const angle = anticlockwise ? start - delta * t : start + delta * t;
    const p = ellipsePoint(cx, cy, rx, ry, angle);
    ctx.lineTo(p.x, p.y);
  }
}

function sampleArcAngles(start: number, end: number): number[] {
  let sweep = end - start;
  while (sweep < 0) sweep += TWO_PI;
  while (sweep > TWO_PI) sweep -= TWO_PI;
  const steps = ellipseArcSteps(sweep);
  const angles: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    angles.push(start + (sweep * i) / steps);
  }
  return angles;
}

function normalizeAngle(angle: number): number {
  let a = angle % TWO_PI;
  if (a < -Math.PI) a += TWO_PI;
  if (a >= Math.PI) a -= TWO_PI;
  return a;
}

function angleInSlice(angle: number, start: number, end: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(start);
  const e = normalizeAngle(end);
  if (s <= e) return a >= s && a <= e;
  return a >= s || a <= e;
}

function hitTestSlice(
  layout: LayoutCache,
  x: number,
  y: number,
  hoveredIndex: number | null,
): SliceArc | null {
  const { cx, cy, outerRx, outerRy, innerRx, depthY, arcs } = layout;
  if (outerRx <= 0 || outerRy <= 0) return null;
  const innerR = innerRx / Math.max(outerRx, 1);
  const wallPad = Math.max(outerRx * 0.1, 8);

  const ordered =
    hoveredIndex === null
      ? arcs
      : [...arcs].sort((a, b) => {
          if (a.index === hoveredIndex) return -1;
          if (b.index === hoveredIndex) return 1;
          return 0;
        });

  for (const arc of ordered) {
    const explode = hoveredIndex === arc.index ? HOVER_EXPLODE : 0;
    const ox = cx + Math.cos(arc.mid) * explode;
    const oy = cy + Math.sin(arc.mid) * explode;
    const angle = Math.atan2((y - oy) / outerRy, (x - ox) / outerRx);
    if (!angleInSlice(angle, arc.start, arc.end)) continue;

    const nx = (x - ox) / outerRx;
    const ny = (y - oy) / outerRy;
    const r = Math.hypot(nx, ny);
    if (r <= 1.02 && r >= innerR * 0.98) return arc;

    if (depthY > 0) {
      const rim = ellipsePoint(ox, oy, outerRx, outerRy, angle);
      if (y >= rim.y - 1 && y <= rim.y + depthY + 2 && Math.abs(x - rim.x) <= wallPad) {
        return arc;
      }
      const innerRim = ellipsePoint(ox, oy, innerRx, (innerRx / outerRx) * outerRy, angle);
      if (
        y >= innerRim.y - 1 &&
        y <= innerRim.y + depthY + 2 &&
        Math.abs(x - innerRim.x) <= wallPad
      ) {
        return arc;
      }
    }
  }
  return null;
}

/** Canvas 2D 3D doughnut scene (tilt, depth, hole, hover, callouts). */
export function createChart3DDoughnutScene(
  initial: Chart3DDoughnutSceneOptions,
): Chart3DDoughnutScene {
  const canvas =
    typeof document !== 'undefined'
      ? document.createElement('canvas')
      : (null as unknown as HTMLCanvasElement);
  const ctx = canvas?.getContext?.('2d') ?? null;

  let options: Chart3DDoughnutSceneOptions = { ...initial };
  let callouts: Chart3DCallout[] = [];
  let container: HTMLElement | null = null;
  let frameId = 0;
  let destroyed = false;
  let rotation = 0;
  let hoveredIndex: number | null = null;
  let layout: LayoutCache | null = null;

  /**
   * Cylinder wall as continuous bands (not per-step quads).
   * Quad tessellation left vertical “stripe” lines when slices go translucent on hover.
   * `facingSign` > 0 → outer wall (front); < 0 → inner hole.
   */
  const drawCylinderWall = (
    start: number,
    end: number,
    ox: number,
    oy: number,
    rx: number,
    ry: number,
    depthY: number,
    fill: string,
    facingSign: 1 | -1,
  ) => {
    if (!ctx || rx <= 0 || ry <= 0 || depthY <= 0) return;
    const angles = sampleArcAngles(start, end);
    ctx.fillStyle = fill;

    let runStart: number | null = null;
    const flush = (runEnd: number) => {
      if (runStart === null || !ctx) return;
      const a0 = runStart;
      const a1 = runEnd;
      const t0 = ellipsePoint(ox, oy, rx, ry, a0);
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      drawEllipseArc(ctx, ox, oy, rx, ry, a0, a1);
      const t1 = ellipsePoint(ox, oy, rx, ry, a1);
      ctx.lineTo(t1.x, t1.y + depthY);
      drawEllipseArc(ctx, ox, oy + depthY, rx, ry, a1, a0, true);
      ctx.closePath();
      ctx.fill();
      runStart = null;
    };

    for (let i = 0; i < angles.length - 1; i += 1) {
      const mid = (angles[i] + angles[i + 1]) / 2;
      const visible = Math.sin(mid) * facingSign > 0.02;
      if (visible) {
        if (runStart === null) runStart = angles[i];
      } else if (runStart !== null) {
        flush(angles[i]);
      }
    }
    if (runStart !== null) flush(angles[angles.length - 1]);
  };

  const drawOuterWall = (
    arc: SliceArc,
    ox: number,
    oy: number,
    outerRx: number,
    outerRy: number,
    depthY: number,
    fill: string,
  ) => {
    drawCylinderWall(arc.start, arc.end, ox, oy, outerRx, outerRy, depthY, fill, 1);
  };

  const drawInnerWall = (
    arc: SliceArc,
    ox: number,
    oy: number,
    innerRx: number,
    innerRy: number,
    depthY: number,
    fill: string,
  ) => {
    if (innerRx <= 0) return;
    drawCylinderWall(arc.start, arc.end, ox, oy, innerRx, innerRy, depthY, fill, -1);
  };

  /**
   * Radial cut face — only when slices are gapped (`padAngle`) or exploded on hover.
   * Drawing these on a continuous pie creates the hard vertical “shadow” seam.
   */
  const drawRadialEdge = (
    angle: number,
    ox: number,
    oy: number,
    outerRx: number,
    outerRy: number,
    innerRx: number,
    innerRy: number,
    depthY: number,
    fill: string,
  ) => {
    if (!ctx) return;
    const o = ellipsePoint(ox, oy, outerRx, outerRy, angle);
    const i = ellipsePoint(ox, oy, innerRx, innerRy, angle);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(o.x, o.y + depthY);
    ctx.lineTo(i.x, i.y + depthY);
    ctx.lineTo(i.x, i.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  const drawTop = (
    arc: SliceArc,
    ox: number,
    oy: number,
    outerRx: number,
    outerRy: number,
    innerRx: number,
    innerRy: number,
    fill: string,
    strokeRim = true,
  ) => {
    if (!ctx) return;
    const oStart = ellipsePoint(ox, oy, outerRx, outerRy, arc.start);
    ctx.beginPath();
    ctx.moveTo(oStart.x, oStart.y);
    drawEllipseArc(ctx, ox, oy, outerRx, outerRy, arc.start, arc.end);
    if (innerRx > 0) {
      const iEnd = ellipsePoint(ox, oy, innerRx, innerRy, arc.end);
      ctx.lineTo(iEnd.x, iEnd.y);
      drawEllipseArc(ctx, ox, oy, innerRx, innerRy, arc.end, arc.start, true);
    } else {
      ctx.lineTo(ox, oy);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    // Rim stroke only when fully opaque — translucent hover makes strokes read as lines.
    if (!strokeRim) return;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const o0 = ellipsePoint(ox, oy, outerRx, outerRy, arc.start);
    ctx.moveTo(o0.x, o0.y);
    drawEllipseArc(ctx, ox, oy, outerRx, outerRy, arc.start, arc.end);
    ctx.stroke();
    if (innerRx > 0) {
      ctx.beginPath();
      const i0 = ellipsePoint(ox, oy, innerRx, innerRy, arc.start);
      ctx.moveTo(i0.x, i0.y);
      drawEllipseArc(ctx, ox, oy, innerRx, innerRy, arc.start, arc.end);
      ctx.stroke();
    }
  };

  const syncCallouts = (arcs: SliceArc[], force = false) => {
    if (!layout) return;
    if (options.showDataLabels === false) {
      if (callouts.length || force) {
        callouts = [];
        options.onCalloutsChange?.(callouts);
      }
      return;
    }

    const { cx, cy, outerRx, outerRy, depthY } = layout;
    const width = container?.clientWidth ?? 0;
    const height = container?.clientHeight ?? 0;
    const isNarrow = width > 0 && width < 420;
    const labelGap = isNarrow ? 16 : 18;
    const edgePad = isNarrow ? 4 : 16;
    // Keep colour names (Green / Orange / …) clear of the 3D rim on mobile.
    const rimClear = isNarrow ? 14 : 8;
    const rimLeft = cx - outerRx - rimClear;
    const rimRight = cx + outerRx + rimClear;
    const draft = arcs.map((arc) => {
      const sinMid = Math.sin(arc.mid);
      const cosMid = Math.cos(arc.mid);
      const bottomFactor = Math.max(sinMid, 0);
      const isBottom = bottomFactor > 0.55;
      const alignRight = cosMid >= 0;
      const elbowRx =
        outerRx * (isNarrow ? (isBottom ? 1.3 : 1.26) : isBottom ? 1.32 : 1.22);
      const elbowRy =
        outerRy * (isNarrow ? (isBottom ? 1.34 : 1.28) : isBottom ? 1.36 : 1.26);
      const rim = ellipsePoint(cx, cy, outerRx * 0.98, outerRy * 0.98, arc.mid);
      const elbow = ellipsePoint(cx, cy, elbowRx, elbowRy, arc.mid);
      const labelPad = isNarrow
        ? isBottom
          ? 18
          : 16
        : isBottom
          ? 28
          : 22;
      // Bottom labels (Yellow) clear the extrusion, but stay beside the slice — not under it.
      const depthClear = isBottom ? depthY * 0.55 + (isNarrow ? 12 : 16) : 0;
      let labelX = alignRight ? elbow.x + labelPad : elbow.x - labelPad;
      const labelY = elbow.y + depthClear;
      if (width > 0) {
        if (alignRight) {
          // Anchor at text start — must sit right of the rim.
          labelX = Math.max(labelX, rimRight);
          labelX = Math.min(labelX, width - edgePad);
        } else {
          // Anchor at text end (translate -100%) — must sit left of the rim.
          labelX = Math.min(labelX, rimLeft);
          labelX = Math.max(labelX, edgePad);
        }
      }
      return {
        index: arc.index,
        label: arc.label,
        color: arc.color,
        value: arc.value,
        rimX: rim.x,
        rimY: rim.y,
        elbowX: elbow.x,
        elbowY: elbow.y + depthClear * 0.25,
        labelX,
        labelY,
        alignRight,
      };
    });

    const placeStack = (side: Chart3DCallout[]) => {
      const sorted = [...side].sort((a, b) => a.labelY - b.labelY);
      for (let i = 1; i < sorted.length; i += 1) {
        const prev = sorted[i - 1];
        const cur = sorted[i];
        if (cur.labelY - prev.labelY < labelGap) {
          cur.labelY = prev.labelY + labelGap;
          cur.elbowY = cur.labelY;
        }
      }
      for (let i = sorted.length - 2; i >= 0; i -= 1) {
        const nextItem = sorted[i + 1];
        const cur = sorted[i];
        if (nextItem.labelY - cur.labelY < labelGap) {
          cur.labelY = nextItem.labelY - labelGap;
          cur.elbowY = cur.labelY;
        }
      }
      const minY = 14;
      const maxY = Math.max(height - 10, minY);
      sorted.forEach((c) => {
        c.labelY = Math.min(Math.max(c.labelY, minY), maxY);
        c.elbowY = c.labelY;
        if (width > 0) {
          if (c.alignRight) {
            c.labelX = Math.max(c.labelX, rimRight);
            c.labelX = Math.min(c.labelX, width - edgePad);
          } else {
            // Prefer rim clearance over pulling Green/Orange onto the doughnut.
            c.labelX = Math.min(c.labelX, rimLeft);
            c.labelX = Math.max(c.labelX, edgePad);
          }
        }
      });
      return sorted;
    };

    const next = [
      ...placeStack(draft.filter((c) => c.alignRight)),
      ...placeStack(draft.filter((c) => !c.alignRight)),
    ];
    callouts = next;
    options.onCalloutsChange?.(callouts);
  };

  const paint = (opts?: { syncLabels?: boolean }) => {
    if (!ctx || !container) return;

    const width = Math.max(container.clientWidth || 1, 1);
    const height = Math.max(container.clientHeight || 1, 1);
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const alphaDeg = options.alpha ?? 45;
    const alpha = Math.min(Math.max(alphaDeg, 1), 89) * DEG;
    const depthPx = Math.max((options.extrusion ?? 0.55) * 80, 16);
    const padAngle = Math.max(options.padAngle ?? 0, 0);

    // Framing: presetSize sets a clear Small / Medium / Large step.
    // On narrow viewports width caps the box, so scale by preset — and clamp
    // so the ring never touches the left/right edges (mobile overflow).
    const frameBox = Math.min(width, height);
    const labelsOn = options.showDataLabels !== false;
    const preset = options.presetSize ?? 'medium';
    const isNarrow = width < 420;
    // With callouts on mobile, leave side gutters so Green / Orange stay readable.
    const PRESET_SCALE = {
      small: labelsOn ? (isNarrow ? 0.18 : 0.26) : isNarrow ? 0.28 : 0.32,
      medium: labelsOn ? (isNarrow ? 0.22 : 0.32) : isNarrow ? 0.34 : 0.38,
      large: labelsOn ? (isNarrow ? 0.26 : 0.36) : isNarrow ? 0.4 : 0.44,
    } as const;
    const frameScale = PRESET_SCALE[preset];
    const maxRx = labelsOn && isNarrow ? width * 0.28 : width * 0.4;
    const rx = Math.min(frameBox * frameScale, maxRx);
    const ry = rx * Math.cos(alpha);
    const depthY = Math.min(depthPx * Math.sin(alpha), rx * 0.55);
    const cx = width / 2;
    const cy = height / 2 - depthY * 0.12;

    const arcs = buildArcs(options.slices, padAngle).map((arc) => ({
      ...arc,
      start: arc.start + rotation,
      end: arc.end + rotation,
      mid: arc.mid + rotation,
    }));

    const outerRx = rx;
    const outerRy = ry;
    const innerRx =
      options.innerSize !== undefined
        ? resolveInnerRadiusPx(options.innerSize, rx)
        : rx * Math.min(Math.max(options.innerRadiusRatio ?? 0.5, 0), 0.9);
    const innerRy = outerRy * (innerRx / Math.max(outerRx, 1));

    layout = { cx, cy, outerRx, outerRy, innerRx, innerRy, depthY, arcs };

    if (arcs.length === 0) {
      syncCallouts([], true);
      return;
    }

    const hovering = hoveredIndex !== null;
    const sideOrder = [...arcs].sort((a, b) => {
      const aPri = hovering && a.index === hoveredIndex ? 1 : 0;
      const bPri = hovering && b.index === hoveredIndex ? 1 : 0;
      if (aPri !== bPri) return aPri - bPri;
      return Math.sin(a.mid) - Math.sin(b.mid);
    });

    const drawSlice = (arc: SliceArc, faces: 'sides' | 'top') => {
      const hovered = hoveredIndex === arc.index;
      const opacity = hovering
        ? hovered
          ? ACTIVE_OPACITY
          : INACTIVE_OPACITY
        : ACTIVE_OPACITY;
      const explode = hovered ? HOVER_EXPLODE : 0;
      const ox = cx + Math.cos(arc.mid) * explode;
      const oy = cy + Math.sin(arc.mid) * explode;
      const baseTop = hovered ? arc.hoverColor : arc.color;
      const baseSide = hovered ? darkenColor(arc.hoverColor, 0.18) : arc.sideColor;
      const top = withAlpha(baseTop, opacity);
      const side = withAlpha(baseSide, opacity);
      const edge = withAlpha(darkenColor(baseTop, 0.14), opacity);

      if (faces === 'sides') {
        // Gaps only — never draw radial cut faces on hover (they show as vertical lines).
        if (padAngle > 0.001) {
          drawRadialEdge(arc.start, ox, oy, outerRx, outerRy, innerRx, innerRy, depthY, edge);
          drawRadialEdge(arc.end, ox, oy, outerRx, outerRy, innerRx, innerRy, depthY, edge);
        }
        drawOuterWall(arc, ox, oy, outerRx, outerRy, depthY, side);
        drawInnerWall(
          arc,
          ox,
          oy,
          innerRx,
          innerRy,
          depthY,
          withAlpha(darkenColor(baseTop, 0.26), opacity),
        );
        return;
      }

      drawTop(arc, ox, oy, outerRx, outerRy, innerRx, innerRy, top, opacity >= 0.99);
    };

    sideOrder.forEach((arc) => drawSlice(arc, 'sides'));
    // Tops: inactive first, hovered last so the solid slice sits on top.
    const topOrder = hovering
      ? [...arcs].sort((a, b) => {
          if (a.index === hoveredIndex) return 1;
          if (b.index === hoveredIndex) return -1;
          return 0;
        })
      : arcs;
    topOrder.forEach((arc) => drawSlice(arc, 'top'));

    if (opts?.syncLabels !== false) {
      syncCallouts(arcs);
    }
  };

  const emitHover = (next: number | null, localX = 0, localY = 0) => {
    if (next === null || !layout) {
      options.onHoverChange?.(null);
      return;
    }
    const arc = layout.arcs.find((a) => a.index === next);
    if (!arc) {
      options.onHoverChange?.(null);
      return;
    }
    options.onHoverChange?.({
      index: arc.index,
      label: arc.label,
      value: arc.value,
      color: arc.color,
      localX,
      localY,
    });
  };

  const setHovered = (next: number | null, localX = 0, localY = 0) => {
    if (hoveredIndex === next) {
      // Same slice: only refresh pointer position for the tooltip ref (no repaint).
      if (next !== null) emitHover(next, localX, localY);
      return;
    }
    hoveredIndex = next;
    paint({ syncLabels: false });
    emitHover(next, localX, localY);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!container || !layout || options.enableHover === false) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const hit = hitTestSlice(layout, x, y, hoveredIndex);
    setHovered(hit ? hit.index : null, x, y);
    canvas.style.cursor = hit ? 'pointer' : 'default';
  };

  const onPointerLeave = () => {
    setHovered(null);
    if (canvas) canvas.style.cursor = 'default';
  };

  const stopLoop = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
  };

  const renderFrame = () => {
    if (destroyed) return;
    if (options.autoRotate && !prefersReducedMotion()) {
      rotation += 0.008;
      // Skip React callout sync while spinning to avoid 60fps re-renders.
      paint({ syncLabels: false });
      frameId = requestAnimationFrame(renderFrame);
    } else {
      frameId = 0;
      paint();
    }
  };

  const startLoopIfNeeded = () => {
    if (
      options.autoRotate &&
      !prefersReducedMotion() &&
      !frameId &&
      !destroyed
    ) {
      frameId = requestAnimationFrame(renderFrame);
    }
  };

  return {
    mount(nextContainer) {
      container = nextContainer;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      container.replaceChildren(canvas);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerleave', onPointerLeave);
      stopLoop();
      paint();
      startLoopIfNeeded();
    },
    update(next) {
      const prevCallouts = options.onCalloutsChange;
      const prevHover = options.onHoverChange;
      const prevEnableHover = options.enableHover !== false;
      options = {
        ...next,
        onCalloutsChange: next.onCalloutsChange ?? prevCallouts,
        onHoverChange: next.onHoverChange ?? prevHover,
      };
      clearColorCache();
      if (options.enableHover === false && (hoveredIndex !== null || prevEnableHover)) {
        hoveredIndex = null;
        options.onHoverChange?.(null);
      }
      if (!options.autoRotate || prefersReducedMotion()) stopLoop();
      paint();
      startLoopIfNeeded();
    },
    resize() {
      paint();
    },
    getCallouts: () => callouts,
    destroy() {
      destroyed = true;
      stopLoop();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      if (canvas.parentElement) {
        canvas.parentElement.removeChild(canvas);
      }
      container = null;
      callouts = [];
      layout = null;
    },
  };
}

/** Resolves `innerSize` against the live outer radius (px). Numbers > 1 are diameter px. */
export function resolveInnerRadiusPx(
  innerSize: number | string | undefined,
  outerRx: number,
): number {
  if (innerSize === undefined) return outerRx * 0.5;
  if (typeof innerSize === 'string') {
    const trimmed = innerSize.trim();
    if (trimmed.endsWith('%')) {
      const pct = Number.parseFloat(trimmed.slice(0, -1));
      return Number.isFinite(pct)
        ? Math.min(Math.max((pct / 100) * outerRx, 0), outerRx * 0.95)
        : outerRx * 0.5;
    }
    const asNumber = Number.parseFloat(trimmed);
    return Number.isFinite(asNumber)
      ? resolveInnerRadiusPx(asNumber, outerRx)
      : outerRx * 0.5;
  }
  if (innerSize <= 1) {
    return Math.min(Math.max(innerSize * outerRx, 0), outerRx * 0.95);
  }
  return Math.min(Math.max(innerSize / 2, 0), outerRx * 0.95);
}

/** Maps `depth` (e.g. 45) into scene extrusion units (* 80 → px). */
export function resolveExtrusion(depth: number | undefined): number {
  if (depth === undefined) return 0.55;
  return Math.min(Math.max(depth / 80, 0.15), 1.4);
}
