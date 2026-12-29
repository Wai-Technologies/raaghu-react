import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type HTMLAttributes,
  type Ref,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";
import clsx from "clsx";
import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ChartAccessibleAlternative, chartAccessibleDescribedBy } from "../chart-shared/chart-accessible-alternative";
import { CanvasStoreBridge, useCanvasResizeSync } from "../chart-3d-shared/chart-3d-canvas";
import { easeOutCubic } from "../chart-3d-shared/chart-3d-easing";
import { placeChart3DTooltip } from "../chart-3d-shared/chart-3d-tooltip-placement";
import { prefersReducedMotion, toCssSize } from "../chart-3d-shared/chart-3d-utils";
import { useChartThemeMode } from "../chart-shared/chart-utils";
import { usePyramid3dColors } from "./rds-comp-chart-3d-pyramid-colors";
import { pyramid3dTokens } from "../../raaghu-react-themes/tokens/pyramid3d-tokens";
import "./rds-comp-chart-3d-pyramid.scss";

export interface RdsComp3DPyramidDataset {
  /** Dataset name, used as the column header in the hidden data table and as the tooltip prefix. */
  label?: string;
  /** One value per slice, first value at the bottom. Negative and non-finite values are drawn as empty slices. */
  data: number[];
  /** Slice colours, as CSS colours or `var(--rds-…)` references. Defaults to the series palette. */
  backgroundColor?: string | string[];
}

export interface RdsComp3DPyramidData {
  /** Slice names, in the same order as the values. */
  labels?: string[];
  /** Datasets. The first one is drawn. */
  datasets: RdsComp3DPyramidDataset[];
}

export interface RdsComp3DPyramidOptions {
  /**
   * Tilt of the pyramid towards the viewer, in degrees, like Highcharts `options3d.alpha`. 0 looks at the pyramid
   * from the side; larger values look down on it more. Kept between 0 and 90.
   * @default 10
   */
  alpha?: number;
}

export interface RdsComp3DPyramidProps extends Omit<HTMLAttributes<HTMLDivElement>, "id" | "children"> {
  /** Slice names and values. The first value is the bottom slice, and each slice is as tall as its share of the total. */
  data: RdsComp3DPyramidData;
  /** 3D settings (`alpha`). */
  options?: RdsComp3DPyramidOptions;
  /** Id of the root element. */
  id: string;
  /**
   * Largest height of the chart area (number = px). On a narrow screen the area shrinks to a
   * square that fits the width, so the pyramid is not clipped. Defaults to `--rds-comp-chart-3d-pyramid-height`.
   * Pass `width` as well to set an exact box.
   */
  height?: string | number;
  /** Width of the chart area (number = px). Defaults to the container width. */
  width?: string | number;
  /**
   * Chart size. Sets the height from the `--rds-comp-chart-3d-pyramid-height-small`, `--rds-comp-chart-3d-pyramid-height`
   * or `--rds-comp-chart-3d-pyramid-height-large` token, and a fixed square on phones. When omitted the chart
   * uses the medium height and fills the width of a phone. An explicit `height` or `width` wins on larger screens.
   */
  size?: "small" | "medium" | "large";
  /**
   * Accessible label of the chart.
   * @default "3D pyramid chart"
   */
  ariaLabel?: string;
  /** Optional visible summary; chart data is also exposed in a screen-reader table. */
  description?: string;
  /** Optional title shown above the chart. */
  title?: string;
  /** Optional line under the title, for example a data source. May contain a link. */
  subtitle?: ReactNode;
  /**
   * Show a legend above the chart, with one entry per slice.
   * @default true
   */
  legend?: boolean;
  /**
   * Show each slice's name and value on the chart, with a short leader line from the slice.
   * The pyramid is drawn narrower, and moves left, so the labels fit beside it.
   * @default false
   */
  sliceLabels?: boolean;
  /**
   * Formats a value for the slice labels and the tooltip. Defaults to the number with thousands separators
   * (`15654` becomes `15,654`).
   */
  formatValue?: (value: number) => string;
  /** Ref forwarded to the root `<div>`. */
  ref?: Ref<HTMLDivElement>;
  /** MUI system styles applied to the root element. */
  sx?: SxProps<Theme>;
}

