import React from 'react';
import path from 'path';
import { compile } from 'sass';
import { act, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';

jest.mock('./rds-comp-chart-doughnut-3d.scss', () => ({}));

jest.mock('./chart-3d-doughnut', () => {
  const mockDestroy = jest.fn();
  const mockUpdate = jest.fn();
  const mockResize = jest.fn();
  const mockMount = jest.fn();
  type MockCallout = {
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
  };
  const mockGetCallouts = jest.fn(() => [] as MockCallout[]);
  const createChart3DDoughnutScene = jest.fn((options: {
    onCalloutsChange?: (callouts: unknown[]) => void;
    slices?: { label: string; color: string; value: number }[];
  }) => {
    const callouts: MockCallout[] = (options.slices ?? []).map((slice, index) => ({
      index,
      label: slice.label,
      color: slice.color,
      value: slice.value,
      rimX: 100 + index * 10,
      rimY: 100,
      elbowX: 120 + index * 10,
      elbowY: 80,
      labelX: 140 + index * 10,
      labelY: 80,
      alignRight: index % 2 === 0,
    }));
    queueMicrotask(() => options.onCalloutsChange?.(callouts));
    mockGetCallouts.mockImplementation(() => callouts);
    return {
      mount: mockMount,
      update: mockUpdate,
      resize: mockResize,
      destroy: mockDestroy,
      getCallouts: mockGetCallouts,
    };
  });
  return {
    createChart3DDoughnutScene,
    resolveInnerRadiusPx: (
      innerSize: number | string | undefined,
      outerRx: number,
    ) => {
      if (innerSize === undefined) return outerRx * 0.5;
      if (typeof innerSize === 'string' && innerSize.trim().endsWith('%')) {
        return (Number.parseFloat(innerSize) / 100) * outerRx;
      }
      if (typeof innerSize === 'number' && innerSize <= 1) return innerSize * outerRx;
      if (typeof innerSize === 'number') return innerSize / 2;
      return outerRx * 0.5;
    },
    resolveExtrusion: (depth: number | undefined) =>
      depth === undefined ? 0.55 : depth / 80,
    __mocks: {
      createChart3DDoughnutScene,
      mockDestroy,
      mockUpdate,
      mockResize,
      mockMount,
      mockGetCallouts,
    },
  };
});

jest.mock('../../raaghu-elements/shared/utils/deprecation', () => ({
  warnDeprecatedProp: jest.fn(),
}));

import { buildRdsCssVars, type RdsThemeMode } from '../../raaghu-react-themes/tokens/build-rds-css-vars';
import { CHART_NAMED_VARS, CHART_SERIES_VARS } from '../chart-shared/chart-utils';
import RdsCompDoughnutChart3D, { type RdsCompDoughnut3DProps } from './rds-comp-chart-doughnut-3d';

const { __mocks } = jest.requireMock('./chart-3d-doughnut') as {
  __mocks: {
    createChart3DDoughnutScene: jest.Mock;
    mockDestroy: jest.Mock;
    mockUpdate: jest.Mock;
    mockMount: jest.Mock;
  };
};

const { createChart3DDoughnutScene, mockDestroy, mockUpdate, mockMount } = __mocks;

const defaultProps = {
  id: 'doughnut-3d-1',
  data: {
    labels: ['Label 1', 'Label 2', 'Label 3'],
    datasets: [
      {
        label: 'Medals',
        data: [30, 40, 30],
        backgroundColor: [
          'var(--rds-chart-series-1)',
          'var(--rds-chart-series-2)',
          'var(--rds-chart-series-3)',
        ],
      },
    ],
  },
  title: '3D Doughnut',
  subtitle: 'Sample',
  alpha: 45,
  depth: 45,
  innerSize: 100,
};

describe('RdsCompDoughnutChart3D', () => {
  beforeEach(() => {
    createChart3DDoughnutScene.mockClear();
    mockDestroy.mockClear();
    mockUpdate.mockClear();
    mockMount.mockClear();
  });

  describe('Basic Rendering', () => {
    it('renders without crashing', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      expect(container).toBeInTheDocument();
    });

    it('exposes the correct display name', () => {
      expect(RdsCompDoughnutChart3D.displayName).toBe('RdsCompDoughnutChart3D');
    });

    it('renders the BEM root and chart container', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      expect(container.querySelector('.rds-comp-chart-doughnut-3d')).toBeInTheDocument();
      expect(
        container.querySelector('.rds-comp-chart-doughnut-3d__container'),
      ).toBeInTheDocument();
    });

    it('applies id and data-testid on the chart container', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      const chart = container.querySelector('#doughnut-3d-1');
      expect(chart).toHaveAttribute('data-testid', 'doughnut-3d-1');
    });

    it('renders title, subtitle and colour legend', async () => {
      let container!: HTMLElement;
      let getByText!: (text: string) => HTMLElement;
      await act(async () => {
        ({ container, getByText } = render(
          <RdsCompDoughnutChart3D {...defaultProps} />,
        ));
      });
      expect(getByText('3D Doughnut')).toBeInTheDocument();
      expect(getByText('Sample')).toBeInTheDocument();
      expect(container.querySelector('.rds-comp-chart-doughnut-3d__legend')).toBeInTheDocument();
      expect(container.querySelector('.rds-comp-chart-doughnut-3d__swatch')).toBeInTheDocument();
      expect(container.querySelector('.rds-comp-chart-doughnut-3d__callout')).not.toBeInTheDocument();
    });
  });

  describe('Scene lifecycle', () => {
    it('creates and mounts a scene on mount', async () => {
      await act(async () => {
        render(<RdsCompDoughnutChart3D {...defaultProps} />);
      });
      expect(createChart3DDoughnutScene).toHaveBeenCalled();
      expect(mockMount).toHaveBeenCalled();
      const options = createChart3DDoughnutScene.mock.calls[0][0];
      expect(options.alpha).toBe(45);
      expect(options.innerSize).toBe(100);
      expect(options.showDataLabels).toBe(false);
      expect(options.slices).toHaveLength(3);
    });

    it('destroys the scene on unmount', async () => {
      let unmount!: () => void;
      await act(async () => {
        ({ unmount } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      unmount();
      expect(mockDestroy).toHaveBeenCalled();
    });

    it('updates the scene when props change', async () => {
      let rerender!: (ui: React.ReactElement) => void;
      await act(async () => {
        ({ rerender } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      await act(async () => {
        rerender(<RdsCompDoughnutChart3D {...defaultProps} alpha={60} />);
      });
      expect(mockUpdate).toHaveBeenCalled();
      expect(mockUpdate.mock.calls[0][0].alpha).toBe(60);
    });
  });

  describe('Props', () => {
    it('does not mutate consumer options', async () => {
      const options = { autoRotate: true };
      await act(async () => {
        render(<RdsCompDoughnutChart3D {...defaultProps} options={options} />);
      });
      expect(options).toEqual({ autoRotate: true });
    });

    it('applies height and width styles on the container', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(
          <RdsCompDoughnutChart3D {...defaultProps} height={320} width={480} />,
        ));
      });
      const chart = container.querySelector(
        '.rds-comp-chart-doughnut-3d__container',
      ) as HTMLDivElement;
      expect(chart.style.height).toBe('320px');
      expect(chart.style.width).toBe('480px');
    });

    it('can show callouts instead of the colour legend', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(
          <RdsCompDoughnutChart3D
            {...defaultProps}
            showDataLabels
            showLegend={false}
          />,
        ));
      });
      expect(container.querySelector('.rds-comp-chart-doughnut-3d__callout')).toBeInTheDocument();
      expect(container.querySelector('.rds-comp-chart-doughnut-3d__legend')).not.toBeInTheDocument();
    });

    it('shows percentages and keeps connector colours in sync', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} showDataLabels />));
      });
      expect(container.querySelector('.rds-comp-chart-doughnut-3d__callout')).toHaveTextContent('Label 1 30.0%');
      const { onCalloutsChange } = createChart3DDoughnutScene.mock.calls[0][0];
      const scene = createChart3DDoughnutScene.mock.results[0].value;
      const next = scene.getCallouts().map((c: object) => ({ ...c, color: 'updated' }));
      await act(async () => onCalloutsChange(next));
      expect(container.querySelector('polyline')).toHaveAttribute('stroke', 'updated');
    });

    it('renders center text in the hole', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} centerText="100" />));
      });
      const { onCenterChange } = createChart3DDoughnutScene.mock.calls[0][0];
      await act(async () => onCenterChange({ x: 50, y: 60, width: 40 }));
      const text = container.querySelector('.rds-comp-chart-doughnut-3d__center-text') as HTMLElement;
      expect(text).toHaveTextContent('100');
      expect(text.style.left).toBe('50px');
    });

    it('ignores invalid values', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(
          <RdsCompDoughnutChart3D
            {...defaultProps}
            showDataLabels
            data={{ labels: ['A', 'B'], datasets: [{ data: [Number.NaN, -5] }] }}
          />,
        ));
      });
      const { slices } = createChart3DDoughnutScene.mock.calls[0][0];
      expect(slices.map((s: { value: number }) => s.value)).toEqual([0, 0]);
      expect(container.querySelector('polyline')).not.toBeInTheDocument();
      expect(container.querySelector('.rds-comp-chart-doughnut-3d__callout')).not.toBeInTheDocument();
    });
  });

  describe('Dark mode', () => {
    it('updates when theme switches to dark', async () => {
      let rerender!: (ui: React.ReactElement) => void;
      await act(async () => {
        ({ rerender } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      document.documentElement.setAttribute('data-theme', 'dark');
      await act(async () => {
        rerender(<RdsCompDoughnutChart3D {...defaultProps} />);
      });
      expect(
        createChart3DDoughnutScene.mock.calls.length + mockUpdate.mock.calls.length,
      ).toBeGreaterThan(0);
      document.documentElement.removeAttribute('data-theme');
    });
  });

  describe('Accessibility', () => {
    it('exposes role=img and an aria-label', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      const chart = container.querySelector('[role="img"]');
      expect(chart).toHaveAttribute(
        'aria-label',
        '3D doughnut chart: 3D Doughnut Sample',
      );
    });

    it('renders a visually hidden data table', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      expect(container.querySelector('table')).toBeInTheDocument();
      expect(container.textContent).toContain('Label 1');
    });

    it('has no axe accessibility violations', async () => {
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(<RdsCompDoughnutChart3D {...defaultProps} />));
      });
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('audit fixes', () => {
    it('forwards className, ref and rest props to the root', async () => {
      const ref = React.createRef<HTMLDivElement>();
      let container!: HTMLElement;
      await act(async () => {
        ({ container } = render(
          <RdsCompDoughnutChart3D
            {...defaultProps}
            ref={ref}
            className="my-class"
            data-foo="bar"
          />,
        ));
      });
      const root = container.firstElementChild as HTMLElement;
      expect(root).toBe(ref.current);
      expect(root).toHaveClass('my-class');
      expect(root).toHaveClass('rds-comp-chart-doughnut-3d');
      expect(root).toHaveAttribute('data-foo', 'bar');
    });
  });
});

