import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";
import clsx from "clsx";
import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { Canvas, useFrame, useStore, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ChartAccessibleAlternative, chartAccessibleDescribedBy } from "../chart-accessible-alternative";
import { easeOutCubic } from "./pie-intro-easing";
import { chartSeriesColors, getCSSVar, useChartThemeMode } from "../chart-utils";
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

// Visual and motion values come from the `chart.pie3d` design tokens (see design-tokens.ts).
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
// Defaults for the API props (documented on RdsComp3DPieOptions), not design values.
const DEFAULT_DEPTH = 0.3;
const DEFAULT_ALPHA = 45;

// Scene geometry and camera. These frame the pie in the canvas; they are not design values.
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
function PieIntro({ target, animate }: { target: RefObject<THREE.Group | null>; animate: boolean }) {
  const elapsed = useRef(animate ? 0 : INTRO_SECONDS);
  useFrame((state, delta) => {
    const group = target.current;
    if (!group) return;
    elapsed.current = Math.min(elapsed.current + delta, INTRO_SECONDS);
    const eased = easeOutCubic(elapsed.current / INTRO_SECONDS);
    group.rotation.z = -(1 - eased) * Math.PI;
    group.scale.setScalar(INTRO_START_SCALE + (1 - INTRO_START_SCALE) * eased);
    // Keep rendering only while the intro is running; the canvas is on demand otherwise.
    if (eased < 1) state.invalidate();
  });
  return null;
}

/** The React Three Fiber store of the canvas. */
type CanvasStore = ReturnType<typeof useStore>;

/** Passes the canvas store up to the chart so it can size the canvas before paint. Renders nothing. */
function CanvasStoreBridge({ onStore }: { onStore: (store: CanvasStore | null) => void }) {
  const store = useStore();
  useLayoutEffect(() => {
    onStore(store);
    return () => onStore(null);
  }, [store, onStore]);
  return null;
}

/** Resolves `var(--name, fallback)` to its computed value. Other colour strings are returned unchanged. */
function resolveCssColor(value: string): string {
  const match = value.match(/^var\((--[\w-]+)(?:,\s*([^)]+))?\)$/);
  if (!match) return value;
  return getCSSVar(match[1], match[2]?.trim() ?? "");
}