const pyramid3d = pyramid3dTokens;
const INTRO_SECONDS = parseFloat(pyramid3d.introDuration) / 1000;
const INTRO_START_SCALE = Number(pyramid3d.introStartScale);
const HOVER_POP_SCALE = Number(pyramid3d.hoverPopScale);
const HOVER_DIM_OPACITY = Number(pyramid3d.hoverDimOpacity);
const HOVER_SPEED = Number(pyramid3d.hoverSpeed);
const LIGHT_AMBIENT = Number(pyramid3d.lightAmbient);
const LIGHT_AMBIENT_DARK = Number(pyramid3d.lightAmbientDark);
const LIGHT_KEY = Number(pyramid3d.lightKey);
const WIDTH_RATIO = Number(pyramid3d.widthRatio);
const HEIGHT_RATIO = Number(pyramid3d.heightRatio);
const MAX_BASE_TO_HEIGHT = Number(pyramid3d.maxBaseToHeight);
const CENTER_Y = Number(pyramid3d.centerY);
const MIN_RADIUS_RATIO = Number(pyramid3d.minRadiusRatio);
const MIN_SLICE_SHARE = Number(pyramid3d.minSliceShare);
const EDGE_MARGIN = Number(pyramid3d.edgeMargin);
const LABEL_LEADER_LENGTH = Number(pyramid3d.labelLeaderLength);
const LABEL_GAP = Number(pyramid3d.labelGap);
const LABEL_TEXT_GAP = Number(pyramid3d.labelTextGap);
const LABEL_SPACING = Number(pyramid3d.labelSpacing);
const TOOLTIP_OFFSET = Number(pyramid3d.tooltipOffset);
const DEFAULT_ALPHA = Number(pyramid3d.defaultAlpha);
const MAX_ALPHA = Number(pyramid3d.maxAlpha);

const CAMERA_DISTANCE = Number(pyramid3d.cameraDistance);
const CAMERA_FOV = Number(pyramid3d.cameraFov);
const PYRAMID_CAMERA = { position: [0, 0, CAMERA_DISTANCE] as [number, number, number], fov: CAMERA_FOV };
const RADIAL_SEGMENTS = Number(pyramid3d.radialSegments);
const SLICE_HEIGHT_SEGMENTS = Number(pyramid3d.sliceHeightSegments);
const UNIT = 1;
const MOTION_EPSILON = Number(pyramid3d.motionEpsilon);
const MIN_HEIGHT_SHARE = Number(pyramid3d.minHeightShare);
const MIN_COS = Number(pyramid3d.minCos);
const FIT_PASSES = Number(pyramid3d.fitPasses);
const VERTICAL_MID = Number(pyramid3d.verticalMid);
const LIGHT_KEY_POSITION = [
  Number(pyramid3d.lightKeyX),
  Number(pyramid3d.lightKeyY),
  Number(pyramid3d.lightKeyZ),
] as [number, number, number];
const CANVAS_DPR = [Number(pyramid3d.dprMin), Number(pyramid3d.dprMax)] as [number, number];
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const defaultFormatValue = (value: number) => value.toLocaleString("en-US");

interface PyramidSlice {
  index: number;
  value: number;
  percent: number;
  bottom: number;
  top: number;
  middle: number;
}

function buildPyramidSlices(values: number[]): PyramidSlice[] {
  const safe = values.map((value) => (Number.isFinite(value) && value > 0 ? value : 0));
  const total = safe.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];

  const slices: PyramidSlice[] = [];
  let bottom = 0;
  safe.forEach((value, index) => {
    if (value === 0) return;
    const top = bottom + value / total;
    slices.push({ index, value, percent: (value / total) * 100, bottom, top, middle: (bottom + top) / 2 });
    bottom = top;
  });
  const last = slices[slices.length - 1];
  last.top = UNIT;
  last.middle = (last.bottom + last.top) / 2;
  return slices;
}