type Point = [number, number];
interface Shape {
  color: string;
  points: Point[];
}

const visualProps: RdsCompDoughnut3DProps = {
  id: 'visual-doughnut',
  data: {
    labels: ['Red', 'Orange', 'Yellow', 'Green', 'Blue'],
    datasets: [
      {
        label: 'Dataset 1',
        data: [15, 25, 20, 15, 25],
        backgroundColor: [
          CHART_SERIES_VARS[0],
          CHART_SERIES_VARS[4],
          CHART_SERIES_VARS[2],
          CHART_SERIES_VARS[3],
          CHART_NAMED_VARS.blueSolid,
        ],
      },
    ],
  },
  title: '3D Doughnut Chart',
  centerText: '100',
  showDataLabels: true,
};

/** Records every filled polygon of the latest frame. */
function createRecorder() {
  let frame: Shape[] = [];
  let current: Point[] = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    setTransform: () => undefined,
    clearRect: () => {
      frame = [];
    },
    beginPath: () => {
      current = [];
    },
    moveTo: (x: number, y: number) => current.push([x, y]),
    lineTo: (x: number, y: number) => current.push([x, y]),
    closePath: () => undefined,
    fill: () => frame.push({ color: ctx.fillStyle, points: current }),
    stroke: () => undefined,
  };
  return { ctx, frame: () => frame };
}

