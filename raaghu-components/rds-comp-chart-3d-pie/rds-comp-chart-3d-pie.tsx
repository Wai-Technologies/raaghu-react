import {
  useCallback,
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
import { prefersReducedMotion, toCssSize } from "../chart-3d-shared/chart-3d-utils";
import { useChartThemeMode } from "../chart-shared/chart-utils";
import { pieSwatchStyleColor, usePie3dColors } from "./rds-comp-chart-3d-pie-colors";
import { pie3dTokens } from "../../raaghu-react-themes/tokens/pie3d-tokens";
import "./rds-comp-chart-3d-pie.scss";

/** One dataset of a 3D pie. Only the first dataset is drawn. */
export interface RdsComp3DPieDataset {
  /** Dataset name, used as the column header in the hidden data table and as the tooltip prefix. */
  label?: string;
  /** One value per slice. Negative and non-finite values are drawn as empty slices. */
  data: number[];
  /** Slice colours, as CSS colours or `var(--rds-…)` references. Defaults to the series palette. */
  backgroundColor?: string[];
}

/** Data for {@link RdsComp3DPieChart}. */
export interface RdsComp3DPieData {
  /** Slice names, in the same order as the values. */
  labels?: string[];
  /** Datasets. The first one is drawn. */
  datasets: RdsComp3DPieDataset[];
}

/** 3D settings for {@link RdsComp3DPieChart}. */
export interface RdsComp3DPieOptions {
  /**
   * Thickness of the pie, in scene units.
   * @default 0.3
   */
  depth?: number;
  /**
   * Tilt of the pie towards the viewer, in degrees. 0 draws the pie flat.
   * @default 45
   */
  alpha?: number;
  /** Indices of slices to pull slightly out of the pie, like Highcharts `sliced`. */
  sliced?: number[];
}

/** Props for {@link RdsComp3DPieChart}. */
export interface RdsComp3DPieProps extends Omit<HTMLAttributes<HTMLDivElement>, "id" | "children"> {
  /** Slice names and values. */
  data: RdsComp3DPieData;
  /** 3D settings (`depth`, `alpha`, `sliced`). */
  options?: RdsComp3DPieOptions;
  /** Id of the root element. */
  id: string;
  /**
   * Largest height of the chart area (number = px). On a narrow screen the area shrinks to a
   * square that fits the width, so the pie is not clipped. Defaults to `--rds-comp-chart-3d-pie-height`.
   * Pass `width` as well to set an exact box.
   */
  height?: string | number;
  /** Width of the chart area (number = px). Defaults to the container width. */
  width?: string | number;
  /**
   * Chart size. Sets the height from the `--rds-comp-chart-3d-pie-height-small`, `--rds-comp-chart-3d-pie-height`
   * or `--rds-comp-chart-3d-pie-height-large` token, and a fixed square on phones. When omitted the chart
   * uses the medium height and fills the width of a phone. An explicit `height` or `width` wins on larger screens.
   */
  size?: "small" | "medium" | "large";
  /**
   * Accessible label of the chart.
   * @default "3D pie chart"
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
   * Show each slice's name on the chart, with a short leader line from the slice.
   * The pie is drawn a little smaller so the labels fit around it.
   * @default false
   */
  sliceLabels?: boolean;
  /** Ref forwarded to the root `<div>`. */
  ref?: Ref<HTMLDivElement>;
  /** MUI system styles applied to the root element. */
  sx?: SxProps<Theme>;
}

const pie3d = pie3dTokens;
const INTRO_SECONDS = parseFloat(pie3d.introDuration) / 1000;
const INTRO_START_SCALE = Number(pie3d.introStartScale);
const HOVER_POP_DISTANCE = Number(pie3d.hoverPopDistance);
const SLICED_DISTANCE = Number(pie3d.slicedDistance);
const HOVER_DIM_OPACITY = Number(pie3d.hoverDimOpacity);
const HOVER_SPEED = Number(pie3d.hoverSpeed);
const LIGHT_AMBIENT = Number(pie3d.lightAmbient);
const LIGHT_AMBIENT_DARK = Number(pie3d.lightAmbientDark);
const LIGHT_KEY = Number(pie3d.lightKey);
const LABEL_SCALE = Number(pie3d.labelScale);
const LABEL_SCALE_PER_PX = Number(pie3d.labelScalePerPx);
const LABEL_LEADER_LENGTH = Number(pie3d.labelLeaderLength);
const LABEL_GAP = Number(pie3d.labelGap);
const LABEL_TEXT_GAP = Number(pie3d.labelTextGap);
const LABEL_MIN_SIDE_GAP = Number(pie3d.labelMinSideGap);
const LABEL_MIN_PIE_SCALE = 0.36;
const TOOLTIP_OFFSET = Number(pie3d.tooltipOffset);
const DEFAULT_DEPTH = 0.3;
const DEFAULT_ALPHA = 45;

const PIE_RADIUS = 1;
const CAMERA_DISTANCE = 4;
const CAMERA_FOV = 40;
const CURVE_SEGMENTS = 48;
/** Lifts the pie within the canvas, so the space above it (under the legend) matches the 2D layout. */
const PIE_LIFT = 0.5;
/** Below this change the animation is treated as finished. Avoids redrawing forever. */
const MOTION_EPSILON = 0.001;
/** Slices pointing down by more than this (unit vector y) have their label dropped below the pie. */
const LABEL_BELOW_DIRECTION = 0.5;

/**
 * Spins the pie in from a smaller size on mount, similar to the sweep-in of 2D pies.
 * Renders nothing; it only drives the group it is given. When `animate` is false the pie is drawn at its final state.
 */
function PieIntro({
  target,
  animate,
  onSettled,
}: {
  target: RefObject<THREE.Group | null>;
  animate: boolean;
  onSettled?: () => void;
}) {
  const elapsed = useRef(animate ? 0 : INTRO_SECONDS);
  const settledNotified = useRef(!animate);
  useEffect(() => {
    if (!animate && !settledNotified.current) {
      settledNotified.current = true;
      onSettled?.();
    }
  }, [animate, onSettled]);

  useEffect(() => {
    if (settledNotified.current) {
      onSettled?.();
    }
  }, [onSettled]);
  useFrame((state, delta) => {
    const group = target.current;
    if (!group) return;
    elapsed.current = Math.min(elapsed.current + delta, INTRO_SECONDS);
    const eased = easeOutCubic(elapsed.current / INTRO_SECONDS);
    group.rotation.z = -(1 - eased) * Math.PI;
    group.scale.setScalar(INTRO_START_SCALE + (1 - INTRO_START_SCALE) * eased);
    if (eased < 1) {
      state.invalidate();
      return;
    }
    if (!settledNotified.current) {
      settledNotified.current = true;
      onSettled?.();
    }
  });
  return null;
}

interface PieSlice {
  /** Index of the value this slice was built from. */
  index: number;
  shape: THREE.Shape;
  /** Share of the total, in percent. */
  percent: number;
  /** Outward direction from the centre (unit vector, x). */
  dirX: number;
  /** Outward direction from the centre (unit vector, y). */
  dirY: number;
}

/**
 * Converts a clockwise angle from 12 o'clock (how slices are laid out, as in the 2D pies)
 * to the counter-clockwise angle from 3 o'clock that Three.js shapes use.
 */
function toShapeAngle(clockwiseFromTop: number): number {
  return Math.PI / 2 - clockwiseFromTop;
}

/** Builds one flat sector shape per positive value, sized to the total so the slices fill the circle. */
function buildPieSlices(values: number[]): PieSlice[] {
  const safe = values.map((value) => (Number.isFinite(value) && value > 0 ? value : 0));
  const total = safe.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];

  const slices: PieSlice[] = [];
  let start = 0;
  safe.forEach((value, index) => {
    if (value === 0) return;
    const end = start + (value / total) * Math.PI * 2;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.absarc(0, 0, PIE_RADIUS, toShapeAngle(start), toShapeAngle(end), true);
    shape.lineTo(0, 0);
    const middle = toShapeAngle((start + end) / 2);
    slices.push({
      index,
      shape,
      percent: (value / total) * 100,
      dirX: Math.cos(middle),
      dirY: Math.sin(middle),
    });
    start = end;
  });
  return slices;
}