function withMinimumSliceHeight(slices: PyramidSlice[], minShare: number): PyramidSlice[] {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (slices.length === 0 || total <= 0) return slices;
  const minimum = clamp(minShare, 0, UNIT / slices.length);
  const shares = slices.map((slice) => slice.value / total);
  const pinned = slices.map(() => false);
  let heights = shares;
  for (;;) {
    const pinnedCount = pinned.filter(Boolean).length;
    const freeTotal = shares.reduce((sum, share, index) => (pinned[index] ? sum : sum + share), 0);
    const scale = freeTotal > 0 ? (UNIT - pinnedCount * minimum) / freeTotal : 0;
    heights = shares.map((share, index) => (pinned[index] ? minimum : share * scale));
    let changed = false;
    heights.forEach((height, index) => {
      if (!pinned[index] && height < minimum) {
        pinned[index] = true;
        changed = true;
      }
    });
    if (!changed) break;
  }

  let bottom = 0;
  const raised = slices.map((slice, index) => {
    const top = bottom + heights[index];
    const next = { ...slice, bottom, top, middle: (bottom + top) / 2 };
    bottom = top;
    return next;
  });
  const last = raised[raised.length - 1];
  last.top = UNIT;
  last.middle = (last.bottom + last.top) / 2;
  return raised;
}

function radiusAt(height: number): number {
  return UNIT - height;
}

interface PyramidLabelFit {
  radius: number;
  centre: number;
}

interface PyramidLabelFitInput {
  width: number;
  height: number;
  labelWidths: number[];
  labelHeights: number[];
  middles: number[];
}

function baseRadiusLimit(width: number, height: number): number {
  return Math.min((WIDTH_RATIO * width) / 2, (MAX_BASE_TO_HEIGHT * HEIGHT_RATIO * height) / 2);
}

function fitPyramidToLabels({ width, height, labelWidths, labelHeights, middles }: PyramidLabelFitInput): PyramidLabelFit {
  const maxRadius = baseRadiusLimit(width, height);
  const minRadius = Math.min(maxRadius, MIN_RADIUS_RATIO * width);
  const reserved = LABEL_LEADER_LENGTH + LABEL_GAP + LABEL_TEXT_GAP;
  const pyramidHeight = HEIGHT_RATIO * height;

  const fractions: number[] = [];
  let previousBottom = -Infinity;
  middles
    .map((_, index) => index)
    .sort((a, b) => middles[b] - middles[a])
    .forEach((index) => {
      const natural = pyramidHeight * (UNIT - middles[index]);
      const y = Math.max(natural, previousBottom + labelHeights[index] / 2 + LABEL_SPACING);
      previousBottom = y + labelHeights[index] / 2;
      fractions[index] = Math.max(0, UNIT - y / pyramidHeight);
    });

  let radius = maxRadius;
  middles.forEach((_, index) => {
    radius = Math.min(radius, (width - 2 * EDGE_MARGIN - reserved - labelWidths[index]) / (2 - fractions[index]));
  });
  radius = clamp(radius, minRadius, maxRadius);

  let limit = Infinity;
  middles.forEach((_, index) => {
    limit = Math.min(limit, width - EDGE_MARGIN - reserved - labelWidths[index] - radius * radiusAt(fractions[index]));
  });
  const leftmost = radius + EDGE_MARGIN;
  return { radius, centre: clamp(width / 2, leftmost, Math.max(limit, leftmost)) };
}

interface PyramidHeightFitInput {
  radius: number;
  tilt: number;
  available: number;
  centre: number;
}

interface PyramidHeightFit {
  radius: number;
  height: number;
  baseY: number;
}