function contains(points: Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Rasterises the drawn area of the frame into a low-resolution colour grid. */
function rasterise(frame: Shape[], columns = 40): string[] {
  const points = frame.flatMap((shape) => shape.points);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const step = width / columns;
  const rows = Math.round(height / step / 2);
  const palette: string[] = [];
  const symbol = (color: string) => {
    if (!palette.includes(color)) palette.push(color);
    return String.fromCharCode(65 + palette.indexOf(color));
  };
  const lines: string[] = [`bounds ${[left, top, width, height].map(Math.round).join(' ')}`];
  for (let row = 0; row < rows; row += 1) {
    let line = '';
    for (let col = 0; col < columns; col += 1) {
      const x = left + (col + 0.5) * step;
      const y = top + (row + 0.5) * step * 2;
      let color = '';
      for (const shape of frame) if (contains(shape.points, x, y)) color = shape.color;
      line += color ? symbol(color) : '.';
    }
    lines.push(line);
  }
  return [...lines, ...palette.map((color, i) => `${String.fromCharCode(65 + i)} ${color}`)];
}

const round = (value: string) => Math.round(Number.parseFloat(value));

function overlay(root: HTMLElement) {
  const center = root.querySelector<HTMLElement>('.rds-comp-chart-doughnut-3d__center-text');
  return {
    center: center && {
      text: center.textContent,
      x: round(center.style.left),
      y: round(center.style.top),
      maxWidth: round(center.style.maxWidth),
    },
    callouts: Array.from(root.querySelectorAll<HTMLElement>('.rds-comp-chart-doughnut-3d__callout')).map(
      (el) => `${el.textContent} @ ${round(el.style.left)},${round(el.style.top)}`,
    ),
    legend: Array.from(root.querySelectorAll('.rds-comp-chart-doughnut-3d__legend-label')).map(
      (el) => el.textContent,
    ),
  };
}

function themeResolver(mode: RdsThemeMode) {
  const vars = buildRdsCssVars(mode);
  const resolve = (value: string): string =>
    value.replace(/var\((--[\w-]+)\)/g, (match, name: string) => (vars[name] ? resolve(vars[name]) : match));
  return { vars, resolve };
}

function applyTheme(mode: RdsThemeMode) {
  const { vars, resolve } = themeResolver(mode);
  Object.entries(vars).forEach(([name, value]) => {
    if (name.startsWith('--rds-chart') || name === '--rds-color-black') {
      document.documentElement.style.setProperty(name, resolve(value));
    }
  });
}

const css = compile(path.join(__dirname, 'rds-comp-chart-doughnut-3d.scss')).css;
const centerTextRules = (css.match(/\.rds-comp-chart-doughnut-3d__center-text \{[^}]*\}/g) ?? [])
  .join('\n')
  .split('\n')
  .map((line) => line.trim());

