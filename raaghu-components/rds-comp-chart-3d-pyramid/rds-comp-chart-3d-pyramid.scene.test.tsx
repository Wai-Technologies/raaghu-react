import React, { useRef, type ReactElement } from 'react';
import { act as domAct, render, waitFor } from '@testing-library/react';
import { _roots, act, advance, createRoot, extend } from '@react-three/fiber';
import * as THREE from 'three';
import RdsComp3DPyramidChart, {
  PYRAMID_CAMERA,
  PyramidLayout,
  SliceLabelsProjector,
  SliceMesh,
  SliceTooltipAnchor,
  buildPyramidSlices,
  fitPyramidToHeight,
  fitPyramidToLabels,
  withMinimumSliceHeight,
} from './rds-comp-chart-3d-pyramid';
import { pyramid3dTokens } from '../../raaghu-react-themes/tokens/pyramid3d-tokens';

jest.mock('./rds-comp-chart-3d-pyramid.scss', () => ({}));

jest.mock('three', () => {
  const actual = jest.requireActual('three');
  class FakeRenderer {
    domElement: HTMLCanvasElement;
    shadowMap = { enabled: false, type: 0 };
    xr = { addEventListener: () => undefined, removeEventListener: () => undefined, enabled: false };
    outputColorSpace = 'srgb';
    toneMapping = 0;
    render = jest.fn();
    setSize = jest.fn();
    setPixelRatio = jest.fn();
    setClearAlpha = jest.fn();
    getPixelRatio = () => 1;
    dispose = jest.fn();
    constructor(parameters: { canvas: HTMLCanvasElement }) {
      this.domElement = parameters.canvas;
    }
  }
  return { ...actual, __esModule: true, WebGLRenderer: FakeRenderer };
});

const BOUNDS = { width: 400, height: 300, top: 0, left: 0, bottom: 300, right: 400, x: 0, y: 0 };
jest.mock('react-use-measure', () => ({
  __esModule: true,
  default: () => [jest.fn(), BOUNDS, jest.fn()],
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const num = (value: string) => Number(value);
const HOVER_POP_SCALE = num(pyramid3dTokens.hoverPopScale);
const HOVER_DIM_OPACITY = num(pyramid3dTokens.hoverDimOpacity);
const INTRO_START_SCALE = num(pyramid3dTokens.introStartScale);
const WIDTH_RATIO = num(pyramid3dTokens.widthRatio);
const HEIGHT_RATIO = num(pyramid3dTokens.heightRatio);
const MAX_BASE_TO_HEIGHT = num(pyramid3dTokens.maxBaseToHeight);
/** Base radius in px for a chart: the width share, but never more than the shape (base to height) allows. */
const baseRadiusPx = (width: number, height: number) =>
  Math.min((WIDTH_RATIO * width) / 2, (MAX_BASE_TO_HEIGHT * HEIGHT_RATIO * height) / 2);
const CENTER_Y = num(pyramid3dTokens.centerY);
const VERTICAL_MID = num(pyramid3dTokens.verticalMid);
const MIN_RADIUS_RATIO = num(pyramid3dTokens.minRadiusRatio);
const EDGE_MARGIN = num(pyramid3dTokens.edgeMargin);
const LABEL_GAP = num(pyramid3dTokens.labelGap);
const LABEL_SPACING = num(pyramid3dTokens.labelSpacing);
const LABEL_RESERVED = num(pyramid3dTokens.labelLeaderLength) + LABEL_GAP + num(pyramid3dTokens.labelTextGap);
const TOOLTIP_OFFSET = num(pyramid3dTokens.tooltipOffset);

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 300;
const VISIBLE_HEIGHT = 2 * Math.tan(THREE.MathUtils.degToRad(PYRAMID_CAMERA.fov / 2)) * PYRAMID_CAMERA.position[2];
const UNITS_PER_PX = VISIBLE_HEIGHT / CANVAS_HEIGHT;

type Handlers = Record<string, (event: { stopPropagation: () => void }) => void>;
const handlersOf = (object: THREE.Object3D) =>
  (object as unknown as { __r3f: { handlers: Handlers } }).__r3f.handlers;
const pointer = { stopPropagation: () => undefined };

let warn: jest.SpyInstance;
beforeEach(() => {
  const original = console.warn;
  warn = jest.spyOn(console, 'warn').mockImplementation((message?: unknown, ...rest: unknown[]) => {
    if (String(message).includes('THREE.Clock')) return;
    original(message, ...rest);
  });
});
afterEach(() => warn.mockRestore());

const fakeRenderer = () =>
  new (THREE.WebGLRenderer as unknown as new (p: { canvas: HTMLCanvasElement }) => THREE.WebGLRenderer)({
    canvas: document.createElement('canvas'),
  });

async function mountScene(element: ReactElement) {
  extend(THREE as never);
  const canvas = document.createElement('canvas');
  const root = createRoot(canvas);
  await act(async () => {
    await root.configure({
      gl: fakeRenderer(),
      size: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, top: 0, left: 0 },
      frameloop: 'never',
      camera: { position: PYRAMID_CAMERA.position, fov: PYRAMID_CAMERA.fov },
    });
    root.render(element);
  });
  const store = _roots.get(canvas)!.store;
  store.getState().camera.updateMatrixWorld(true);
  return {
    store,
    scene: () => store.getState().scene,
    update: (next: ReactElement) => act(async () => root.render(next)),
    unmount: () => act(async () => root.unmount()),
  };
}

const meshesOf = (scene: THREE.Object3D) => {
  const found: THREE.Mesh[] = [];
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) found.push(child as THREE.Mesh);
  });
  return found;
};

/** Projects a point of the unit cone to px in the canvas, the way the chart does. */
const toPx = (view: Awaited<ReturnType<typeof mountScene>>, x: number, y: number, z: number) => {
  const { camera, scene, size } = view.store.getState();
  const scale = scene.getObjectByName('scale') as THREE.Group;
  scale.updateWorldMatrix(true, false);
  camera.updateMatrixWorld();
  const point = new THREE.Vector3(x, y, z).applyMatrix4(scale.matrixWorld).project(camera);
  return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height };
};

const labelClass = (name: string) => `rds-comp-chart-3d-pyramid__slice-${name}`;

const buildOverlay = (count: number) => {
  const overlay = document.createElement('div');
  for (let index = 0; index < count; index += 1) {
    const row = document.createElement('div');
    ['leader', 'stub', 'label'].forEach((part) => {
      const span = document.createElement('span');
      span.className = labelClass(part);
      row.appendChild(span);
    });
    overlay.appendChild(row);
  }
  return overlay;
};

const part = (overlay: HTMLElement, index: number, name: string) =>
  overlay.children[index].querySelector<HTMLElement>(`.${labelClass(name)}`) as HTMLElement;