function fitPyramidToHeight({ radius, tilt, available, centre }: PyramidHeightFitInput): PyramidHeightFit {
  const sin = Math.sin(tilt);
  const cos = Math.cos(tilt);
  const top = centre + available / 2;
  const bottom = centre - available / 2;
  const nearer = (z: number) => CAMERA_DISTANCE / (CAMERA_DISTANCE - z);

  let fitted = radius;
  if (sin > 0) {
    for (let pass = 0; pass < FIT_PASSES; pass += 1) {
      const room = top / nearer(-fitted * cos) - bottom / nearer(fitted * cos);
      fitted = Math.min(radius, room / (2 * sin));
    }
  }

  let baseY = bottom / nearer(fitted * cos) + fitted * sin;
  let height = available;
  for (let pass = 0; pass < FIT_PASSES; pass += 1) {
    height = clamp(
      (top / nearer(height * sin) - baseY) / Math.max(cos, MIN_COS),
      available * MIN_HEIGHT_SHARE,
      available,
    );
  }

  const reach = Math.max(
    (baseY + height * cos) * nearer(height * sin),
    (baseY + fitted * sin) * nearer(-fitted * cos),
  );
  baseY += (top - reach) / 2;
  return { radius: fitted, height, baseY };
}

interface ScreenState {
  camera: THREE.Camera;
  size: { width: number; height: number };
}

function screenProjector(group: THREE.Object3D, state: ScreenState) {
  group.updateWorldMatrix(true, false);
  state.camera.updateMatrixWorld();
  const { width, height } = state.size;
  return (x: number, y: number, z: number) => {
    const point = new THREE.Vector3(x, y, z).applyMatrix4(group.matrixWorld).project(state.camera);
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
  };
}

interface Point {
  x: number;
  y: number;
}

function edgeX(apex: Point, baseEdge: Point, y: number): number {
  const span = baseEdge.y - apex.y;
  const t = span === 0 ? 1 : clamp((y - apex.y) / span, 0, 1);
  return apex.x + (baseEdge.x - apex.x) * t;
}

interface PyramidLayoutProps {
  tiltRef: RefObject<THREE.Group | null>;
  scaleRef: RefObject<THREE.Group | null>;
  labelsRef: RefObject<HTMLDivElement | null>;
  slices: PyramidSlice[];
  alpha: number;
  withLabels: boolean;
  animate: boolean;
}

function PyramidLayout({ tiltRef, scaleRef, labelsRef, slices, alpha, withLabels, animate }: PyramidLayoutProps) {
  const invalidate = useThree((state) => state.invalidate);
  const elapsed = useRef(animate ? 0 : INTRO_SECONDS);
  useEffect(() => {
    invalidate();
  }, [invalidate, slices, alpha, withLabels]);

  useFrame((state, delta) => {
    const tilt = tiltRef.current;
    const scale = scaleRef.current;
    if (!tilt || !scale) return;
    const { width, height } = state.size;
    elapsed.current = Math.min(elapsed.current + delta, INTRO_SECONDS);
    const eased = easeOutCubic(elapsed.current / INTRO_SECONDS);

    const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2)) * CAMERA_DISTANCE;
    const unitsPerPx = visibleHeight / height;
    let radiusPx = baseRadiusLimit(width, height);
    let centrePx = width / 2;
    if (withLabels) {
      const rows = labelsRef.current?.children;
      const labelOf = (index: number) =>
        rows?.[index]?.querySelector<HTMLElement>(".rds-comp-chart-3d-pyramid__slice-label");
      ({ radius: radiusPx, centre: centrePx } = fitPyramidToLabels({
        width,
        height,
        labelWidths: slices.map((_, index) => labelOf(index)?.offsetWidth ?? 0),
        labelHeights: slices.map((_, index) => labelOf(index)?.offsetHeight ?? 0),
        middles: slices.map((slice) => slice.middle),
      }));
    }

    const tiltRadians = THREE.MathUtils.degToRad(alpha);
    const {
      radius,
      height: pyramidHeight,
      baseY,
    } = fitPyramidToHeight({
      radius: radiusPx * unitsPerPx,
      tilt: tiltRadians,
      available: HEIGHT_RATIO * visibleHeight,
      centre: (VERTICAL_MID - CENTER_Y) * visibleHeight,
    });

    const growth = INTRO_START_SCALE + (1 - INTRO_START_SCALE) * eased;
    tilt.position.set((centrePx - width / 2) * unitsPerPx, baseY, 0);
    tilt.rotation.x = tiltRadians;
    scale.scale.set(radius * growth, pyramidHeight * growth, radius * growth);
    if (eased < 1) state.invalidate();
  });
  return null;
}