const centerTextStyles = (mode: RdsThemeMode) => centerTextRules.map(themeResolver(mode).resolve);

const expectedCenterTextStyles = (background: string, color: string) => [
  '.rds-comp-chart-doughnut-3d__center-text {',
  'position: absolute;',
  'box-sizing: border-box;',
  'width: max-content;',
  'padding: 2px 0.25rem;',
  'border-radius: 9999px;',
  `background: ${background};`,
  'text-align: center;',
  'pointer-events: none;',
  'transform: translate(-50%, -50%);',
  `color: ${color};`,
  'font-size: 1rem;',
  'font-weight: 700;',
  'line-height: 1.25;',
  'white-space: nowrap;',
  'overflow: hidden;',
  'text-overflow: ellipsis;',
  '}',
  '.rds-comp-chart-doughnut-3d__center-text {',
  'font-size: 0.75rem;',
  '}',
];

const idlePalette = [
  'A rgba(0, 0, 255, 1)',
  'B rgba(255, 99, 132, 1)',
  'C rgba(255, 159, 64, 1)',
  'D rgba(0, 0, 189, 1)',
  'E rgba(189, 73, 98, 1)',
  'F rgba(189, 118, 47, 1)',
  'G rgba(75, 192, 192, 1)',
  'H rgba(60, 154, 154, 1)',
  'I rgba(255, 206, 86, 1)',
  'J rgba(204, 127, 51, 1)',
  'K rgba(204, 165, 69, 1)',
];