const sizeLabel = (element: HTMLElement, width: number, height: number) => {
  Object.defineProperty(element, 'offsetWidth', { value: width, configurable: true });
  Object.defineProperty(element, 'offsetHeight', { value: height, configurable: true });
};

describe('buildPyramidSlices', () => {
  it('builds one slice per positive value, with the share of the total', () => {
    const slices = buildPyramidSlices([10, 0, 30]);
    expect(slices.map((slice) => slice.index)).toEqual([0, 2]);
    expect(slices[0].percent).toBeCloseTo(25);
    expect(slices[1].percent).toBeCloseTo(75);
    expect(slices[0].value).toBe(10);
  });

  it('stacks the slices from the base to the apex, each as tall as its share', () => {
    const slices = buildPyramidSlices([10, 20, 70]);
    expect(slices[0].bottom).toBe(0);
    expect(slices[0].top).toBeCloseTo(0.1);
    expect(slices[1].bottom).toBeCloseTo(0.1);
    expect(slices[1].top).toBeCloseTo(0.3);
    expect(slices[2].bottom).toBeCloseTo(0.3);
    expect(slices[2].top).toBe(1);
  });

  it.each([
    [[0.1, 0.2, 0.3]],
    [[15654, 4064, 1987, 976, 846]],
    [[0.7, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]],
  ])('leaves no gap between slices and ends exactly at the apex despite rounding, for %j', (values) => {
    const slices = buildPyramidSlices(values);
    slices.slice(1).forEach((slice, i) => expect(slice.bottom).toBe(slices[i].top));
    expect(slices[slices.length - 1].top).toBe(1);
    expect(slices[slices.length - 1].middle).toBeCloseTo((slices[slices.length - 1].bottom + 1) / 2, 12);
  });

  it('puts the middle of each slice halfway between its edges', () => {
    buildPyramidSlices([1, 2, 3]).forEach((slice) => expect(slice.middle).toBeCloseTo((slice.bottom + slice.top) / 2));
  });

  it('draws a single value as the whole pyramid', () => {
    const [slice] = buildPyramidSlices([7]);
    expect(slice.bottom).toBe(0);
    expect(slice.top).toBe(1);
    expect(slice.percent).toBeCloseTo(100);
  });

  it('draws nothing when no value is positive', () => {
    expect(buildPyramidSlices([0, -1, Number.NaN])).toEqual([]);
    expect(buildPyramidSlices([])).toEqual([]);
  });

  it('skips negative, infinite and non-numeric values but keeps the indexes of the rest', () => {
    const slices = buildPyramidSlices([5, -3, Number.POSITIVE_INFINITY, Number.NaN, 5]);
    expect(slices.map((slice) => slice.index)).toEqual([0, 4]);
    expect(slices[0].percent).toBeCloseTo(50);
  });
});

describe('withMinimumSliceHeight', () => {
  const MIN_SLICE_SHARE = num(pyramid3dTokens.minSliceShare);
  const heightOf = (slice: { bottom: number; top: number }) => slice.top - slice.bottom;
  const funnel = [15654, 4064, 1987, 976, 846];

  it('raises the thin top slices to the minimum share and takes the room from the bigger ones', () => {
    const slices = withMinimumSliceHeight(buildPyramidSlices(funnel), MIN_SLICE_SHARE);
    expect(heightOf(slices[2])).toBeCloseTo(MIN_SLICE_SHARE, 10);
    expect(heightOf(slices[3])).toBeCloseTo(MIN_SLICE_SHARE, 10);
    expect(heightOf(slices[4])).toBeCloseTo(MIN_SLICE_SHARE, 10);
    expect(heightOf(slices[0])).toBeGreaterThan(heightOf(slices[1]));
    expect(heightOf(slices[1])).toBeGreaterThan(MIN_SLICE_SHARE);
  });

  it('still stacks the slices with no gap, ends at the apex, and keeps the real values', () => {
    const slices = withMinimumSliceHeight(buildPyramidSlices(funnel), MIN_SLICE_SHARE);
    expect(slices[0].bottom).toBe(0);
    slices.slice(1).forEach((slice, i) => expect(slice.bottom).toBe(slices[i].top));
    expect(slices[slices.length - 1].top).toBe(1);
    expect(slices[4].value).toBe(846);
    expect(slices[4].percent).toBeCloseTo((846 / 23527) * 100, 10);
    slices.forEach((slice) => expect(slice.middle).toBeCloseTo((slice.bottom + slice.top) / 2, 12));
  });

  it('leaves slices that are already tall enough exactly as they were', () => {
    const built = buildPyramidSlices([50, 30, 20]);
    expect(withMinimumSliceHeight(built, MIN_SLICE_SHARE)).toEqual(built);
  });

  it('shares the height equally when there are too many slices for each to reach the minimum', () => {
    const slices = withMinimumSliceHeight(buildPyramidSlices(Array.from({ length: 13 }, () => 1)), MIN_SLICE_SHARE);
    slices.forEach((slice) => expect(heightOf(slice)).toBeCloseTo(1 / 13, 10));
    expect(slices[slices.length - 1].top).toBe(1);
  });

  it('returns a single slice as the whole pyramid, and nothing for no slices', () => {
    const [only] = withMinimumSliceHeight(buildPyramidSlices([7]), MIN_SLICE_SHARE);
    expect(only.bottom).toBe(0);
    expect(only.top).toBe(1);
    expect(withMinimumSliceHeight([], MIN_SLICE_SHARE)).toEqual([]);
  });
});