interface SliceMeshProps {
  slice: PieSlice;
  color: string;
  depth: number;
  sliced: boolean;
  hovered: boolean;
  dimmed: boolean;
  animate: boolean;
  onHover: Dispatch<SetStateAction<number | null>>;
}

/**
 * One extruded slice. Eases towards its hover state each frame: a hovered slice moves out,
 * and the others fade. Reports hover to the chart, which shows the tooltip.
 */
function SliceMesh({
  slice,
  color,
  depth,
  sliced,
  hovered,
  dimmed,
  animate,
  onHover,
}: SliceMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const motion = useRef({ pop: hovered ? 1 : 0, opacity: 1 });
  const geometryArgs = useMemo<ConstructorParameters<typeof THREE.ExtrudeGeometry>>(
    () => [slice.shape, { depth, bevelEnabled: false, curveSegments: CURVE_SEGMENTS }],
    [slice.shape, depth],
  );

  useEffect(() => {
    materialRef.current?.color.set(color);
  }, [color]);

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
    const offset = (sliced ? SLICED_DISTANCE : 0) + HOVER_POP_DISTANCE * current.pop;
    mesh.position.x = slice.dirX * offset;
    mesh.position.y = slice.dirY * offset;
    material.opacity = current.opacity;
    if (!settled) state.invalidate();
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, 0, -depth / 2]}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(slice.index);
      }}
      onPointerOut={() => onHover((previous) => (previous === slice.index ? null : previous))}
    >
      <extrudeGeometry args={geometryArgs} />
      <meshStandardMaterial ref={materialRef} color={color} transparent />
    </mesh>
  );
}