/** Colour for each slice: the dataset colour when given, otherwise the series palette. */
function sliceColors(count: number, custom: string[] | undefined): string[] {
  const palette = chartSeriesColors();
  return Array.from({ length: count }, (_, index) => {
    const color = custom?.[index];
    return color ? resolveCssColor(color) : palette[index % palette.length];
  });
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
    // Direction from the centre to the middle of the slice, used when the slice is pulled out.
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

/** Converts a number (px) or CSS length to a CSS size. */
function toCssSize(value: string | number | undefined): string | undefined {
  return typeof value === "number" ? `${value}px` : value;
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
    // Only a sliced slice rests out of the pie; every other slice stays in place so the pie stays round.
    // Hover adds the pop-out on top of that.
    const offset = (sliced ? SLICED_DISTANCE : 0) + HOVER_POP_DISTANCE * current.pop;
    mesh.position.x = slice.dirX * offset;
    mesh.position.y = slice.dirY * offset;
    material.opacity = current.opacity;
    // Keep rendering only while a slice is still moving; the canvas is on demand otherwise.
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
      <extrudeGeometry args={[slice.shape, { depth, bevelEnabled: false, curveSegments: CURVE_SEGMENTS }]} />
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
}: SliceLabelsProjectorProps) {
  const invalidate = useThree((state) => state.invalidate);
  // The canvas only draws when something changes, so ask for a frame to place the labels on mount.
  useEffect(() => {
    invalidate();
  }, [invalidate, slices, labels, depth]);
  // Labels off again: put the pie back to full size.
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
    const { width, height } = state.size;
    // Narrow charts get a smaller pie so the labels fit beside it.
    scaleGroup.scale.setScalar(Math.min(LABEL_SCALE, width * LABEL_SCALE_PER_PX));
    group.updateWorldMatrix(true, false);
    // Projects a point on the pie (in the pie's own space) to pixels inside the canvas.
    const toScreen = (x: number, y: number, z: number) => {
      const point = new THREE.Vector3(x, y, z).applyMatrix4(group.matrixWorld).project(state.camera);
      return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
    };
    const centre = toScreen(0, 0, 0);

    slices.forEach((slice, index) => {
      const row = overlay.children[index];
      const leader = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pie__slice-leader");
      const stub = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pie__slice-stub");
      const label = row?.querySelector<HTMLElement>(".rds-comp-chart-3d-pie__slice-label");
      if (!leader || !stub || !label) return;

      // The leader starts on the outline of the slice: the front or back rim, whichever is farther from the centre
      // on screen. Starting there keeps the label outside the pie's side wall. It points away from the centre.
      const front = toScreen(slice.dirX * PIE_RADIUS, slice.dirY * PIE_RADIUS, depth / 2);
      const back = toScreen(slice.dirX * PIE_RADIUS, slice.dirY * PIE_RADIUS, -depth / 2);
      const distance = (point: { x: number; y: number }) => Math.hypot(point.x - centre.x, point.y - centre.y);
      const edge = distance(front) >= distance(back) ? front : back;
      const dx = edge.x - centre.x;
      const dy = edge.y - centre.y;
      const length = Math.hypot(dx, dy) || 1;
      const ux = dx / length;
      const uy = dy / length;
      const labelWidth = label.offsetWidth;
      const labelHeight = label.offsetHeight;
      // The horizontal stub is LABEL_GAP long. The label text starts LABEL_TEXT_GAP past its end.
      const run = LABEL_GAP;
      const textOffset = run + LABEL_TEXT_GAP;

      // The angled part runs away from the centre. A label on a slice at the bottom would sit on the
      // pie's front wall, so for those the elbow drops by half the label's height: the label then sits below the pie.
      const drop = uy > LABEL_BELOW_DIRECTION ? labelHeight / 2 + LABEL_GAP : 0;
      const elbow = { x: edge.x + ux * LABEL_LEADER_LENGTH, y: edge.y + uy * LABEL_LEADER_LENGTH + drop };
      const leaderX = elbow.x - edge.x;
      const leaderY = elbow.y - edge.y;
      const leaderLength = Math.hypot(leaderX, leaderY);

      // Put the label on the side of the pie it is on, unless it would run out of the canvas.
      let side: "left" | "right" = ux >= 0 ? "right" : "left";
      if (side === "right" && elbow.x + textOffset + labelWidth > width) side = "left";
      else if (side === "left" && elbow.x - textOffset - labelWidth < 0) side = "right";

      leader.style.width = `${leaderLength}px`;
      leader.style.transform = `translate(${edge.x}px, ${edge.y}px) rotate(${Math.atan2(leaderY, leaderX)}rad)`;
      // The short horizontal part runs from the elbow to the label, which is vertically centred on it.
      stub.style.width = `${run}px`;
      stub.style.transform = `translate(${side === "right" ? elbow.x : elbow.x - run}px, ${elbow.y}px)`;
      label.style.transform = `translate(${side === "right" ? elbow.x + textOffset : elbow.x - textOffset}px, ${elbow.y}px) translate(${side === "left" ? "-100%" : "0"}, -50%)`;
    });
  });
  return null;
}