describe('fitPyramidToLabels', () => {
  const fit = (labelWidths: number[], middles = [0.25, 0.65, 0.9], labelHeights = middles.map(() => 0), width = 400) =>
    fitPyramidToLabels({ width, height: CANVAS_HEIGHT, labelWidths, labelHeights, middles });

  const MAX_RADIUS = baseRadiusPx(CANVAS_WIDTH, CANVAS_HEIGHT);

  it('keeps the normal size, centred, when there are no labels', () => {
    expect(fit([], [])).toEqual({ radius: MAX_RADIUS, centre: CANVAS_WIDTH / 2 });
  });

  it('narrows to the height cap on a short chart, even with no labels', () => {
    const short = fitPyramidToLabels({ width: 900, height: 200, labelWidths: [], labelHeights: [], middles: [] });
    expect(short.radius).toBeCloseTo((MAX_BASE_TO_HEIGHT * HEIGHT_RATIO * 200) / 2, 10);
    expect(short.radius).toBeLessThan((WIDTH_RATIO * 900) / 2);
    expect(short.radius).toBeCloseTo(baseRadiusPx(900, 200), 10);
  });

  it('keeps the normal size, centred, when the labels are short', () => {
    expect(fit([40, 40, 40])).toEqual({ radius: MAX_RADIUS, centre: CANVAS_WIDTH / 2 });
  });

  it('moves left, keeping its size, when the labels are wider than the room on the right', () => {
    const { radius, centre } = fit([80, 80, 80]);
    expect(radius).toBe(MAX_RADIUS);
    expect(centre).toBeLessThan(CANVAS_WIDTH / 2);
    expect(centre).toBeCloseTo(CANVAS_WIDTH - EDGE_MARGIN - LABEL_RESERVED - 80 - MAX_RADIUS * (1 - 0.25));
  });

  it('shrinks, once it is at the left edge, when the labels are wider still', () => {
    const { radius, centre } = fit([250], [0.25]);
    expect(radius).toBeCloseTo((CANVAS_WIDTH - 2 * EDGE_MARGIN - LABEL_RESERVED - 250) / (2 - 0.25));
    expect(radius).toBeLessThan(MAX_RADIUS);
    expect(centre).toBeCloseTo(radius + EDGE_MARGIN);
  });

  it('never shrinks below the minimum, even when a label is wider than the chart', () => {
    const { radius, centre } = fit([1000, 1000, 1000]);
    expect(radius).toBeCloseTo(MIN_RADIUS_RATIO * CANVAS_WIDTH);
    expect(centre).toBeCloseTo(radius + EDGE_MARGIN);
  });

  it('keeps the labels and the pyramid inside the chart', () => {
    [[100, 120, 140], [200, 80, 60], [260, 260, 260]].forEach((widths) => {
      const { radius, centre } = fit(widths);
      expect(centre - radius).toBeGreaterThanOrEqual(EDGE_MARGIN - 0.001);
      [0.25, 0.65, 0.9].forEach((middle, index) => {
        const labelEnd = centre + radius * (1 - middle) + LABEL_RESERVED + widths[index];
        expect(labelEnd).toBeLessThanOrEqual(CANVAS_WIDTH - EDGE_MARGIN + 0.001);
      });
    });
  });

  it('allows for labels that are pushed down the wider pyramid by the label above', () => {
    const middles = [0.9, 0.8];
    const alone = fit([250, 250], middles, [0, 0]);
    const stacked = fit([250, 250], middles, [40, 40]);
    expect(stacked.radius).toBeLessThan(alone.radius);
  });

  it('is narrower on a narrower chart', () => {
    expect(fit([200], [0.25], [0], 300).radius).toBeLessThan(fit([200], [0.25], [0], 400).radius);
  });
});

describe('fitPyramidToHeight', () => {
  const D = PYRAMID_CAMERA.position[2];
  const nearer = (z: number) => D / (D - z);
  const AVAILABLE = HEIGHT_RATIO * VISIBLE_HEIGHT;
  const CENTRE = (VERTICAL_MID - CENTER_Y) * VISIBLE_HEIGHT;
  const RADIUS = baseRadiusPx(CANVAS_WIDTH, CANVAS_HEIGHT) * UNITS_PER_PX;
  const TOP = CENTRE + AVAILABLE / 2;
  const BOTTOM = CENTRE - AVAILABLE / 2;

  const fit = (tiltDegrees: number, radius = RADIUS) =>
    fitPyramidToHeight({ radius, tilt: THREE.MathUtils.degToRad(tiltDegrees), available: AVAILABLE, centre: CENTRE });

  /** Screen heights, in scene units, of the apex and the front and back of the base. */
  const reach = (tiltDegrees: number, radius = RADIUS) => {
    const { radius: r, height, baseY } = fit(tiltDegrees, radius);
    const tilt = THREE.MathUtils.degToRad(tiltDegrees);
    return {
      apex: (baseY + height * Math.cos(tilt)) * nearer(height * Math.sin(tilt)),
      front: (baseY - r * Math.sin(tilt)) * nearer(r * Math.cos(tilt)),
      back: (baseY + r * Math.sin(tilt)) * nearer(-r * Math.cos(tilt)),
    };
  };

  it('keeps the asked radius when the base fits', () => {
    [0, 10, 35].forEach((tilt) => expect(fit(tilt).radius).toBe(RADIUS));
  });

  it('fills the band from the front of the base to the apex', () => {
    [0, 5, 10, 20, 35, 45].forEach((tilt) => {
      const { apex, front } = reach(tilt);
      expect(apex).toBeCloseTo(TOP, 3);
      expect(front).toBeCloseTo(BOTTOM, 3);
    });
  });

  it('makes the pyramid lower when it is looked down on than when it is seen side-on', () => {
    expect(fit(10).height).toBeLessThan(fit(0).height);
    expect(fit(0).height).toBeLessThanOrEqual(AVAILABLE);
  });

  it('keeps the back of the base inside the band', () => {
    [0, 10, 35, 60, 75, 90].forEach((tilt) => {
      const { back } = reach(tilt);
      expect(back).toBeLessThanOrEqual(TOP + 0.001);
    });
  });

  it('narrows the base, once it is wider than the band is tall, when tilted steeply', () => {
    const wide = RADIUS * 3;
    const steep = fit(90, wide);
    expect(steep.radius).toBeLessThan(wide);
    expect(steep.radius).toBeLessThanOrEqual(AVAILABLE / 2 + 0.001);
    expect(fit(10, wide).radius).toBe(wide);
  });

  it('fits a steeply tilted base inside the band', () => {
    [60, 75, 90].forEach((tilt) => {
      const { apex, front, back } = reach(tilt, RADIUS * 3);
      expect(Math.max(apex, back)).toBeLessThanOrEqual(TOP + 0.001);
      expect(front).toBeGreaterThanOrEqual(BOTTOM - 0.001);
    });
  });

  it('centres the drawing in the band when the pyramid cannot be as tall as the band', () => {
    const { apex, front } = reach(60, RADIUS / 5);
    expect((apex + front) / 2).toBeCloseTo(CENTRE, 1);
    expect(apex).toBeLessThan(TOP);
  });

  it('never collapses the pyramid, even when seen from straight above', () => {
    expect(fit(90).height).toBeGreaterThan(0);
    expect(fit(90).height).toBeGreaterThanOrEqual(AVAILABLE * 0.1);
  });

  it('never makes the pyramid taller than the band', () => {
    [0, 10, 35, 60, 90].forEach((tilt) => expect(fit(tilt).height).toBeLessThanOrEqual(AVAILABLE + 1e-9));
  });
});