interface SliceLabelsProjectorProps {
  overlayRef: RefObject<HTMLDivElement | null>;
  groupRef: RefObject<THREE.Group | null>;
  /** Group that scales the whole pie down to make room for the labels. */
  scaleRef: RefObject<THREE.Group | null>;
  slices: PieSlice[];
  labels: string[] | undefined;
  depth: number;
  /** When false, overlay stays hidden (e.g. during the mount intro animation). */
  introSettled: boolean;
}

/**
 * Places each slice's label and leader line over the canvas, once per frame, so they follow the tilt,
 * the intro and the canvas size. Writes positions straight to the DOM, like the tooltip. Renders nothing.
 */
function SliceLabelsProjector({
  overlayRef,
  groupRef,
  scaleRef,
  slices,
  labels,
  depth,
  introSettled,
}: SliceLabelsProjectorProps) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, slices, labels, depth, introSettled]);
  useEffect(() => {
    overlayRef.current?.style.setProperty("visibility", "hidden");
  }, [overlayRef, slices, labels]);
  useEffect(
    () => () => {
      scaleRef.current?.scale.setScalar(1);
    },
    [scaleRef],
  );

  useFrame((state) => {
    const overlay = overlayRef.current;
    const group = groupRef.current;
    const scaleGroup = scaleRef.current;
    if (!overlay || !group || !scaleGroup) return;
    if (!introSettled) {
      overlay.style.visibility = "hidden";
      return;
    }
    const { width, height } = state.size;
    const maxScale = Math.min(LABEL_SCALE, width * LABEL_SCALE_PER_PX);

    type Entry = {
    index: number;
    side: "left" | "right";
    edge: { x: number; y: number };
    elbowY: number;
    elbowX: number;
    leaderLength: number;
    leaderAngle: number;
    labelW: number;
    labelH: number;
  };

    const measure = () => {
      group.updateWorldMatrix(true, false);
      const toScreen = (x: number, y: number, z: number) => {
        const point = new THREE.Vector3(x, y, z).applyMatrix4(group.matrixWorld).project(state.camera);
        return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
      };
      const centre = toScreen(0, 0, 0);
      const textOffset = LABEL_GAP + LABEL_TEXT_GAP;
      const entries: Entry[] = [];

      slices.forEach((slice, index) => {
        const row = overlay.children[index];
        const label = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pie__slice-label");
        if (!label) return;
        const labelW = label.offsetWidth;
        const labelH = label.offsetHeight;
        const front = toScreen(slice.dirX * PIE_RADIUS, slice.dirY * PIE_RADIUS, depth / 2);
        const back = toScreen(slice.dirX * PIE_RADIUS, slice.dirY * PIE_RADIUS, -depth / 2);
        const dist = (p: { x: number; y: number }) => Math.hypot(p.x - centre.x, p.y - centre.y);
        const edge = dist(front) >= dist(back) ? front : back;
        const dx = edge.x - centre.x;
        const dy = edge.y - centre.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const drop = uy > LABEL_BELOW_DIRECTION ? labelH / 2 + LABEL_GAP : 0;
        const elbowX = edge.x + ux * LABEL_LEADER_LENGTH;
        const elbowY = edge.y + uy * LABEL_LEADER_LENGTH + drop;
        const leaderX = elbowX - edge.x;
        const leaderY = elbowY - edge.y;
        const side: "left" | "right" = ux >= 0 ? "right" : "left";
        entries.push({
          index,
          side,
          edge,
          elbowX,
          elbowY,
          leaderLength: Math.hypot(leaderX, leaderY),
          leaderAngle: Math.atan2(leaderY, leaderX),
          labelW,
          labelH,
        });
      });

      const separateSide = (side: "left" | "right") => {
        const row = entries
          .filter((entry) => entry.side === side)
          .sort((a, b) => a.elbowY - b.elbowY);
        let prevBottom = -Infinity;
        row.forEach((entry) => {
          const top = entry.elbowY - entry.labelH / 2;
          if (top < prevBottom + LABEL_MIN_SIDE_GAP) {
            entry.elbowY += prevBottom + LABEL_MIN_SIDE_GAP - top;
          }
          prevBottom = entry.elbowY + entry.labelH / 2;
        });
      };
      separateSide("left");
      separateSide("right");

      let fits = true;
      entries.forEach((entry) => {
        const textOffset = LABEL_GAP + LABEL_TEXT_GAP;
        const labelLeft =
          entry.side === "right" ? entry.elbowX + textOffset : entry.elbowX - textOffset - entry.labelW;
        const labelRight = labelLeft + entry.labelW;
        const labelTop = entry.elbowY - entry.labelH / 2;
        const labelBottom = entry.elbowY + entry.labelH / 2;
        if (labelLeft < 0 || labelRight > width || labelTop < 0 || labelBottom > height) fits = false;
      });
      return { fits, entries, textOffset };
    };

    let scale = maxScale;
    scaleGroup.scale.setScalar(scale);
    let layout = measure();
    while (!layout.fits && scale > LABEL_MIN_PIE_SCALE) {
      scale -= 0.025;
      scaleGroup.scale.setScalar(scale);
      layout = measure();
    }
    if (!layout.fits) scaleGroup.scale.setScalar(scale);

    const { entries, textOffset } = layout;
    entries.forEach((entry) => {
      const row = overlay.children[entry.index];
      const leader = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pie__slice-leader");
      const stub = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pie__slice-stub");
      const label = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pie__slice-label");
      if (!leader || !stub || !label) return;
      const run = LABEL_GAP;
      const leaderY = entry.elbowY - entry.edge.y;
      const leaderX = entry.elbowX - entry.edge.x;
      leader.style.width = `${Math.hypot(leaderX, leaderY)}px`;
      leader.style.transform = `translate(${entry.edge.x}px, ${entry.edge.y}px) rotate(${Math.atan2(leaderY, leaderX)}rad)`;
      stub.style.width = `${run}px`;
      stub.style.transform = `translate(${entry.side === "right" ? entry.elbowX : entry.elbowX - run}px, ${entry.elbowY}px)`;
      label.style.transform = `translate(${entry.side === "right" ? entry.elbowX + textOffset : entry.elbowX - textOffset}px, ${entry.elbowY}px) translate(${entry.side === "left" ? "-100%" : "0"}, -50%)`;
    });
    overlay.style.visibility = "visible";
  });
  return null;
}