const RdsComp3DPieChart = ({
  data,
  options,
  id,
  height,
  width,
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
  // Re-renders on light/dark change so the colours and lighting are read again.
  const themeMode = useChartThemeMode();
  const tiltedRef = useRef<THREE.Group>(null);
  const pieScaleRef = useRef<THREE.Group>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const canvasStoreRef = useRef<CanvasStore | null>(null);
  const handleCanvasStore = useCallback((store: CanvasStore | null) => {
    canvasStoreRef.current = store;
  }, []);

  // React Three Fiber only sizes the canvas after the browser has painted the new box. For one frame the old,
  // larger canvas is then cut off by its wrapper. Sizing it here, before paint, removes that frame.
  useLayoutEffect(() => {
    const wrapper = areaRef.current?.firstElementChild;
    const store = canvasStoreRef.current;
    if (!store || !(wrapper instanceof HTMLElement)) return;
    const box = wrapper.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) store.getState().setSize(box.width, box.height);
  }, [height, width, className]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  // Users who ask for reduced motion get the final pie straight away.
  const [animate] = useState(
    () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );

  const dataset = data.datasets[0];
  const values = dataset?.data ?? [];
  const labels = data.labels;
  const depth = Math.max(0, options?.depth ?? DEFAULT_DEPTH);
  const alpha = options?.alpha ?? DEFAULT_ALPHA;
  const slicedIndices = new Set(options?.sliced ?? []);
  const slices = buildPieSlices(values);
  const colors = sliceColors(values.length, dataset?.backgroundColor);
  const legendItems = values.map((_, index) => ({
    index,
    label: labels?.[index] ?? `Slice ${index + 1}`,
    color: colors[index],
  }));
  const lightIntensity = themeMode === "dark" ? LIGHT_AMBIENT_DARK : LIGHT_AMBIENT;
  const describedBy = chartAccessibleDescribedBy(accessibleAltId, description, labels, data.datasets);

  const hoveredSlice = slices.find((slice) => slice.index === hoveredIndex);
  const seriesName = dataset?.label?.trim();

  // The tooltip follows the pointer by writing its position directly, so moving the mouse does not re-render the chart.
  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const tooltip = tooltipRef.current;
    // The tooltip is positioned against the root element, which also holds the title and legend.
    const root = tooltip?.parentElement;
    if (!tooltip || !root) return;
    const rect = root.getBoundingClientRect();
    tooltip.style.left = `${event.clientX - rect.left}px`;
    tooltip.style.top = `${event.clientY - rect.top}px`;
  };

  // A height on its own is the largest the chart may grow. A fixed inline height would stay
  // taller than a phone is wide, which clips the pie. Width and height together still set an exact box.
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
    <Box {...rest} id={id} ref={ref} className={clsx("rds-comp-chart-3d-pie", className)} sx={sx}>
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
        onPointerMove={handlePointerMove}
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
            {/* The outer group shrinks the pie when slice labels are shown; the inner group spins in and tilts. */}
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
            <PieIntro target={tiltedRef} animate={animate} />
            {sliceLabels ? (
              <SliceLabelsProjector
                overlayRef={labelsRef}
                groupRef={tiltedRef}
                scaleRef={pieScaleRef}
                slices={slices}
                labels={labels}
                depth={depth}
              />
            ) : null}
            <CanvasStoreBridge onStore={handleCanvasStore} />
          </Canvas>
        ) : null}
        {sliceLabels && slices.length > 0 ? (
          <div ref={labelsRef} className="rds-comp-chart-3d-pie__slice-labels" aria-hidden="true">
            {slices.map((slice) => (
              <div key={slice.index} className="rds-comp-chart-3d-pie__slice">
                <span
                  className="rds-comp-chart-3d-pie__slice-leader"
                  style={{ backgroundColor: colors[slice.index] }}
                />
                <span
                  className="rds-comp-chart-3d-pie__slice-stub"
                  style={{ backgroundColor: colors[slice.index] }}
                />
                <span className="rds-comp-chart-3d-pie__slice-label">
                  {labels?.[slice.index] ?? `Slice ${slice.index + 1}`}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <div ref={tooltipRef} className="rds-comp-chart-3d-pie__tooltip" hidden={!hoveredSlice} aria-hidden="true">
        {hoveredSlice ? (
          <>
            <div className="rds-comp-chart-3d-pie__tooltip-title">
              {labels?.[hoveredSlice.index] ?? `Slice ${hoveredSlice.index + 1}`}
            </div>
            <div className="rds-comp-chart-3d-pie__tooltip-body">
              <span
                className="rds-comp-chart-3d-pie__tooltip-swatch"
                style={{ backgroundColor: colors[hoveredSlice.index] }}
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
export default RdsComp3DPieChart;