describe('PyramidLayout', () => {
  const slices = buildPyramidSlices([5, 3, 2]);

  const LayoutScene = ({
    alpha = 10,
    animate = true,
    overlay,
    withLabels = false,
  }: {
    alpha?: number;
    animate?: boolean;
    overlay?: HTMLElement;
    withLabels?: boolean;
  }) => {
    const tilt = useRef<THREE.Group>(null);
    const scale = useRef<THREE.Group>(null);
    const labels = useRef<HTMLDivElement>((overlay ?? document.createElement('div')) as HTMLDivElement);
    return (
      <>
        <group ref={tilt} name="tilt">
          <group ref={scale} name="scale" />
        </group>
        <PyramidLayout
          tiltRef={tilt}
          scaleRef={scale}
          labelsRef={labels}
          slices={slices}
          alpha={alpha}
          withLabels={withLabels}
          animate={animate}
        />
      </>
    );
  };

  const tiltOf = (scene: THREE.Object3D) => scene.getObjectByName('tilt') as THREE.Group;
  const scaleOf = (scene: THREE.Object3D) => scene.getObjectByName('scale') as THREE.Group;
  const finish = () => {
    advance(0.016);
    advance(5);
    advance(6);
  };

  it('tilts the pyramid towards the viewer by alpha degrees', async () => {
    const view = await mountScene(<LayoutScene alpha={25} />);
    finish();
    expect(tiltOf(view.scene()).rotation.x).toBeCloseTo(THREE.MathUtils.degToRad(25));
    await view.unmount();
  });

  it('retilts when alpha changes', async () => {
    const view = await mountScene(<LayoutScene alpha={10} />);
    finish();
    await view.update(<LayoutScene alpha={40} />);
    advance(7);
    expect(tiltOf(view.scene()).rotation.x).toBeCloseTo(THREE.MathUtils.degToRad(40));
    await view.unmount();
  });

  it('makes the base as wide as the chart allows: its width ratio, or its shape on a short chart', async () => {
    const view = await mountScene(<LayoutScene />);
    finish();
    const left = toPx(view, -1, 0, 0);
    const right = toPx(view, 1, 0, 0);
    expect(right.x - left.x).toBeCloseTo(2 * baseRadiusPx(CANVAS_WIDTH, CANVAS_HEIGHT), 1);
    expect((left.x + right.x) / 2).toBeCloseTo(CANVAS_WIDTH / 2, 1);
    await view.unmount();
  });

  it('makes a side-on pyramid as tall as the height ratio, centred at the centre ratio', async () => {
    const view = await mountScene(<LayoutScene alpha={0} />);
    finish();
    const apex = toPx(view, 0, 1, 0);
    const base = toPx(view, 0, 0, 1);
    expect(base.y - apex.y).toBeCloseTo(HEIGHT_RATIO * CANVAS_HEIGHT, 1);
    expect((base.y + apex.y) / 2).toBeCloseTo(CENTER_Y * CANVAS_HEIGHT, 1);
    await view.unmount();
  });

  it.each([
    [400, 300],
    [900, 300],
    [220, 220],
    [300, 600],
  ])('keeps the whole pyramid inside a %ix%i chart at any tilt', async (width, height) => {
    for (const alpha of [0, 10, 35, 60, 75, 90]) {
      const view = await mountScene(<LayoutScene alpha={alpha} />);
      await act(async () => view.store.getState().setSize(width, height));
      view.store.getState().camera.updateMatrixWorld(true);
      finish();
      const points = [
        toPx(view, 0, 1, 0),
        toPx(view, 0, 0, 1),
        toPx(view, 0, 0, -1),
        toPx(view, 1, 0, 0),
        toPx(view, -1, 0, 0),
      ];
      points.forEach((point) => {
        expect(point.x).toBeGreaterThanOrEqual(-0.5);
        expect(point.x).toBeLessThanOrEqual(width + 0.5);
        expect(point.y).toBeGreaterThanOrEqual(-0.5);
        expect(point.y).toBeLessThanOrEqual(height + 0.5);
      });
      await view.unmount();
    }
  });

  it.each([
    [400, 300],
    [900, 300],
    [300, 600],
  ])('draws within the height ratio of a %ix%i chart, allowing for perspective', async (width, height) => {
    for (const alpha of [5, 10, 20, 35, 50, 60, 75, 90]) {
      const view = await mountScene(<LayoutScene alpha={alpha} />);
      await act(async () => view.store.getState().setSize(width, height));
      view.store.getState().camera.updateMatrixWorld(true);
      finish();
      const ys = [toPx(view, 0, 1, 0), toPx(view, 0, 0, 1), toPx(view, 0, 0, -1)].map((point) => point.y);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThanOrEqual(HEIGHT_RATIO * height + 0.5);
      await view.unmount();
    }
  });

  it('narrows the base on a wide, short chart when it is tilted steeply, so the ellipse still fits', async () => {
    const baseWidthAt = async (alpha: number) => {
      const view = await mountScene(<LayoutScene alpha={alpha} />);
      await act(async () => view.store.getState().setSize(900, CANVAS_HEIGHT));
      finish();
      const width = toPx(view, 1, 0, 0).x - toPx(view, -1, 0, 0).x;
      await view.unmount();
      return width;
    };
    expect(await baseWidthAt(10)).toBeCloseTo(
      Math.min(WIDTH_RATIO * 900, MAX_BASE_TO_HEIGHT * HEIGHT_RATIO * CANVAS_HEIGHT),
      1,
    );
    expect(await baseWidthAt(90)).toBeLessThan(WIDTH_RATIO * 900);
    expect(await baseWidthAt(90)).toBeLessThanOrEqual(HEIGHT_RATIO * CANVAS_HEIGHT + 0.5);
  });

  it('puts the front of the base as low as the height ratio allows when tilted', async () => {
    const view = await mountScene(<LayoutScene alpha={10} />);
    finish();
    const apex = toPx(view, 0, 1, 0);
    const front = toPx(view, 0, 0, 1);
    expect(front.y - apex.y).toBeCloseTo(HEIGHT_RATIO * CANVAS_HEIGHT, 0);
    await view.unmount();
  });

  it('never collapses the pyramid when seen from straight above', async () => {
    const view = await mountScene(<LayoutScene alpha={90} />);
    finish();
    expect(scaleOf(view.scene()).scale.y).toBeGreaterThan(0);
    await view.unmount();
  });

  it('grows the pyramid in from its base, ending at its final size', async () => {
    const view = await mountScene(<LayoutScene />);
    advance(0.016);
    const early = scaleOf(view.scene()).scale.y;
    const baseY = tiltOf(view.scene()).position.y;
    finish();
    const final = scaleOf(view.scene()).scale.y;
    expect(early).toBeGreaterThanOrEqual(INTRO_START_SCALE * final - 0.001);
    expect(early).toBeLessThan(final);
    expect(tiltOf(view.scene()).position.y).toBeCloseTo(baseY);
    expect(scaleOf(view.scene()).scale.x).toBeCloseTo(baseRadiusPx(CANVAS_WIDTH, CANVAS_HEIGHT) * UNITS_PER_PX);
    expect(scaleOf(view.scene()).scale.z).toBeCloseTo(scaleOf(view.scene()).scale.x);
    await view.unmount();
  });

  it('asks for another frame only while the intro runs', async () => {
    const view = await mountScene(<LayoutScene />);
    const invalidate = jest.fn();
    view.store.setState({ invalidate });
    advance(0.016);
    expect(invalidate).toHaveBeenCalled();
    advance(5);
    invalidate.mockClear();
    advance(6);
    expect(invalidate).not.toHaveBeenCalled();
    await view.unmount();
  });

  it('draws the final pyramid straight away when animation is off', async () => {
    const view = await mountScene(<LayoutScene animate={false} />);
    advance(0.016);
    expect(scaleOf(view.scene()).scale.x).toBeCloseTo(baseRadiusPx(CANVAS_WIDTH, CANVAS_HEIGHT) * UNITS_PER_PX);
    await view.unmount();
  });

  it('stays centred without slice labels', async () => {
    const view = await mountScene(<LayoutScene />);
    finish();
    expect(tiltOf(view.scene()).position.x).toBeCloseTo(0);
    await view.unmount();
  });

  it('moves left to leave room for wide slice labels, and comes back when they go', async () => {
    const overlay = buildOverlay(slices.length);
    slices.forEach((_, index) => sizeLabel(part(overlay, index, 'label'), 150, 0));
    const view = await mountScene(<LayoutScene overlay={overlay} withLabels />);
    finish();
    expect(tiltOf(view.scene()).position.x).toBeLessThan(0);
    const left = toPx(view, -1, 0, 0);
    expect(left.x).toBeGreaterThanOrEqual(EDGE_MARGIN - 0.5);

    await view.update(<LayoutScene overlay={overlay} withLabels={false} />);
    advance(7);
    expect(tiltOf(view.scene()).position.x).toBeCloseTo(0);
    await view.unmount();
  });

  it('shrinks to make room on a narrow chart', async () => {
    const overlay = buildOverlay(slices.length);
    slices.forEach((_, index) => sizeLabel(part(overlay, index, 'label'), 150, 0));
    const view = await mountScene(<LayoutScene overlay={overlay} withLabels />);
    finish();
    const wide = scaleOf(view.scene()).scale.x;
    await act(async () => view.store.getState().setSize(220, CANVAS_HEIGHT));
    advance(7);
    expect(scaleOf(view.scene()).scale.x).toBeLessThan(wide);
    await view.unmount();
  });

  it('does nothing before its groups exist', async () => {
    const Missing = () => {
      const tilt = useRef<THREE.Group>(null);
      const scale = useRef<THREE.Group>(null);
      const labels = useRef<HTMLDivElement>(null);
      return (
        <PyramidLayout
          tiltRef={tilt}
          scaleRef={scale}
          labelsRef={labels}
          slices={slices}
          alpha={10}
          withLabels={false}
          animate
        />
      );
    };
    const view = await mountScene(<Missing />);
    expect(() => advance(0.016)).not.toThrow();
    await view.unmount();
  });
});

