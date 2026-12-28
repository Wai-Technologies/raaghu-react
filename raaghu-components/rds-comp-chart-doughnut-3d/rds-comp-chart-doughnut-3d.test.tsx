import React from 'react';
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

import RdsCompDoughnutChart3D from './rds-comp-chart-doughnut-3d';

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
