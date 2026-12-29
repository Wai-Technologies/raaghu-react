import { useRef, type ReactElement } from 'react';
import { act as domAct, render, waitFor } from '@testing-library/react';
import { _roots, act, advance, createRoot, extend } from '@react-three/fiber';
import * as THREE from 'three';
import RdsComp3DPieChart, {
  PieIntro,
  SliceLabelsProjector,
  SliceMesh,
  SliceTooltipAnchor,
  buildPieSlices,
} from './rds-comp-chart-3d-pie';
import { pie3dTokens } from '../../raaghu-react-themes/tokens/pie3d-tokens';

jest.mock('./rds-comp-chart-3d-pie.scss', () => ({}));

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
const HOVER_POP_DISTANCE = num(pie3dTokens.hoverPopDistance);
const SLICED_DISTANCE = num(pie3dTokens.slicedDistance);
const HOVER_DIM_OPACITY = num(pie3dTokens.hoverDimOpacity);
const LABEL_SCALE = num(pie3dTokens.labelScale);
const LABEL_SCALE_PER_PX = num(pie3dTokens.labelScalePerPx);
const LABEL_GAP = num(pie3dTokens.labelGap);
const INTRO_START_SCALE = num(pie3dTokens.introStartScale);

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

const fakeRenderer = () => new (THREE.WebGLRenderer as unknown as new (p: { canvas: HTMLCanvasElement }) => THREE.WebGLRenderer)({
  canvas: document.createElement('canvas'),
});