describe('SliceMesh', () => {
  const slices = buildPyramidSlices([10, 20, 30]);
  const onHover = jest.fn();

  const Pyramid = ({ hovered = null, animate = false }: { hovered?: number | null; animate?: boolean }) => (
    <>
      {slices.map((slice) => (
        <SliceMesh
          key={slice.index}
          slice={slice}
          color="#ff0000"
          hovered={hovered === slice.index}
          dimmed={hovered !== null && hovered !== slice.index}
          animate={animate}
          onHover={onHover}
        />
      ))}
    </>
  );

  beforeEach(() => onHover.mockClear());

  it('draws one open band of the cone per slice', async () => {
    const view = await mountScene(<Pyramid />);
    const meshes = meshesOf(view.scene());
    expect(meshes).toHaveLength(3);
    meshes.forEach((mesh, index) => {
      expect(mesh.geometry).toBeInstanceOf(THREE.CylinderGeometry);
      const { parameters } = mesh.geometry as THREE.CylinderGeometry;
      expect(parameters.openEnded).toBe(true);
      expect(parameters.radiusTop).toBeCloseTo(1 - slices[index].top);
      expect(parameters.radiusBottom).toBeCloseTo(1 - slices[index].bottom);
      expect(parameters.height).toBeCloseTo(slices[index].top - slices[index].bottom);
    });
    await view.unmount();
  });

  it('stacks the bands without gaps and ends in a point at the apex', async () => {
    const view = await mountScene(<Pyramid />);
    const meshes = meshesOf(view.scene());
    meshes.forEach((mesh, index) => expect(mesh.position.y).toBeCloseTo(slices[index].middle));
    expect((meshes[2].geometry as THREE.CylinderGeometry).parameters.radiusTop).toBeCloseTo(0);
    expect((meshes[0].geometry as THREE.CylinderGeometry).parameters.radiusBottom).toBeCloseTo(1);
    for (let i = 1; i < meshes.length; i += 1) {
      expect((meshes[i].geometry as THREE.CylinderGeometry).parameters.radiusBottom).toBeCloseTo(
        (meshes[i - 1].geometry as THREE.CylinderGeometry).parameters.radiusTop,
      );
    }
    await view.unmount();
  });

  it('colours the band and makes it transparent so it can dim', async () => {
    const view = await mountScene(<Pyramid />);
    const material = meshesOf(view.scene())[0].material as THREE.MeshStandardMaterial;
    expect(material.color.getHexString()).toBe('ff0000');
    expect(material.transparent).toBe(true);
    await view.unmount();
  });

  it('keeps the same geometry when only the hover state changes', async () => {
    const view = await mountScene(<Pyramid />);
    const before = meshesOf(view.scene()).map((mesh) => mesh.geometry);
    await view.update(<Pyramid hovered={1} />);
    await view.update(<Pyramid hovered={2} />);
    await view.update(<Pyramid />);
    const after = meshesOf(view.scene()).map((mesh) => mesh.geometry);
    after.forEach((geometry, index) => expect(geometry).toBe(before[index]));
    await view.unmount();
  });

  it('widens a hovered slice and dims the others', async () => {
    const view = await mountScene(<Pyramid hovered={1} />);
    advance(0.016);
    const [first, second, third] = meshesOf(view.scene());
    expect(second.scale.x).toBeCloseTo(1 + HOVER_POP_SCALE);
    expect(second.scale.z).toBeCloseTo(1 + HOVER_POP_SCALE);
    expect(second.scale.y).toBe(1);
    expect((second.material as THREE.MeshStandardMaterial).opacity).toBe(1);
    expect((first.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(HOVER_DIM_OPACITY);
    expect((third.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(HOVER_DIM_OPACITY);
    expect(first.scale.x).toBe(1);
    await view.unmount();
  });

  it('never moves a slice, only widens it', async () => {
    const view = await mountScene(<Pyramid hovered={1} />);
    advance(0.016);
    meshesOf(view.scene()).forEach((mesh, index) => {
      expect(mesh.position.x).toBe(0);
      expect(mesh.position.z).toBe(0);
      expect(mesh.position.y).toBeCloseTo(slices[index].middle);
    });
    await view.unmount();
  });

  it('eases towards the hover state when animated, asking for frames until it settles', async () => {
    const view = await mountScene(<Pyramid animate />);
    advance(0.001);
    await view.update(<Pyramid hovered={0} animate />);
    const invalidate = jest.fn();
    view.store.setState({ invalidate });
    advance(0.02);
    const [first] = meshesOf(view.scene());
    expect(first.scale.x).toBeGreaterThan(1);
    expect(first.scale.x).toBeLessThan(1 + HOVER_POP_SCALE);
    expect(invalidate).toHaveBeenCalled();
    advance(5);
    advance(6);
    expect(first.scale.x).toBeCloseTo(1 + HOVER_POP_SCALE);
    invalidate.mockClear();
    advance(7);
    expect(invalidate).not.toHaveBeenCalled();
    await view.unmount();
  });

  it('eases back when hover ends', async () => {
    const view = await mountScene(<Pyramid hovered={0} animate />);
    advance(0.001);
    advance(5);
    await view.update(<Pyramid animate />);
    advance(6);
    advance(7);
    const [first, second] = meshesOf(view.scene());
    expect(first.scale.x).toBeCloseTo(1);
    expect((second.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(1);
    await view.unmount();
  });

  it('reports hover from pointer events on the mesh', async () => {
    const view = await mountScene(<Pyramid />);
    const [, second] = meshesOf(view.scene());
    handlersOf(second).onPointerOver(pointer);
    expect(onHover).toHaveBeenLastCalledWith(slices[1].index);
    handlersOf(second).onPointerOut(pointer);
    const update = onHover.mock.calls[onHover.mock.calls.length - 1][0] as (previous: number | null) => number | null;
    expect(update(slices[1].index)).toBeNull();
    expect(update(slices[2].index)).toBe(slices[2].index);
    await view.unmount();
  });

  it('stops the event so a slice behind does not also take the hover', async () => {
    const view = await mountScene(<Pyramid />);
    const [first] = meshesOf(view.scene());
    const stop = jest.fn();
    handlersOf(first).onPointerOver({ stopPropagation: stop });
    expect(stop).toHaveBeenCalled();
    await view.unmount();
  });
});

describe('SliceLabelsProjector', () => {
  const baseSlices = buildPyramidSlices([10, 20, 30]);
  const names = baseSlices.map((slice) => `Label ${slice.index}`);

  const LabelsScene = ({
    overlay,
    slices = baseSlices,
    texts = names,
  }: {
    overlay: HTMLElement;
    slices?: ReturnType<typeof buildPyramidSlices>;
    texts?: string[];
  }) => {
    const scale = useRef<THREE.Group>(null);
    const overlayRef = useRef<HTMLDivElement>(overlay as HTMLDivElement);
    return (
      <>
        <group position={[0, -1, 0]} rotation={[0.2, 0, 0]}>
          <group ref={scale} name="scale" scale={[1.1, 2, 1.1]} />
        </group>
        <SliceLabelsProjector overlayRef={overlayRef} scaleRef={scale} slices={slices} texts={texts} />
      </>
    );
  };

  const firstTranslate = (element: HTMLElement) => {
    const match = element.style.transform.match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/);
    return { x: Number(match?.[1]), y: Number(match?.[2]) };
  };

  it('places every leader, stub and label over the canvas', async () => {
    const overlay = buildOverlay(baseSlices.length);
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    baseSlices.forEach((_, index) => {
      expect(parseFloat(part(overlay, index, 'leader').style.width)).toBeGreaterThan(0);
      expect(part(overlay, index, 'leader').style.transform).toMatch(/rotate\(-?[\d.]+rad\)/);
      expect(part(overlay, index, 'stub').style.width).toBe(`${LABEL_GAP}px`);
      expect(Number.isFinite(firstTranslate(part(overlay, index, 'stub')).x)).toBe(true);
      expect(part(overlay, index, 'label').style.transform).toContain('translate(0, -50%)');
    });
    await view.unmount();
  });

  it('puts every label to the right of the pyramid', async () => {
    const overlay = buildOverlay(baseSlices.length);
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    baseSlices.forEach((_, index) => {
      expect(firstTranslate(part(overlay, index, 'label')).x).toBeGreaterThan(CANVAS_WIDTH / 2);
    });
    await view.unmount();
  });

  it('puts a label beside the middle of its slice, higher slices higher up', async () => {
    const overlay = buildOverlay(baseSlices.length);
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    const ys = baseSlices.map((_, index) => firstTranslate(part(overlay, index, 'label')).y);
    expect(ys[0]).toBeGreaterThan(ys[1]);
    expect(ys[1]).toBeGreaterThan(ys[2]);
    ys.forEach((y, index) => expect(y).toBeCloseTo(toPxY(view, baseSlices[index].middle), 3));
    await view.unmount();
  });

  const toPxY = (view: Awaited<ReturnType<typeof mountScene>>, middle: number) => toPx(view, 1 - middle, middle, 0).y;

  it('follows the slanted edge: labels higher up sit closer to the middle', async () => {
    const overlay = buildOverlay(baseSlices.length);
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    const xs = baseSlices.map((_, index) => firstTranslate(part(overlay, index, 'label')).x);
    expect(xs[0]).toBeGreaterThan(xs[1]);
    expect(xs[1]).toBeGreaterThan(xs[2]);
    await view.unmount();
  });

  it('draws the leader straight along the edge when the label is not pushed', async () => {
    const overlay = buildOverlay(baseSlices.length);
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    baseSlices.forEach((_, index) => {
      const angle = Number(part(overlay, index, 'leader').style.transform.match(/rotate\((-?[\d.e-]+)rad\)/)?.[1]);
      expect(angle).toBeCloseTo(0, 5);
    });
    await view.unmount();
  });

  it('pushes labels of thin slices down so they never overlap', async () => {
    const thin = buildPyramidSlices([50, 30, 10, 5, 5]);
    const overlay = buildOverlay(thin.length);
    thin.forEach((_, index) => sizeLabel(part(overlay, index, 'label'), 80, 20));
    const view = await mountScene(<LabelsScene overlay={overlay} slices={thin} texts={thin.map(String)} />);
    advance(0.016);
    const ys = thin.map((_, index) => firstTranslate(part(overlay, index, 'label')).y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i += 1) {
      expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(20 + LABEL_SPACING - 0.001);
    }
    await view.unmount();
  });

  it('slants the leader of a pushed label down, and moves it out along the wider pyramid', async () => {
    const thin = buildPyramidSlices([50, 30, 10, 5, 5]);
    const overlay = buildOverlay(thin.length);
    thin.forEach((_, index) => sizeLabel(part(overlay, index, 'label'), 80, 20));
    const view = await mountScene(<LabelsScene overlay={overlay} slices={thin} texts={thin.map(String)} />);
    advance(0.016);
    const angleOf = (index: number) =>
      Number(part(overlay, index, 'leader').style.transform.match(/rotate\((-?[\d.e-]+)rad\)/)?.[1]);
    expect(angleOf(4)).toBeCloseTo(0, 5);
    expect(angleOf(3)).toBeGreaterThan(0.01);
    const xs = thin.map((_, index) => firstTranslate(part(overlay, index, 'label')).x);
    expect(xs[3]).toBeGreaterThan(xs[4]);
    await view.unmount();
  });

  it('keeps pushed labels in the order of their slices', async () => {
    const thin = buildPyramidSlices([50, 30, 10, 5, 5]);
    const overlay = buildOverlay(thin.length);
    thin.forEach((_, index) => sizeLabel(part(overlay, index, 'label'), 80, 20));
    const view = await mountScene(<LabelsScene overlay={overlay} slices={thin} texts={thin.map(String)} />);
    advance(0.016);
    const ys = thin.map((_, index) => firstTranslate(part(overlay, index, 'label')).y);
    for (let i = 1; i < ys.length; i += 1) expect(ys[i]).toBeLessThan(ys[i - 1]);
    await view.unmount();
  });

  it('skips a slice with no label elements', async () => {
    const overlay = buildOverlay(baseSlices.length);
    overlay.removeChild(overlay.lastElementChild as Element);
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    expect(() => advance(0.016)).not.toThrow();
    expect(part(overlay, 0, 'label').style.transform).toContain('translate(');
    await view.unmount();
  });

  it('draws again when the texts change', async () => {
    const overlay = buildOverlay(baseSlices.length);
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    const invalidate = jest.fn();
    view.store.setState({ invalidate });
    await view.update(<LabelsScene overlay={overlay} texts={['a', 'b', 'c']} />);
    expect(invalidate).toHaveBeenCalled();
    await view.unmount();
  });
});

describe('SliceTooltipAnchor', () => {
  const baseSlices = buildPyramidSlices([10, 20, 30]);
  const ARROW_VAR = '--rds-comp-chart-3d-pyramid-tooltip-arrow';

  const rect = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

  const build = (tooltipWidth: number, tooltipHeight = 20) => {
    const area = document.createElement('div');
    const tooltip = document.createElement('div');
    const labels = document.createElement('div');
    Object.defineProperty(tooltip, 'offsetWidth', { value: tooltipWidth, configurable: true });
    Object.defineProperty(tooltip, 'offsetHeight', { value: tooltipHeight, configurable: true });
    return { area, tooltip, labels };
  };

  const addLabel = (labels: HTMLElement, box: DOMRect) => {
    const row = document.createElement('div');
    const label = document.createElement('span');
    label.className = labelClass('label');
    label.getBoundingClientRect = () => box;
    row.appendChild(label);
    labels.appendChild(row);
  };

  const Scene = ({
    elements,
    index,
    withLabels = false,
  }: {
    elements: ReturnType<typeof build>;
    index: number | undefined;
    withLabels?: boolean;
  }) => {
    const scale = useRef<THREE.Group>(null);
    const tooltipRef = useRef<HTMLDivElement>(elements.tooltip as HTMLDivElement);
    const areaRef = useRef<HTMLDivElement>(elements.area as HTMLDivElement);
    const labelsRef = useRef<HTMLDivElement>(elements.labels as HTMLDivElement);
    return (
      <>
        <group position={[0, -1, 0]} rotation={[0.2, 0, 0]}>
          <group ref={scale} name="scale" scale={[1.1, 2, 1.1]} />
        </group>
        <SliceTooltipAnchor
          tooltipRef={tooltipRef}
          areaRef={areaRef}
          labelsRef={labelsRef}
          scaleRef={scale}
          slices={baseSlices}
          slice={index === undefined ? undefined : baseSlices[index]}
          withLabels={withLabels}
        />
      </>
    );
  };

  const place = async (index: number | undefined, elements: ReturnType<typeof build>, withLabels = false) => {
    const view = await mountScene(<Scene elements={elements} index={index} withLabels={withLabels} />);
    advance(0.016);
    const base = toPx(view, 0, 0, 1);
    await view.unmount();
    return { tooltip: elements.tooltip, baseFrontY: base.y };
  };

  it('puts the tooltip to the right of the pyramid, outside it', async () => {
    const { tooltip } = await place(1, build(60));
    expect(tooltip.dataset.side).toBe('right');
    expect(parseFloat(tooltip.style.left)).toBeGreaterThan(CANVAS_WIDTH / 2 + TOOLTIP_OFFSET);
  });

  it('puts a higher slice nearer the middle and nearer the top', async () => {
    const low = await place(0, build(60));
    const high = await place(2, build(60));
    expect(parseFloat(high.tooltip.style.left)).toBeLessThan(parseFloat(low.tooltip.style.left));
    expect(parseFloat(high.tooltip.style.top)).toBeLessThan(parseFloat(low.tooltip.style.top));
  });

  it('points the arrow at the slice', async () => {
    const { tooltip } = await place(1, build(60, 40));
    const top = parseFloat(tooltip.style.top);
    const arrow = parseFloat(tooltip.style.getPropertyValue(ARROW_VAR));
    expect(arrow).toBeGreaterThanOrEqual(TOOLTIP_OFFSET);
    expect(arrow).toBeLessThanOrEqual(40 - TOOLTIP_OFFSET);
    expect(top + arrow).toBeGreaterThan(0);
  });

  it('goes under the pyramid, centred, when it fits on neither side', async () => {
    const { tooltip, baseFrontY } = await place(1, build(CANVAS_WIDTH - 20, 30));
    expect(tooltip.dataset.side).toBe('bottom');
    expect(parseFloat(tooltip.style.top)).toBeCloseTo(baseFrontY + TOOLTIP_OFFSET, 3);
    expect(parseFloat(tooltip.style.left)).toBeCloseTo(10, 3);
    expect(tooltip.style.getPropertyValue(ARROW_VAR)).toBe(`${CANVAS_WIDTH / 2 - 10}px`);
  });

  it('puts a narrower tooltip under the pyramid centred on it', async () => {
    const { tooltip } = await place(1, build(250, 30));
    expect(tooltip.dataset.side).toBe('bottom');
    expect(parseFloat(tooltip.style.left)).toBeCloseTo(CANVAS_WIDTH / 2 - 125, 3);
    expect(tooltip.style.getPropertyValue(ARROW_VAR)).toBe('125px');
  });

  it('keeps the tooltip inside the chart when it is wider than the chart', async () => {
    const { tooltip } = await place(1, build(CANVAS_WIDTH + 100));
    expect(parseFloat(tooltip.style.left)).toBe(0);
  });

  it('does not hang the tooltip over the pyramid on a narrow chart, for any slice', async () => {
    for (const index of [0, 1, 2]) {
      const { tooltip, baseFrontY } = await place(index, build(300, 40));
      expect(tooltip.dataset.side).toBe('bottom');
      expect(parseFloat(tooltip.style.top)).toBeGreaterThan(baseFrontY);
    }
  });

  it('writes nothing while no slice is hovered', async () => {
    const { tooltip } = await place(undefined, build(60));
    expect(tooltip.style.left).toBe('');
    expect(tooltip.style.top).toBe('');
    expect(tooltip.style.getPropertyValue(ARROW_VAR)).toBe('');
  });

  it('puts the tooltip on the left of the pyramid, opposite the labels, at the label height', async () => {
    const elements = build(30);
    addLabel(elements.labels, rect(300, 40, 50, 20));
    const { tooltip } = await place(0, elements, true);
    expect(tooltip.dataset.side).toBe('left');
    expect(parseFloat(tooltip.style.left) + 30 + TOOLTIP_OFFSET).toBeLessThanOrEqual(CANVAS_WIDTH / 2 + 1);
    expect(tooltip.style.top).toBe('40px');
    expect(tooltip.style.getPropertyValue(ARROW_VAR)).toBe(`${TOOLTIP_OFFSET}px`);
  });

  it('never moves a label tooltip onto the labels: it goes under the pyramid when the left has no room', async () => {
    const elements = build(250, 30);
    addLabel(elements.labels, rect(330, 40, 50, 20));
    const { tooltip, baseFrontY } = await place(0, elements, true);
    expect(tooltip.dataset.side).toBe('bottom');
    expect(parseFloat(tooltip.style.top)).toBeCloseTo(baseFrontY + TOOLTIP_OFFSET, 3);
  });

  it('goes under the pyramid, not over it, when a label tooltip fits on neither side', async () => {
    const elements = build(CANVAS_WIDTH - 20, 30);
    addLabel(elements.labels, rect(330, 40, 50, 20));
    const { tooltip, baseFrontY } = await place(0, elements, true);
    expect(tooltip.dataset.side).toBe('bottom');
    expect(parseFloat(tooltip.style.top)).toBeCloseTo(baseFrontY + TOOLTIP_OFFSET, 3);
  });

  it('ignores the labels when they are not shown', async () => {
    const elements = build(30);
    addLabel(elements.labels, rect(300, 40, 50, 20));
    const { tooltip } = await place(0, elements, false);
    expect(tooltip.style.left).not.toBe(`${350 + TOOLTIP_OFFSET}px`);
  });

  it('uses the left edge of the pyramid when the slice has no label', async () => {
    const { tooltip } = await place(0, build(30), true);
    expect(tooltip.dataset.side).toBe('left');
    expect(parseFloat(tooltip.style.left) + 30 + TOOLTIP_OFFSET).toBeLessThanOrEqual(CANVAS_WIDTH / 2 + 1);
  });
});

describe('RdsComp3DPyramidChart with a real scene', () => {
  const data = {
    labels: ['Red', 'Blue', 'Yellow'],
    datasets: [{ label: 'Votes', data: [10, 20, 30], backgroundColor: ['#ff0000', '#0000ff', '#ffff00'] }],
  };

  const sceneOf = (container: HTMLElement) => {
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    return _roots.get(canvas)!.store.getState();
  };

  it('keeps every slice geometry when a slice is hovered', async () => {
    const { container } = render(<RdsComp3DPyramidChart id="real-pyramid" data={data} />);
    await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(3));
    const before = meshesOf(sceneOf(container).scene).map((mesh) => mesh.geometry);

    const [, second] = meshesOf(sceneOf(container).scene);
    domAct(() => handlersOf(second).onPointerOver(pointer));
    const tooltip = container.querySelector('.rds-comp-chart-3d-pyramid__tooltip') as HTMLElement;
    await waitFor(() => expect(tooltip).not.toHaveAttribute('hidden'));
    expect(tooltip).toHaveTextContent('Blue');

    await waitFor(() => {
      advance(performance.now() / 1000, true, sceneOf(container));
      const dimmed = meshesOf(sceneOf(container).scene)[0].material as THREE.MeshStandardMaterial;
      expect(dimmed.opacity).toBeLessThan(1);
    });
    const after = meshesOf(sceneOf(container).scene).map((mesh) => mesh.geometry);
    after.forEach((geometry, index) => expect(geometry).toBe(before[index]));
  });

  it('places the tooltip after a hover, outside the pyramid', async () => {
    const { container } = render(<RdsComp3DPyramidChart id="real-pyramid-tip" data={data} />);
    await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(3));
    const [, second] = meshesOf(sceneOf(container).scene);
    domAct(() => handlersOf(second).onPointerOver(pointer));
    const tooltip = container.querySelector('.rds-comp-chart-3d-pyramid__tooltip') as HTMLElement;
    await waitFor(() => {
      advance(performance.now() / 1000, true, sceneOf(container));
      expect(tooltip.style.left).not.toBe('');
    });
    expect(['left', 'right', 'bottom']).toContain(tooltip.dataset.side);
  });

  it('resizes the canvas as soon as size changes, before R3F measures it', async () => {
    const rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const height = this.closest('.rds-comp-chart-3d-pyramid--large') ? 480 : 420;
      return { width: 400, height, top: 0, left: 0, right: 400, bottom: height, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    });
    try {
      const { container, rerender } = render(<RdsComp3DPyramidChart id="size-pyramid" data={data} size="medium" />);
      await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(3));
      rerender(<RdsComp3DPyramidChart id="size-pyramid" data={data} size="large" />);
      expect(sceneOf(container).size.height).toBe(480);
      rerender(<RdsComp3DPyramidChart id="size-pyramid" data={data} size="medium" />);
      expect(sceneOf(container).size.height).toBe(420);
    } finally {
      rectSpy.mockRestore();
    }
  });

  it('draws one slice per positive value', async () => {
    const { container } = render(
      <RdsComp3DPyramidChart
        id="real-pyramid-2"
        data={{ ...data, datasets: [{ data: [5, 0, 15], backgroundColor: ['#ff0000', '#00ff00', '#0000ff'] }] }}
      />,
    );
    await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(2));
  });

  it('sets the tilt from options.alpha', async () => {
    const { container } = render(<RdsComp3DPyramidChart id="real-pyramid-alpha" data={data} options={{ alpha: 30 }} />);
    await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(3));
    advance(performance.now() / 1000, true, sceneOf(container));
    const tilt = meshesOf(sceneOf(container).scene)[0].parent!.parent as THREE.Group;
    await waitFor(() => {
      advance(performance.now() / 1000, true, sceneOf(container));
      expect(tilt.rotation.x).toBeCloseTo(THREE.MathUtils.degToRad(30));
    });
  });

  it('draws the slice labels over the canvas when sliceLabels is on', async () => {
    const { container } = render(<RdsComp3DPyramidChart id="real-pyramid-labels" data={data} sliceLabels />);
    await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(3));
    await waitFor(() => {
      advance(performance.now() / 1000, true, sceneOf(container));
      const label = container.querySelector('.rds-comp-chart-3d-pyramid__slice-label') as HTMLElement;
      expect(label.style.transform).toContain('translate(');
    });
  });
});
