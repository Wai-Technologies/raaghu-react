import {
  createChart3DDoughnutScene,
  resolveExtrusion,
  resolveInnerRadiusPx,
} from './chart-3d-doughnut';

function createMockCtx() {
  return {
    setTransform: jest.fn(),
    clearRect: jest.fn(),
    beginPath: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    closePath: jest.fn(),
    fill: jest.fn(),
    stroke: jest.fn(),
    fillStyle: '#000000',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
  };
}

describe('chart-3d-doughnut helpers', () => {
  it('resolves percentage, ratio and px inner sizes against outer radius', () => {
    expect(resolveInnerRadiusPx('50%', 200)).toBe(100);
    expect(resolveInnerRadiusPx(0.4, 200)).toBeCloseTo(80);
    expect(resolveInnerRadiusPx(100, 200)).toBe(50);
    expect(resolveInnerRadiusPx(undefined, 200)).toBe(100);
    expect(resolveInnerRadiusPx('bad', 200)).toBe(100);
  });

  it('maps depth into extrusion units', () => {
    expect(resolveExtrusion(45)).toBeCloseTo(0.5625);
    expect(resolveExtrusion(undefined)).toBe(0.55);
    expect(resolveExtrusion(0)).toBe(0.15);
  });
});

describe('createChart3DDoughnutScene', () => {
  let container: HTMLDivElement;
  let ctx: ReturnType<typeof createMockCtx>;

  beforeEach(() => {
    ctx = createMockCtx();
    jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(() => ctx as unknown as CanvasRenderingContext2D);
    container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 400, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 300, configurable: true });
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    jest.restoreAllMocks();
  });

  const slices = [
    { label: 'Red', value: 15, color: '#ff0000' },
    { label: 'Orange', value: 25, color: '#ffa500' },
    { label: 'Green', value: 20, color: '#00aa00' },
  ];

  it('mounts, paints, updates, resizes and destroys', () => {
    const onCalloutsChange = jest.fn();
    const onHoverChange = jest.fn();
    const scene = createChart3DDoughnutScene({
      slices,
      alpha: 45,
      extrusion: 0.55,
      innerSize: '35%',
      showDataLabels: true,
      enableHover: true,
      presetSize: 'medium',
      onCalloutsChange,
      onHoverChange,
    });

    scene.mount(container);
    expect(container.querySelector('canvas')).toBeTruthy();
    expect(ctx.clearRect).toHaveBeenCalled();
    expect(onCalloutsChange).toHaveBeenCalled();
    expect(scene.getCallouts().length).toBeGreaterThan(0);

    scene.update({
      slices,
      alpha: 50,
      showDataLabels: true,
      enableHover: true,
      presetSize: 'large',
      onCalloutsChange,
      onHoverChange,
    });
    scene.resize();

    scene.update({
      slices,
      showDataLabels: false,
      enableHover: false,
      onCalloutsChange,
      onHoverChange,
    });
    expect(onHoverChange).toHaveBeenCalledWith(null);

    scene.destroy();
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('emits hover changes from pointer events', () => {
    const onHoverChange = jest.fn();
    const scene = createChart3DDoughnutScene({
      slices,
      alpha: 45,
      extrusion: 0.55,
      innerSize: '35%',
      showDataLabels: false,
      enableHover: true,
      presetSize: 'medium',
      onHoverChange,
    });
    scene.mount(container);
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    Object.defineProperty(canvas, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300 }),
    });

    const move = new Event('pointermove', { bubbles: true }) as Event & {
      clientX: number;
      clientY: number;
    };
    move.clientX = 200;
    move.clientY = 120;
    canvas.dispatchEvent(move);
    canvas.dispatchEvent(new Event('pointerleave', { bubbles: true }));
    expect(onHoverChange).toHaveBeenCalled();

    scene.destroy();
  });

  it('does not start autoRotate when reduced motion is preferred', () => {
    const matchMedia = jest.fn().mockReturnValue({
      matches: true,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    });
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: matchMedia,
    });

    const raf = jest.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const scene = createChart3DDoughnutScene({
      slices,
      autoRotate: true,
      enableHover: false,
      showDataLabels: false,
    });
    scene.mount(container);
    expect(raf).not.toHaveBeenCalled();
    scene.destroy();
    raf.mockRestore();
  });
});