interface SliceTooltipAnchorProps {
  tooltipRef: RefObject<HTMLDivElement | null>;
  areaRef: RefObject<HTMLDivElement | null>;
  labelsRef: RefObject<HTMLDivElement | null>;
  groupRef: RefObject<THREE.Group | null>;
  slices: PieSlice[];
  /** The hovered slice, or undefined when none is hovered. */
  slice: PieSlice | undefined;
  /** Whether the hovered slice is also one of the `sliced` ones, which rests further out. */
  sliced: boolean;
  /** Whether slice labels are shown. The tooltip then goes beyond the label so it does not cover it. */
  withLabels: boolean;
  depth: number;
}

/**
 * Places the hover tooltip beside the hovered slice, outside the pie, with its arrow pointing at the slice.
 * It sits on the side of the pie the slice is on and flips when it would leave the chart. With slice labels on,
 * it sits beyond the slice's label. Writes the position straight to the DOM each frame. Renders nothing.
 */
function SliceTooltipAnchor({
  tooltipRef,
  areaRef,
  labelsRef,
  groupRef,
  slices,
  slice,
  sliced,
  withLabels,
  depth,
}: SliceTooltipAnchorProps) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, slice]);

  useFrame((state) => {
    const tooltip = tooltipRef.current;
    const area = areaRef.current;
    const group = groupRef.current;
    if (!slice || !tooltip || !area || !group) return;
    const { width, height } = state.size;
    group.updateWorldMatrix(true, false);
    const toScreen = (x: number, y: number, z: number) => {
      const point = new THREE.Vector3(x, y, z).applyMatrix4(group.matrixWorld).project(state.camera);
      return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
    };
    const centre = toScreen(0, 0, 0);
    const reach = PIE_RADIUS + HOVER_POP_DISTANCE + (sliced ? SLICED_DISTANCE : 0);
    const front = toScreen(slice.dirX * reach, slice.dirY * reach, depth / 2);
    const back = toScreen(slice.dirX * reach, slice.dirY * reach, -depth / 2);
    const distance = (point: { x: number; y: number }) => Math.hypot(point.x - centre.x, point.y - centre.y);
    const edge = distance(front) >= distance(back) ? front : back;

    const verticalRadius = Math.max(Math.abs(toScreen(0, reach, 0).y - centre.y), 1);
    let anchorX = { left: edge.x, right: edge.x };
    let anchorY = edge.y;
    let lean = Math.min(Math.max((edge.y - centre.y) / verticalRadius, -1), 1);
    let side: "left" | "right" = edge.x >= centre.x ? "right" : "left";
    const label = withLabels
      ? labelsRef.current?.children[slices.indexOf(slice)]?.querySelector<HTMLElement>(
          ".rds-comp-chart-3d-pie__slice-label",
        )
      : null;
    if (label) {
      const box = label.getBoundingClientRect();
      const origin = area.getBoundingClientRect();
      const labelCentreX = box.left + box.width / 2 - origin.left;
      side = labelCentreX >= centre.x ? "right" : "left";
      lean = 0;
      anchorX = { left: box.left - origin.left, right: box.right - origin.left };
      anchorY = box.top + box.height / 2 - origin.top;
    }

    const container = tooltip.offsetParent;
    const containerWidth = container instanceof HTMLElement ? container.clientWidth : width;
    const tooltipWidth = tooltip.offsetWidth;
    const tooltipHeight = tooltip.offsetHeight;
    const leftFor = (target: "left" | "right") =>
      area.offsetLeft +
      (target === "right" ? anchorX.right + TOOLTIP_OFFSET : anchorX.left - TOOLTIP_OFFSET - tooltipWidth);
    if (side === "right" && leftFor("right") + tooltipWidth > containerWidth) side = "left";
    else if (side === "left" && leftFor("left") < 0) side = "right";

    const left = Math.min(Math.max(leftFor(side), 0), Math.max(0, containerWidth - tooltipWidth));
    const top = Math.max(0, area.offsetTop + anchorY - tooltipHeight * (0.5 - 0.5 * lean));
    const arrowY = Math.min(Math.max(area.offsetTop + anchorY - top, TOOLTIP_OFFSET), tooltipHeight - TOOLTIP_OFFSET);
    tooltip.dataset.side = side;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.setProperty("--rds-comp-chart-3d-pie-tooltip-arrow-y", `${arrowY}px`);
  });
  return null;
}