interface SliceMeshProps {
  slice: PyramidSlice;
  color: string;
  hovered: boolean;
  dimmed: boolean;
  animate: boolean;
  onHover: Dispatch<SetStateAction<number | null>>;
}

function SliceMesh({ slice, color, hovered, dimmed, animate, onHover }: SliceMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);

  useEffect(() => {
    const material = materialRef.current;
    if (material && color) material.color.set(color);
  }, [color]);

  const motion = useRef({ pop: hovered ? 1 : 0, opacity: 1 });
  const geometryArgs = useMemo<ConstructorParameters<typeof THREE.CylinderGeometry>>(
    () => [
      radiusAt(slice.top),
      radiusAt(slice.bottom),
      slice.top - slice.bottom,
      RADIAL_SEGMENTS,
      SLICE_HEIGHT_SEGMENTS,
      true,
    ],
    [slice.bottom, slice.top],
  );

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;

    const targetPop = hovered ? 1 : 0;
    const targetOpacity = dimmed ? HOVER_DIM_OPACITY : 1;
    const current = motion.current;
    if (animate) {
      const step = Math.min(1, delta * HOVER_SPEED);
      current.pop += (targetPop - current.pop) * step;
      current.opacity += (targetOpacity - current.opacity) * step;
    } else {
      current.pop = targetPop;
      current.opacity = targetOpacity;
    }

    const settled =
      Math.abs(targetPop - current.pop) < MOTION_EPSILON &&
      Math.abs(targetOpacity - current.opacity) < MOTION_EPSILON;
    if (settled) {
      current.pop = targetPop;
      current.opacity = targetOpacity;
    }
    const widen = 1 + HOVER_POP_SCALE * current.pop;
    mesh.scale.set(widen, UNIT, widen);
    material.opacity = current.opacity;
    if (!settled) state.invalidate();
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, slice.middle, 0]}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(slice.index);
      }}
      onPointerOut={() => onHover((previous) => (previous === slice.index ? null : previous))}
    >
      <cylinderGeometry args={geometryArgs} />
      <meshStandardMaterial ref={materialRef} color={color} transparent />
    </mesh>
  );
}

interface SliceLabelsProjectorProps {
  overlayRef: RefObject<HTMLDivElement | null>;
  scaleRef: RefObject<THREE.Group | null>;
  slices: PyramidSlice[];
  texts: string[];
}

function SliceLabelsProjector({ overlayRef, scaleRef, slices, texts }: SliceLabelsProjectorProps) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, slices, texts]);

  useFrame((state) => {
    const overlay = overlayRef.current;
    const group = scaleRef.current;
    if (!overlay || !group) return;
    const toScreen = screenProjector(group, state);
    const apex = toScreen(0, UNIT, 0);
    const baseEdge = toScreen(UNIT, 0, 0);

    const items = slices.flatMap((slice, order) => {
      const row = overlay.children[order];
      const leader = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pyramid__slice-leader");
      const stub = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pyramid__slice-stub");
      const label = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pyramid__slice-label");
      if (!leader || !stub || !label) return [];
      return [{ leader, stub, label, anchor: toScreen(radiusAt(slice.middle), slice.middle, 0), y: 0 }];
    });

    let previousBottom = -Infinity;
    items
      .sort((a, b) => a.anchor.y - b.anchor.y)
      .forEach((item) => {
        const labelHeight = item.label.offsetHeight;
        item.y = Math.max(item.anchor.y, previousBottom + labelHeight / 2 + LABEL_SPACING);
        previousBottom = item.y + labelHeight / 2;

        const elbowX = edgeX(apex, baseEdge, item.y) + LABEL_LEADER_LENGTH;
        const leaderX = elbowX - item.anchor.x;
        const leaderY = item.y - item.anchor.y;
        item.leader.style.width = `${Math.hypot(leaderX, leaderY)}px`;
        item.leader.style.transform = `translate(${item.anchor.x}px, ${item.anchor.y}px) rotate(${Math.atan2(leaderY, leaderX)}rad)`;
        item.stub.style.width = `${LABEL_GAP}px`;
        item.stub.style.transform = `translate(${elbowX}px, ${item.y}px)`;
        item.label.style.transform = `translate(${elbowX + LABEL_GAP + LABEL_TEXT_GAP}px, ${item.y}px) translate(0, -50%)`;
      });
    overlay.dataset.positioned = "true";
  });
  return null;
}