const defaultBaseline = {
  image: [
    'bounds 304 78 192 168',
    '.............AAAAAAABBBBBBB.............',
    '........AAAAAAAAAAAABBBBBBBBBBBB........',
    '.....AAAAAAAAAAAAAAABBBBBBBBBBBBBBB.....',
    '...AAAAAAAAAAAAAAAAABBBBBBBBBBBBBBCCC...',
    '.AAAAAAAAAAAAAAAAAAABBBBBBBBBBCCCCCCCCC.',
    '.AAAAAAAAAAAAAADDDDDEEEEEBCCCCCCCCCCCCC.',
    'AAAAAAAAAAAAADDDDDDDEEEEEEFCCCCCCCCCCCCC',
    'GGGGGGGGGGGGGDDDDDDDEEEEEEFCCCCCCCCCCCCC',
    'GGGGGGGGGGGGGGD..........ECCCCCCCCCCCCCC',
    'HGGGGGGGGGGGGGGIIII..IIIICCCCCCCCCCCCCCJ',
    'HHHGGGGGGGGGGIIIIIIIIIIIIIICCCCCCCCCCJJJ',
    'HHHHGGGGGGGIIIIIIIIIIIIIIIIIICCCCCCCJJJJ',
    '.HHHHHHGGIIIIIIIIIIIIIIIIIIIIIICCJJJJJJ.',
    '..HHHHHHKKKKIIIIIIIIIIIIIIIIKKKKJJJJJJ..',
    '....HHHHKKKKKKKKKKKKKKKKKKKKKKKKJJJJ....',
    '......HHKKKKKKKKKKKKKKKKKKKKKKKKJJ......',
    '..........KKKKKKKKKKKKKKKKKKKK..........',
    ...idlePalette,
  ],
  overlay: {
    center: { text: '100', x: 400, y: 146, maxWidth: 67 },
    callouts: [
      'Red 15.0% @ 504,70',
      'Orange 25.0% @ 538,160',
      'Yellow 20.0% @ 504,272',
      'Blue 25.0% @ 295,86',
      'Green 15.0% @ 274,185',
    ],
    legend: [],
  },
};

const mobileBaseline = {
  image: [
    'bounds 106 100 132 125',
    '.............AAAAAAABBBBBBB.............',
    '........AAAAAAAAAAAABBBBBBBBBBBB........',
    '.....AAAAAAAAAAAAAAABBBBBBBBBBBBBBB.....',
    '...AAAAAAAAAAAAAAAAABBBBBBBBBBBBBBCCC...',
    '.AAAAAAAAAAAAAAAAAAABBBBBBBBBBCCCCCCCCC.',
    '.AAAAAAAAAAAAAADDDDDEEEEEBCCCCCCCCCCCCC.',
    'AAAAAAAAAAAAADDDDDDDEEEEEEFCCCCCCCCCCCCC',
    'GGGGGGGGGGGGGDDDDDDDEEEEEEFCCCCCCCCCCCCC',
    'GGGGGGGGGGGGGGDDDDDDEEEEEECCCCCCCCCCCCCC',
    'HGGGGGGGGGGGGGGIIII..IIIICCCCCCCCCCCCCCJ',
    'HHHGGGGGGGGGGIIIIIIIIIIIIIICCCCCCCCCCJJJ',
    'HHHHGGGGGGGIIIIIIIIIIIIIIIIIICCCCCCCJJJJ',
    'HHHHHHHGGIIIIIIIIIIIIIIIIIIIIIICCJJJJJJJ',
    '.HHHHHHHKKKKIIIIIIIIIIIIIIIIKKKKJJJJJJJ.',
    '.HHHHHHHKKKKKKKKKKKKKKKKKKKKKKKKJJJJJJJ.',
    '...HHHHHKKKKKKKKKKKKKKKKKKKKKKKKJJJJJ...',
    '.....HHHKKKKKKKKKKKKKKKKKKKKKKKKJJJ.....',
    '........KKKKKKKKKKKKKKKKKKKKKKKK........',
    '.............KKKKKKKKKKKKKK.............',
    ...idlePalette,
  ],
  overlay: {
    center: { text: '100', x: 172, y: 146, maxWidth: 46 },
    callouts: [
      'Red 15.0% @ 252,93',
      'Orange 25.0% @ 270,156',
      'Yellow 20.0% @ 252,238',
      'Blue 25.0% @ 92,104',
      'Green 15.0% @ 81,173',
    ],
    legend: [],
  },
};