async function mountScene(element: ReactElement) {
  extend(THREE as never);
  const canvas = document.createElement('canvas');
  const root = createRoot(canvas);
  await act(async () => {
    await root.configure({
      gl: fakeRenderer(),
      size: { width: 400, height: 300, top: 0, left: 0 },
      frameloop: 'never',
      camera: { position: [0, 0, 4], fov: 40 },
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

describe('buildPieSlices', () => {
  it('builds one slice per positive value, with the share of the total', () => {
    const slices = buildPieSlices([10, 0, 30]);
    expect(slices.map((slice) => slice.index)).toEqual([0, 2]);
    expect(slices[0].percent).toBeCloseTo(25);
    expect(slices[1].percent).toBeCloseTo(75);
  });

  it('draws nothing when no value is positive', () => {
    expect(buildPieSlices([0, -1, Number.NaN])).toEqual([]);
    expect(buildPieSlices([])).toEqual([]);
  });

  it('points each slice outwards from its middle, clockwise from 12 o’clock', () => {
    const [first, second] = buildPieSlices([50, 50]);
    expect(first.dirX).toBeCloseTo(1);
    expect(first.dirY).toBeCloseTo(0);
    expect(second.dirX).toBeCloseTo(-1);
    expect(second.dirY).toBeCloseTo(0);
  });
});

describe('PieIntro', () => {
  const IntroScene = ({ animate }: { animate: boolean }) => {
    const group = useRef<THREE.Group>(null);
    return (
      <>
        <group ref={group} name="pie" />
        <PieIntro target={group} animate={animate} />
      </>
    );
  };
  const pie = (scene: THREE.Object3D) => scene.getObjectByName('pie') as THREE.Group;

  it('spins and grows the pie in, ending at its final state', async () => {
    const view = await mountScene(<IntroScene animate />);
    advance(0.05);
    expect(pie(view.scene()).scale.x).toBeGreaterThanOrEqual(INTRO_START_SCALE);
    expect(pie(view.scene()).scale.x).toBeLessThan(1);
    expect(pie(view.scene()).rotation.z).toBeLessThan(0);
    advance(5);
    expect(pie(view.scene()).scale.x).toBeCloseTo(1);
    expect(pie(view.scene()).rotation.z).toBeCloseTo(0);
    await view.unmount();
  });

  it('asks for another frame only while the intro runs', async () => {
    const view = await mountScene(<IntroScene animate />);
    const invalidate = jest.fn();
    view.store.setState({ invalidate });
    advance(0.05);
    expect(invalidate).toHaveBeenCalled();
    invalidate.mockClear();
    advance(5);
    advance(6);
    expect(invalidate).not.toHaveBeenCalled();
    await view.unmount();
  });

  it('draws the final pie straight away when animation is off', async () => {
    const view = await mountScene(<IntroScene animate={false} />);
    advance(0.016);
    expect(pie(view.scene()).scale.x).toBeCloseTo(1);
    expect(pie(view.scene()).rotation.z).toBeCloseTo(0);
    await view.unmount();
  });
});

describe('SliceMesh', () => {
  const slices = buildPieSlices([10, 20, 30]);
  const onHover = jest.fn();

  const Pie = ({
    hovered = null,
    depth = 0.3,
    sliced = null,
    animate = false,
  }: {
    hovered?: number | null;
    depth?: number;
    sliced?: number | null;
    animate?: boolean;
  }) => (
    <>
      {slices.map((slice) => (
        <SliceMesh
          key={slice.index}
          slice={slice}
          color="#ff0000"
          depth={depth}
          sliced={sliced === slice.index}
          hovered={hovered === slice.index}
          dimmed={hovered !== null && hovered !== slice.index}
          animate={animate}
          onHover={onHover}
        />
      ))}
    </>
  );

  beforeEach(() => onHover.mockClear());

  it('draws one extruded mesh per slice with the requested depth', async () => {
    const view = await mountScene(<Pie depth={0.4} />);
    const meshes = meshesOf(view.scene());
    expect(meshes).toHaveLength(3);
    meshes.forEach((mesh) => {
      expect(mesh.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
      expect((mesh.geometry as THREE.ExtrudeGeometry).parameters.options?.depth).toBe(0.4);
    });
    await view.unmount();
  });

  it('keeps the same geometry when only the hover state changes', async () => {
    const view = await mountScene(<Pie />);
    const before = meshesOf(view.scene()).map((mesh) => mesh.geometry);
    await view.update(<Pie hovered={1} />);
    await view.update(<Pie hovered={2} />);
    await view.update(<Pie />);
    const after = meshesOf(view.scene()).map((mesh) => mesh.geometry);
    after.forEach((geometry, index) => expect(geometry).toBe(before[index]));
    await view.unmount();
  });

  it('builds new geometry when the depth changes', async () => {
    const view = await mountScene(<Pie depth={0.3} />);
    const before = meshesOf(view.scene())[0].geometry;
    await view.update(<Pie depth={0.6} />);
    expect(meshesOf(view.scene())[0].geometry).not.toBe(before);
    await view.unmount();
  });

  it('moves a hovered slice out and dims the others', async () => {
    const view = await mountScene(<Pie hovered={1} />);
    advance(0.016);
    const [first, second, third] = meshesOf(view.scene());
    expect(second.position.x).toBeCloseTo(slices[1].dirX * HOVER_POP_DISTANCE);
    expect(second.position.y).toBeCloseTo(slices[1].dirY * HOVER_POP_DISTANCE);
    expect((second.material as THREE.MeshStandardMaterial).opacity).toBe(1);
    expect((first.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(HOVER_DIM_OPACITY);
    expect((third.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(HOVER_DIM_OPACITY);
    expect(first.position.x).toBeCloseTo(0);
    await view.unmount();
  });

  it('rests a sliced slice out of the pie', async () => {
    const view = await mountScene(<Pie sliced={2} />);
    advance(0.016);
    const [first, , third] = meshesOf(view.scene());
    expect(third.position.x).toBeCloseTo(slices[2].dirX * SLICED_DISTANCE);
    expect(third.position.y).toBeCloseTo(slices[2].dirY * SLICED_DISTANCE);
    expect(first.position.x).toBeCloseTo(0);
    await view.unmount();
  });

  it('eases towards the hover state when animated, asking for frames until it settles', async () => {
    const view = await mountScene(<Pie animate />);
    advance(0.001);
    await view.update(<Pie hovered={0} animate />);
    const invalidate = jest.fn();
    view.store.setState({ invalidate });
    advance(0.02);
    const [first] = meshesOf(view.scene());
    const distance = Math.hypot(first.position.x, first.position.y);
    expect(distance).toBeGreaterThan(0);
    expect(distance).toBeLessThan(HOVER_POP_DISTANCE);
    expect(invalidate).toHaveBeenCalled();
    invalidate.mockClear();
    advance(5);
    advance(6);
    expect(Math.hypot(first.position.x, first.position.y)).toBeCloseTo(HOVER_POP_DISTANCE);
    invalidate.mockClear();
    advance(7);
    expect(invalidate).not.toHaveBeenCalled();
    await view.unmount();
  });

  it('reports hover from pointer events on the mesh', async () => {
    const view = await mountScene(<Pie />);
    const [, second] = meshesOf(view.scene());
    handlersOf(second).onPointerOver(pointer);
    expect(onHover).toHaveBeenLastCalledWith(slices[1].index);
    handlersOf(second).onPointerOut(pointer);
    const update = onHover.mock.calls[onHover.mock.calls.length - 1][0] as (previous: number | null) => number | null;
    expect(update(slices[1].index)).toBeNull();
    expect(update(slices[2].index)).toBe(slices[2].index);
    await view.unmount();
  });
});

describe('SliceLabelsProjector', () => {
  const slices = buildPieSlices([10, 20, 30]);
  const names = ['Red', 'Blue', 'Yellow'];

  const buildOverlay = () => {
    const overlay = document.createElement('div');
    slices.forEach(() => {
      const row = document.createElement('div');
      ['leader', 'stub', 'label'].forEach((part) => {
        const span = document.createElement('span');
        span.className = `rds-comp-chart-3d-pie__slice-${part}`;
        row.appendChild(span);
      });
      overlay.appendChild(row);
    });
    return overlay;
  };

  const part = (overlay: HTMLElement, index: number, name: string) =>
    overlay.children[index].querySelector<HTMLElement>(`.rds-comp-chart-3d-pie__slice-${name}`) as HTMLElement;

  const LabelsScene = ({
    overlay,
    withLabels = true,
    introSettled = true,
  }: {
    overlay: HTMLElement;
    withLabels?: boolean;
    introSettled?: boolean;
  }) => {
    const group = useRef<THREE.Group>(null);
    const scale = useRef<THREE.Group>(null);
    const overlayRef = useRef<HTMLDivElement>(overlay as HTMLDivElement);
    return (
      <>
        <group ref={scale} name="scale">
          <group ref={group} name="tilt" rotation={[-Math.PI / 4, 0, 0]} />
        </group>
        {withLabels ? (
          <SliceLabelsProjector
            overlayRef={overlayRef}
            groupRef={group}
            scaleRef={scale}
            slices={slices}
            labels={names}
            depth={0.3}
            introSettled={introSettled}
          />
        ) : null}
      </>
    );
  };

  const translate = (element: HTMLElement) => {
    const match = element.style.transform.match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/);
    return { x: Number(match?.[1]), y: Number(match?.[2]) };
  };

  it('keeps the overlay hidden while the intro animation is still running', async () => {
    const overlay = buildOverlay();
    overlay.style.visibility = 'hidden';
    const view = await mountScene(<LabelsScene overlay={overlay} introSettled={false} />);
    advance(0.016);
    expect(overlay.style.visibility).toBe('hidden');
    await view.unmount();
  });

  it('places every leader, stub and label over the canvas', async () => {
    const overlay = buildOverlay();
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    slices.forEach((_, index) => {
      expect(parseFloat(part(overlay, index, 'leader').style.width)).toBeGreaterThan(0);
      expect(part(overlay, index, 'leader').style.transform).toMatch(/rotate\(-?[\d.]+rad\)/);
      expect(part(overlay, index, 'stub').style.width).toBe(`${LABEL_GAP}px`);
      expect(Number.isFinite(translate(part(overlay, index, 'stub')).x)).toBe(true);
      expect(part(overlay, index, 'label').style.transform).toContain('translate(');
    });
    await view.unmount();
  });

  it('puts a label on the side of the pie its slice is on', async () => {
    const overlay = buildOverlay();
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    expect(part(overlay, 0, 'label').style.transform).toContain('translate(0, -50%)');
    expect(part(overlay, 2, 'label').style.transform).toContain('translate(-100%, -50%)');
    await view.unmount();
  });

  it('shrinks the pie instead of flipping a label to the other side when space is tight', async () => {
    const overlay = buildOverlay();
    Object.defineProperty(part(overlay, 0, 'label'), 'offsetWidth', { value: 400, configurable: true });
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    expect(part(overlay, 0, 'label').style.transform).toContain('translate(0, -50%)');
    const scaleNode = view.scene().getObjectByName('scale') as THREE.Group;
    expect(scaleNode.scale.x).toBeLessThan(LABEL_SCALE);
    await view.unmount();
  });

  it('drops the label of a slice at the bottom below the pie by half its height, but not a side label', async () => {
    const bottom = buildPieSlices([25, 50, 25]);
    const overlay = buildOverlay();
    overlay.removeChild(overlay.lastElementChild as Element);
    const bottomLabel = part(overlay, 1, 'label');
    const Scene = () => {
      const group = useRef<THREE.Group>(null);
      const scale = useRef<THREE.Group>(null);
      const overlayRef = useRef<HTMLDivElement>(overlay as HTMLDivElement);
      return (
        <>
          <group ref={scale}>
            <group ref={group} rotation={[-Math.PI / 4, 0, 0]} />
          </group>
          <SliceLabelsProjector
            overlayRef={overlayRef}
            groupRef={group}
            scaleRef={scale}
            slices={bottom.slice(0, 2)}
            labels={names}
            depth={0.3}
            introSettled
          />
        </>
      );
    };
    const sideLabel = part(overlay, 0, 'label');
    const view = await mountScene(<Scene />);
    advance(0.016);
    const bottomBefore = translate(bottomLabel).y;
    const sideBefore = translate(sideLabel).y;
    Object.defineProperty(bottomLabel, 'offsetHeight', { value: 20, configurable: true });
    Object.defineProperty(sideLabel, 'offsetHeight', { value: 20, configurable: true });
    advance(0.032);
    expect(translate(bottomLabel).y - bottomBefore).toBeCloseTo(20 / 2);
    expect(translate(sideLabel).y).toBeCloseTo(sideBefore);
    await view.unmount();
  });

  it('shrinks the pie to make room, more on a narrow canvas, and restores it when labels are off', async () => {
    const overlay = buildOverlay();
    const view = await mountScene(<LabelsScene overlay={overlay} />);
    advance(0.016);
    const scaleGroup = () => view.scene().getObjectByName('scale') as THREE.Group;
    expect(scaleGroup().scale.x).toBeCloseTo(Math.min(LABEL_SCALE, 400 * LABEL_SCALE_PER_PX));

    await act(async () => view.store.getState().setSize(100, 300));
    advance(0.032);
    expect(scaleGroup().scale.x).toBeCloseTo(100 * LABEL_SCALE_PER_PX);

    await view.update(<LabelsScene overlay={overlay} withLabels={false} />);
    expect(scaleGroup().scale.x).toBeCloseTo(1);
    await view.unmount();
  });
});

describe('SliceTooltipAnchor', () => {
  const TOOLTIP_OFFSET = num(pie3dTokens.tooltipOffset);
  const CANVAS_WIDTH = 400;
  const CENTRE_X = CANVAS_WIDTH / 2;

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
    label.className = 'rds-comp-chart-3d-pie__slice-label';
    label.getBoundingClientRect = () => box;
    row.appendChild(label);
    labels.appendChild(row);
  };

  const Scene = ({
    elements,
    slices,
    index,
    withLabels = false,
  }: {
    elements: ReturnType<typeof build>;
    slices: ReturnType<typeof buildPieSlices>;
    index: number | undefined;
    withLabels?: boolean;
  }) => {
    const group = useRef<THREE.Group>(null);
    const tooltipRef = useRef<HTMLDivElement>(elements.tooltip as HTMLDivElement);
    const areaRef = useRef<HTMLDivElement>(elements.area as HTMLDivElement);
    const labelsRef = useRef<HTMLDivElement>(elements.labels as HTMLDivElement);
    return (
      <>
        <group ref={group} rotation={[-Math.PI / 4, 0, 0]} />
        <SliceTooltipAnchor
          tooltipRef={tooltipRef}
          areaRef={areaRef}
          labelsRef={labelsRef}
          groupRef={group}
          slices={slices}
          slice={index === undefined ? undefined : slices[index]}
          sliced={false}
          withLabels={withLabels}
          depth={0.3}
        />
      </>
    );
  };

  const place = async (
    values: number[],
    index: number | undefined,
    elements: ReturnType<typeof build>,
    withLabels = false,
  ) => {
    const slices = buildPieSlices(values);
    const view = await mountScene(<Scene elements={elements} slices={slices} index={index} withLabels={withLabels} />);
    advance(0.016);
    await view.unmount();
    return elements.tooltip;
  };

  const arrowY = (tooltip: HTMLElement) =>
    tooltip.style.getPropertyValue('--rds-comp-chart-3d-pie-tooltip-arrow-y');

  it('puts the tooltip to the right of a slice on the right side of the pie', async () => {
    const tooltip = await place([10, 20, 30], 0, build(60));
    expect(tooltip.dataset.side).toBe('right');
    expect(parseFloat(tooltip.style.left)).toBeGreaterThan(CENTRE_X + TOOLTIP_OFFSET);
  });

  it('puts the tooltip to the left of a slice on the left side of the pie', async () => {
    const tooltip = await place([10, 20, 30], 2, build(60));
    expect(tooltip.dataset.side).toBe('left');
    expect(parseFloat(tooltip.style.left) + 60 + TOOLTIP_OFFSET).toBeLessThan(CENTRE_X);
  });

  it('hangs the tooltip below a slice at the bottom, with the arrow near its top edge', async () => {
    const tooltip = await place([25, 50, 25], 1, build(60, 40));
    expect(arrowY(tooltip)).toBe(`${TOOLTIP_OFFSET}px`);
    expect(parseFloat(tooltip.style.top)).toBeGreaterThan(CANVAS_WIDTH / 4);
  });

  it('flips the tooltip to the other side when it would run out of the canvas', async () => {
    const tooltip = await place([10, 20, 30], 0, build(CANVAS_WIDTH - 20));
    expect(tooltip.dataset.side).toBe('left');
    expect(parseFloat(tooltip.style.left)).toBe(0);
  });

  it('keeps the tooltip inside the canvas on a side that does not fit either way', async () => {
    const tooltip = await place([10, 20, 30], 0, build(CANVAS_WIDTH + 100));
    expect(parseFloat(tooltip.style.left)).toBe(0);
  });

  it('writes nothing while no slice is hovered', async () => {
    const tooltip = await place([10, 20, 30], undefined, build(60));
    expect(tooltip.style.left).toBe('');
    expect(tooltip.style.top).toBe('');
    expect(arrowY(tooltip)).toBe('');
  });

  it('anchors to the outer edge of the slice label when labels are on the chart', async () => {
    const elements = build(30);
    addLabel(elements.labels, rect(300, 40, 50, 20));
    const tooltip = await place([10, 20, 30], 0, elements, true);
    expect(tooltip.dataset.side).toBe('right');
    expect(tooltip.style.left).toBe(`${350 + TOOLTIP_OFFSET}px`);
    expect(tooltip.style.top).toBe('40px');
    expect(arrowY(tooltip)).toBe(`${TOOLTIP_OFFSET}px`);
  });

  it('puts a left-hand label tooltip left of the label, or on its right when there is no room', async () => {
    const roomy = build(30);
    addLabel(roomy.labels, rect(100, 40, 50, 20));
    const fits = await place([10, 20, 30], 0, roomy, true);
    expect(fits.dataset.side).toBe('left');
    expect(fits.style.left).toBe(`${100 - TOOLTIP_OFFSET - 30}px`);

    const tight = build(60);
    addLabel(tight.labels, rect(20, 40, 50, 20));
    const flipped = await place([10, 20, 30], 0, tight, true);
    expect(flipped.dataset.side).toBe('right');
    expect(flipped.style.left).toBe(`${70 + TOOLTIP_OFFSET}px`);
  });

  it('ignores the labels when they are not shown', async () => {
    const elements = build(30);
    addLabel(elements.labels, rect(300, 40, 50, 20));
    const tooltip = await place([10, 20, 30], 0, elements, false);
    expect(tooltip.style.left).not.toBe(`${350 + TOOLTIP_OFFSET}px`);
  });
});

describe('RdsComp3DPieChart with a real scene', () => {
  const data = {
    labels: ['Red', 'Blue', 'Yellow'],
    datasets: [{ label: 'Votes', data: [10, 20, 30], backgroundColor: ['#ff0000', '#0000ff', '#ffff00'] }],
  };

  const sceneOf = (container: HTMLElement) => {
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    return _roots.get(canvas)!.store.getState();
  };

  it('keeps every slice geometry when a slice is hovered', async () => {
    const { container } = render(<RdsComp3DPieChart id="real-pie" data={data} />);
    await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(3));
    const before = meshesOf(sceneOf(container).scene).map((mesh) => mesh.geometry);

    const [, second] = meshesOf(sceneOf(container).scene);
    domAct(() => handlersOf(second).onPointerOver(pointer));
    const tooltip = container.querySelector('.rds-comp-chart-3d-pie__tooltip') as HTMLElement;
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

  it('resizes the canvas as soon as size changes, before R3F measures it', async () => {
    const rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const height = this.closest('.rds-comp-chart-3d-pie--large') ? 480 : 420;
      return { width: 400, height, top: 0, left: 0, right: 400, bottom: height, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    });
    try {
      const { container, rerender } = render(<RdsComp3DPieChart id="size-pie" data={data} size="medium" />);
      await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(3));
      rerender(<RdsComp3DPieChart id="size-pie" data={data} size="large" />);
      expect(sceneOf(container).size.height).toBe(480);
      rerender(<RdsComp3DPieChart id="size-pie" data={data} size="medium" />);
      expect(sceneOf(container).size.height).toBe(420);
    } finally {
      rectSpy.mockRestore();
    }
  });

  it('draws one slice per positive value', async () => {
    const { container } = render(
      <RdsComp3DPieChart
        id="real-pie-2"
        data={{ ...data, datasets: [{ data: [5, 0, 15], backgroundColor: ['#ff0000', '#00ff00', '#0000ff'] }] }}
      />,
    );
    await waitFor(() => expect(meshesOf(sceneOf(container).scene)).toHaveLength(2));
  });
});