interface SliceTooltipAnchorProps {
  tooltipRef: RefObject<HTMLDivElement | null>;
  areaRef: RefObject<HTMLDivElement | null>;
  labelsRef: RefObject<HTMLDivElement | null>;
  scaleRef: RefObject<THREE.Group | null>;
  slices: PyramidSlice[];
  slice: PyramidSlice | undefined;
  withLabels: boolean;
}

function SliceTooltipAnchor({ tooltipRef, areaRef, labelsRef, scaleRef, slices, slice, withLabels }: SliceTooltipAnchorProps) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, slice]);

  useFrame((state) => {
    const tooltip = tooltipRef.current;
    const area = areaRef.current;
    const group = scaleRef.current;
    if (!slice || !tooltip || !area || !group) return;
    const toScreen = screenProjector(group, state);
    const apex = toScreen(0, UNIT, 0);
    const baseRight = toScreen(UNIT, 0, 0);
    const baseLeft = toScreen(-UNIT, 0, 0);
    const baseFront = toScreen(0, 0, UNIT);
    const axis = toScreen(0, slice.middle, 0);
    const tooltipWidth = tooltip.offsetWidth;
    const tooltipHeight = tooltip.offsetHeight;

    const lowerEdge = axis.y + tooltipHeight / 2;
    let target = { left: edgeX(apex, baseLeft, lowerEdge), right: edgeX(apex, baseRight, lowerEdge), y: axis.y };
    const label = withLabels
      ? labelsRef.current?.children[slices.indexOf(slice)]?.querySelector<HTMLElement>(
          ".rds-comp-chart-3d-pyramid__slice-label",
        )
      : null;
    if (withLabels) {
      const labelBox = label?.getBoundingClientRect();
      const origin = area.getBoundingClientRect();
      const labelY = labelBox ? labelBox.top + labelBox.height / 2 - origin.top : target.y;
      const leftEdge = edgeX(apex, baseLeft, labelY + tooltipHeight / 2);
      target = { left: leftEdge, right: leftEdge, y: labelY };
    }

    const container = tooltip.offsetParent;
    const placement = placeChart3DTooltip({
      anchorLeft: target.left,
      anchorRight: target.right,
      anchorY: target.y,
      preferred: withLabels ? "left" : "right",
      flip: !withLabels,
      below: { y: baseFront.y, centreX: apex.x },
      areaLeft: area.offsetLeft,
      areaTop: area.offsetTop,
      containerWidth: container instanceof HTMLElement ? container.clientWidth : state.size.width,
      tooltipWidth,
      tooltipHeight,
      offset: TOOLTIP_OFFSET,
    });
    tooltip.dataset.side = placement.side;
    tooltip.style.left = `${placement.left}px`;
    tooltip.style.top = `${placement.top}px`;
    tooltip.style.setProperty("--rds-comp-chart-3d-pyramid-tooltip-arrow", `${placement.arrow}px`);
  });
  return null;
}