const legendBaseline = {
  image: [
    'bounds 242 94 317 219',
    '...........AAAAAAAAABBBBBBBBB...........',
    '......AAAAAAAAAAAAAABBBBBBBBBBBBBB......',
    '...AAAAAAAAAAAACCCCCDDDDDBBBBBBBBEFFF...',
    '.AAAAAAAAAACCCCCCCCCDDDDDDDDDFFFFFFFFFF.',
    'AAAAAAAAACCCCCCCCCCCDDDDDDDDDGGFFFFFFFFF',
    'HHHHHHHHHCCCCCCCCCCCDDDDDDDDDGGFFFFFFFFF',
    'IHHHHHHHHHHCCC............DDDFFFFFFFFFFJ',
    'IIIHHHHHHHHHKLL..........LLMFFFFFFFFFJJJ',
    'IIIIIIHHHKLLLLLLLLLLLLLLLLLLLLMFFFJJJJJJ',
    'IIIIIIIIKNNLLLLLLLLLLLLLLLLLLNNMJJJJJJJJ',
    '.IIIIIIIKNNNNNNNNNNNNNNNNNNNNNNMJJJJJJJ.',
    '...IIIIIKNNNNNNNNNNNNNNNNNNNNNNMJJJJJ...',
    '......IIKNNNNNNNNNNNNNNNNNNNNNNMJJ......',
    '.............NNNNNNNNNNNNNN.............',
    'A rgba(0, 0, 255, 1)',
    'B rgba(255, 99, 132, 1)',
    'C rgba(0, 0, 189, 1)',
    'D rgba(189, 73, 98, 1)',
    'E rgba(219, 85, 114, 1)',
    'F rgba(255, 159, 64, 1)',
    'G rgba(189, 118, 47, 1)',
    'H rgba(75, 192, 192, 1)',
    'I rgba(60, 154, 154, 1)',
    'J rgba(204, 127, 51, 1)',
    'K rgba(65, 165, 165, 1)',
    'L rgba(255, 206, 86, 1)',
    'M rgba(219, 137, 55, 1)',
    'N rgba(204, 165, 69, 1)',
  ],
  overlay: {
    center: { text: '100', x: 400, y: 173, maxWidth: 174 },
    callouts: [],
    legend: ['Red', 'Orange', 'Yellow', 'Green', 'Blue'],
  },
};