const RdsComp3DPieChart = ({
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
  className,
  ref,
  sx,
  ...rest
}: RdsComp3DPieProps) => {
  const accessibleAltId = useId();
  const themeMode = useChartThemeMode();
  const tiltedRef = useRef<THREE.Group>(null);
  const pieScaleRef = useRef<THREE.Group>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const handleCanvasStore = useCanvasResizeSync(areaRef, `${height}|${width}|${size}|${className}`);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [animate] = useState(() => !prefersReducedMotion());
  const [introComplete, setIntroComplete] = useState(!animate);
  const handleIntroSettled = useCallback(() => setIntroComplete(true), []);

  const dataset = data.datasets[0];
  const values = dataset?.data;
  const labels = data.labels;
  const depth = Math.max(0, options?.depth ?? DEFAULT_DEPTH);
  const alpha = options?.alpha ?? DEFAULT_ALPHA;
  const slicedIndices = new Set(options?.sliced ?? []);
  const slices = useMemo(() => buildPieSlices(values ?? []), [values]);
  const backgroundColor = dataset?.backgroundColor;
  const valueCount = values?.length ?? 0;
  const colors = usePie3dColors(valueCount, backgroundColor);
  const swatchColor = (dataIndex: number) =>
    pieSwatchStyleColor(dataIndex, backgroundColor, colors[dataIndex] ?? "");
  const sliceLabelText = (slice: PieSlice) => {
    const name = labels?.[slice.index] ?? `Slice ${slice.index + 1}`;
    return `${name}: ${slice.percent.toFixed(1)}%`;
  };
  const legendItems = useMemo(
    () =>
      slices.map((slice) => ({
        index: slice.index,
        label: labels?.[slice.index] ?? `Slice ${slice.index + 1}`,
        color: swatchColor(slice.index),
      })),
    [slices, labels, colors, backgroundColor],
  );
  const lightIntensity = themeMode === "dark" ? LIGHT_AMBIENT_DARK : LIGHT_AMBIENT;
  const describedBy = chartAccessibleDescribedBy(accessibleAltId, description, labels, data.datasets);

  const hoveredSlice = slices.find((slice) => slice.index === hoveredIndex);
  const seriesName = dataset?.label?.trim();

  const areaStyle: CSSProperties =
    height !== undefined && width !== undefined
      ? { height: toCssSize(height), width: toCssSize(width) }
      : {
          ...(width !== undefined ? { width: toCssSize(width) } : {}),
          ...(height !== undefined
            ? ({ "--rds-comp-chart-3d-pie-size": toCssSize(height) } as CSSProperties)
            : {}),
        };

  return (
    <Box
      {...rest}
      id={id}
      ref={ref}
      className={clsx("rds-comp-chart-3d-pie", size && `rds-comp-chart-3d-pie--${size}`, className)}
      sx={sx}
    >
      {title ? (
        <div className={clsx("rds-comp-chart-3d-pie__title", subtitle && "rds-comp-chart-3d-pie__title--with-subtitle")}>
          {title}
        </div>
      ) : null}
      {subtitle ? <div className="rds-comp-chart-3d-pie__subtitle">{subtitle}</div> : null}
      {legend && legendItems.length > 0 ? (
        <ul className="rds-comp-chart-3d-pie__legend">
          {legendItems.map((item) => (
            <li key={item.index} className="rds-comp-chart-3d-pie__legend-item">
              <span
                className="rds-comp-chart-3d-pie__swatch"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        ref={areaRef}
        className={clsx(
          "rds-comp-chart-3d-pie__canvas",
          hoveredSlice !== undefined && "rds-comp-chart-3d-pie__canvas--pointer",
        )}
        role="img"
        aria-label={ariaLabel ?? "3D pie chart"}
        aria-describedby={describedBy}
        style={areaStyle}
        onPointerLeave={() => setHoveredIndex(null)}
      >
        {slices.length > 0 ? (
          <Canvas
            camera={{ position: [0, 0, CAMERA_DISTANCE], fov: CAMERA_FOV }}
            dpr={[1, 2]}
            gl={{ alpha: true, antialias: true }}
            frameloop="demand"
          >
            <ambientLight intensity={lightIntensity} />
            <directionalLight position={[3, 4, 5]} intensity={LIGHT_KEY} />
            <group ref={pieScaleRef}>
              <group ref={tiltedRef} position={[0, PIE_LIFT, 0]} rotation={[-(alpha * Math.PI) / 180, 0, 0]}>
                {slices.map((slice) => (
                  <SliceMesh
                    key={slice.index}
                    slice={slice}
                    color={colors[slice.index]}
                    depth={depth}
                    sliced={slicedIndices.has(slice.index)}
                    hovered={slice.index === hoveredIndex}
                    dimmed={hoveredIndex !== null && slice.index !== hoveredIndex}
                    animate={animate}
                    onHover={setHoveredIndex}
                  />
                ))}
              </group>
            </group>
            <PieIntro target={tiltedRef} animate={animate} onSettled={handleIntroSettled} />
            {sliceLabels ? (
              <SliceLabelsProjector
                overlayRef={labelsRef}
                groupRef={tiltedRef}
                scaleRef={pieScaleRef}
                slices={slices}
                labels={labels}
                depth={depth}
                introSettled={introComplete}
              />
            ) : null}
            <SliceTooltipAnchor
              tooltipRef={tooltipRef}
              areaRef={areaRef}
              labelsRef={labelsRef}
              groupRef={tiltedRef}
              slices={slices}
              slice={hoveredSlice}
              sliced={hoveredSlice !== undefined && slicedIndices.has(hoveredSlice.index)}
              withLabels={sliceLabels}
              depth={depth}
            />
            <CanvasStoreBridge onStore={handleCanvasStore} />
          </Canvas>
        ) : null}
        {sliceLabels && slices.length > 0 ? (
          <div ref={labelsRef} className="rds-comp-chart-3d-pie__slice-labels" aria-hidden="true">
            {slices.map((slice) => (
              <div key={slice.index} className="rds-comp-chart-3d-pie__slice">
                <span
                  className="rds-comp-chart-3d-pie__slice-leader"
                  style={{ backgroundColor: swatchColor(slice.index) }}
                />
                <span
                  className="rds-comp-chart-3d-pie__slice-stub"
                  style={{ backgroundColor: swatchColor(slice.index) }}
                />
                <span className="rds-comp-chart-3d-pie__slice-label">{sliceLabelText(slice)}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <div
        ref={tooltipRef}
        className="rds-comp-chart-3d-pie__tooltip"
        data-side="right"
        hidden={!hoveredSlice}
        aria-hidden="true"
      >
        {hoveredSlice ? (
          <>
            <div className="rds-comp-chart-3d-pie__tooltip-title">
              {labels?.[hoveredSlice.index] ?? `Slice ${hoveredSlice.index + 1}`}
            </div>
            <div className="rds-comp-chart-3d-pie__tooltip-body">
              <span
                className="rds-comp-chart-3d-pie__tooltip-swatch"
                style={{ backgroundColor: swatchColor(hoveredSlice.index) }}
                aria-hidden="true"
              />
              <span>{`${seriesName ? `${seriesName}: ` : ""}${hoveredSlice.percent.toFixed(1)}%`}</span>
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

RdsComp3DPieChart.displayName = "RdsComp3DPieChart";

/** @internal Scene parts, exported so tests can render them in a real React Three Fiber root. */
// eslint-disable-next-line react-refresh/only-export-components
export { PieIntro, SliceLabelsProjector, SliceMesh, SliceTooltipAnchor, buildPieSlices };

export default RdsComp3DPieChart;