const RdsComp3DPyramidChart = ({
  data,
  options,
  id,
  height,
  width,
  size,
  ariaLabel,
  description,
  title,
  subtitle,
  legend = true,
  sliceLabels = false,
  formatValue = defaultFormatValue,
  className,
  ref,
  sx,
  ...rest
}: RdsComp3DPyramidProps) => {
  const accessibleAltId = useId();
  const themeMode = useChartThemeMode();
  const tiltRef = useRef<THREE.Group>(null);
  const scaleRef = useRef<THREE.Group>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const handleCanvasStore = useCanvasResizeSync(areaRef, `${height}|${width}|${size}|${className}`);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [animate] = useState(() => !prefersReducedMotion());

  const dataset = data.datasets[0];
  const values = dataset?.data;
  const labels = data.labels;
  const alpha = clamp(options?.alpha ?? DEFAULT_ALPHA, 0, MAX_ALPHA);
  const slices = useMemo(
    () => withMinimumSliceHeight(buildPyramidSlices(values ?? []), MIN_SLICE_SHARE),
    [values],
  );
  const valueCount = values?.length ?? 0;
  const colors = usePyramid3dColors(valueCount, dataset?.backgroundColor);
  const swatchColor = (dataIndex: number) => {
    const bg = dataset?.backgroundColor;
    const custom = (Array.isArray(bg) ? bg[dataIndex] : typeof bg === "string" ? bg : undefined)?.trim();
    if (custom?.startsWith("var(--rds-chart-series-")) return custom;
    const mesh = colors[dataIndex];
    return mesh && !mesh.startsWith("var(") ? mesh : `var(--rds-chart-series-${(dataIndex % 12) + 1})`;
  };
  const nameOf = (index: number) => labels?.[index] ?? `Slice ${index + 1}`;
  const labelTexts = slices.map((slice) => `${nameOf(slice.index)} (${formatValue(slice.value)})`);
  const lightIntensity = themeMode === "dark" ? LIGHT_AMBIENT_DARK : LIGHT_AMBIENT;
  const describedBy = chartAccessibleDescribedBy(accessibleAltId, description, labels, data.datasets);

  const hoveredSlice = slices.find((slice) => slice.index === hoveredIndex);
  const seriesName = dataset?.label?.trim();

  const areaStyle: CSSProperties = {
    ...(width !== undefined ? { width: toCssSize(width), maxWidth: "none" } : {}),
    ...(height !== undefined
      ? width !== undefined
        ? { height: toCssSize(height) }
        : ({ "--rds-comp-chart-3d-pyramid-size": toCssSize(height) } as CSSProperties)
      : {}),
  };

  return (
    <Box
      {...rest}
      id={id}
      ref={ref}
      className={clsx("rds-comp-chart-3d-pyramid", size && `rds-comp-chart-3d-pyramid--${size}`, className)}
      sx={sx}
    >
      {title ? (
        <div
          className={clsx(
            "rds-comp-chart-3d-pyramid__title",
            subtitle && "rds-comp-chart-3d-pyramid__title--with-subtitle",
          )}
        >
          {title}
        </div>
      ) : null}
      {subtitle ? <div className="rds-comp-chart-3d-pyramid__subtitle">{subtitle}</div> : null}
      {legend && slices.length > 0 ? (
        <ul className="rds-comp-chart-3d-pyramid__legend">
          {slices.map((slice) => (
            <li key={slice.index} className="rds-comp-chart-3d-pyramid__legend-item">
              <span
                className="rds-comp-chart-3d-pyramid__swatch"
                style={{ backgroundColor: swatchColor(slice.index) }}
                aria-hidden="true"
              />
              {nameOf(slice.index)}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        ref={areaRef}
        className={clsx(
          "rds-comp-chart-3d-pyramid__canvas",
          hoveredSlice !== undefined && "rds-comp-chart-3d-pyramid__canvas--pointer",
        )}
        role="img"
        aria-label={ariaLabel ?? "3D pyramid chart"}
        aria-describedby={describedBy}
        style={areaStyle}
        onPointerLeave={() => setHoveredIndex(null)}
      >
        {slices.length > 0 ? (
          <Canvas
            camera={PYRAMID_CAMERA}
            dpr={CANVAS_DPR}
            gl={{ alpha: true, antialias: true }}
            frameloop="demand"
          >
            <ambientLight intensity={lightIntensity} />
            <directionalLight position={LIGHT_KEY_POSITION} intensity={LIGHT_KEY} />
            <group ref={tiltRef}>
              <group ref={scaleRef}>
                {slices.map((slice) => (
                  <SliceMesh
                    key={slice.index}
                    slice={slice}
                    color={colors[slice.index]}
                    hovered={slice.index === hoveredIndex}
                    dimmed={hoveredIndex !== null && slice.index !== hoveredIndex}
                    animate={animate}
                    onHover={setHoveredIndex}
                  />
                ))}
              </group>
            </group>
            <PyramidLayout
              tiltRef={tiltRef}
              scaleRef={scaleRef}
              labelsRef={labelsRef}
              slices={slices}
              alpha={alpha}
              withLabels={sliceLabels}
              animate={animate}
            />
            {sliceLabels ? (
              <SliceLabelsProjector overlayRef={labelsRef} scaleRef={scaleRef} slices={slices} texts={labelTexts} />
            ) : null}
            <SliceTooltipAnchor
              tooltipRef={tooltipRef}
              areaRef={areaRef}
              labelsRef={labelsRef}
              scaleRef={scaleRef}
              slices={slices}
              slice={hoveredSlice}
              withLabels={sliceLabels}
            />
            <CanvasStoreBridge onStore={handleCanvasStore} />
          </Canvas>
        ) : null}
        {sliceLabels && slices.length > 0 ? (
          <div ref={labelsRef} className="rds-comp-chart-3d-pyramid__slice-labels" aria-hidden="true">
            {slices.map((slice, order) => (
              <div key={slice.index} className="rds-comp-chart-3d-pyramid__slice">
                <span
                  className="rds-comp-chart-3d-pyramid__slice-leader"
                  style={{ backgroundColor: swatchColor(slice.index) }}
                />
                <span
                  className="rds-comp-chart-3d-pyramid__slice-stub"
                  style={{ backgroundColor: swatchColor(slice.index) }}
                />
                <span className="rds-comp-chart-3d-pyramid__slice-label">{labelTexts[order]}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <div
        ref={tooltipRef}
        className="rds-comp-chart-3d-pyramid__tooltip"
        data-side="right"
        hidden={!hoveredSlice}
        aria-hidden="true"
      >
        {hoveredSlice ? (
          <>
            <div className="rds-comp-chart-3d-pyramid__tooltip-title">{nameOf(hoveredSlice.index)}</div>
            <div className="rds-comp-chart-3d-pyramid__tooltip-body">
              <span
                className="rds-comp-chart-3d-pyramid__tooltip-swatch"
                style={{ backgroundColor: swatchColor(hoveredSlice.index) }}
                aria-hidden="true"
              />
              <span>{`${seriesName ? `${seriesName}: ` : ""}${formatValue(hoveredSlice.value)} (${hoveredSlice.percent.toFixed(1)}%)`}</span>
            </div>
          </>
        ) : null}
      </div>
      <ChartAccessibleAlternative
        summaryId={accessibleAltId}
        description={description}
        labels={labels}
        datasets={data.datasets}
      />
    </Box>
  );
};

RdsComp3DPyramidChart.displayName = "RdsComp3DPyramidChart";

/* eslint-disable react-refresh/only-export-components */
export {
  PYRAMID_CAMERA,
  PyramidLayout,
  SliceLabelsProjector,
  SliceMesh,
  SliceTooltipAnchor,
  buildPyramidSlices,
  fitPyramidToHeight,
  fitPyramidToLabels,
  withMinimumSliceHeight,
};
/* eslint-enable react-refresh/only-export-components */

export default RdsComp3DPyramidChart;