const hoveredBaseline = [
  'bounds 304 64 192 182',
  '......................AAAAAAA...........',
  '...................B..AAAAAAAAAAAA......',
  '..........BBBBBBBBBB..AAAAAAAAAAAAAAA...',
  '......BBBBBBBBBBBBBB..AAAAAAAAAAAAA.....',
  '....BBBBBBBBBBBBBBBB..AAAAAAAAAA........',
  '..BBBBBBBBBBBBBBBBBB..CCCCCA....DDDDDD..',
  '.BBBBBBBBBBBBBBBEEEE..CCCCC.DDDDDDDDDDD.',
  'BBBBBBBBBBBBBBEEEEEE..CCCCDDDDDDDDDDDDDD',
  'BBBBBBBBBBBBBEEEEEEE......CDDDDDDDDDDDDD',
  'FFFFFFFFFFFFFFEEEE........DDDDDDDDDDDDDD',
  'GFFFFFFFFFFFFFFF........DDDDDDDDDDDDDDDH',
  'GGFFFFFFFFFFFFIIIIIIIIIIIIDDDDDDDDDDDDHH',
  'GGGFFFFFFFFFIIIIIIIIIIIIIIIIDDDDDDDDDHHH',
  '.GGGGGFFFFIIIIIIIIIIIIIIIIIIIIDDDDHHHHH.',
  '.GGGGGGGJIIIIIIIIIIIIIIIIIIIIIIJHHHHHHH.',
  '...GGGGGJJJJJJJJIIIIIIIIJJJJJJJJHHHHH...',
  '.....GGGJJJJJJJJJJJJJJJJJJJJJJJJHHH.....',
  '........JJJJJJJJJJJJJJJJJJJJJJJJ........',
  '.............JJJJJJJJJJJJJJ.............',
  'A rgba(255, 124, 152, 1)',
  'B rgba(0, 0, 255, 0.25)',
  'C rgba(189, 92, 112, 1)',
  'D rgba(255, 159, 64, 0.25)',
  'E rgba(0, 0, 189, 0.25)',
  'F rgba(75, 192, 192, 0.25)',
  'G rgba(60, 154, 154, 0.25)',
  'H rgba(204, 127, 51, 0.25)',
  'I rgba(255, 206, 86, 0.25)',
  'J rgba(204, 165, 69, 0.25)',
];

const actualScene = jest.requireActual<typeof import('./chart-3d-doughnut')>('./chart-3d-doughnut');

describe('RdsCompDoughnutChart3D visual regression', () => {
  let recorder: ReturnType<typeof createRecorder>;
  const mockedScene = createChart3DDoughnutScene.getMockImplementation();

  beforeEach(() => {
    createChart3DDoughnutScene.mockImplementation(actualScene.createChart3DDoughnutScene);
    recorder = createRecorder();
    jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(() => recorder.ctx as unknown as CanvasRenderingContext2D);
    applyTheme('light');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    createChart3DDoughnutScene.mockImplementation(mockedScene);
    document.documentElement.removeAttribute('style');
  });

  async function capture(width: number, height: number, props: Partial<RdsCompDoughnut3DProps> = {}) {
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(height);
    let container!: HTMLElement;
    await act(async () => {
      ({ container } = render(<RdsCompDoughnutChart3D {...visualProps} {...props} />));
    });
    return {
      container,
      snapshot: () => ({ image: rasterise(recorder.frame()), overlay: overlay(container) }),
    };
  }

  it('matches the default light render', async () => {
    const { snapshot } = await capture(800, 300);
    expect(snapshot()).toEqual(defaultBaseline);
    expect(centerTextStyles('light')).toEqual(expectedCenterTextStyles('#ffffff', '#212121'));
  });

  it('matches the default dark render', async () => {
    applyTheme('dark');
    const { snapshot } = await capture(800, 300);
    expect(snapshot()).toEqual(defaultBaseline);
    expect(centerTextStyles('dark')).toEqual(expectedCenterTextStyles('#424242', '#ffffff'));
  });

  it('matches the mobile render', async () => {
    const { snapshot } = await capture(343, 300);
    expect(snapshot()).toEqual(mobileBaseline);
  });

  it('matches the legend render with custom tilt, depth and hole', async () => {
    const { snapshot } = await capture(800, 360, {
      size: 'large',
      showDataLabels: false,
      alpha: 60,
      depth: 70,
      innerSize: '55%',
      options: { padAngle: 0.04 },
    });
    expect(snapshot()).toEqual(legendBaseline);
  });

  it('matches the hovered render', async () => {
    const { container, snapshot } = await capture(800, 300);
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    const idle = snapshot().image;
    await act(async () => {
      canvas.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 430, clientY: 100 }));
    });
    const hovered = snapshot().image;
    expect(hovered).not.toEqual(idle);
    expect(container.querySelector('[role="tooltip"]')).toBeInTheDocument();
    expect(hovered).toEqual(hoveredBaseline);
  });
});
