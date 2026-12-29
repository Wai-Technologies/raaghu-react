import React, { createRef, type ReactElement } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import { renderToString } from 'react-dom/server';
import { Canvas } from '@react-three/fiber';
import RdsComp3DPieChart, { type RdsComp3DPieProps } from './rds-comp-chart-3d-pie';
import { easeOutCubic } from '../chart-3d-shared/chart-3d-easing';

jest.mock('./rds-comp-chart-3d-pie.scss', () => ({}));

jest.mock('@react-three/fiber', () => ({ Canvas: jest.fn(() => null) }));

jest.mock('three', () => {
  class Shape {
    moveTo = jest.fn();
    absarc = jest.fn();
    lineTo = jest.fn();
  }
  return { Shape };
});

const CanvasMock = Canvas as unknown as jest.Mock;

type SceneProps = {
  camera: { position: number[]; fov: number };
  dpr: number[];
  gl: { alpha: boolean; antialias: boolean };
  children: ReactElement<{
    intensity?: number;
    scale?: number;
    rotation?: number[];
    children?: ReactElement | ReactElement[];
  }>[];
};

const lastScene = (): SceneProps => {
  const { calls } = CanvasMock.mock;
  return calls[calls.length - 1][0] as SceneProps;
};

const lastScaleGroup = () => lastScene().children[2];
const lastGroup = () => lastScaleGroup().props.children as ReactElement<SceneProps['children'][number]['props']>;

/** Props of each slice element in the scene (one `SliceMesh` per slice). */
type SliceProps = {
  slice: object;
  color: string;
  depth: number;
  sliced: boolean;
  hovered: boolean;
  dimmed: boolean;
  animate: boolean;
  onHover: (value: number | null | ((previous: number | null) => number | null)) => void;
};

const lastMeshes = (): ReactElement<SliceProps>[] =>
  React.Children.toArray(lastGroup().props.children) as ReactElement<SliceProps>[];

const meshColor = (mesh: ReturnType<typeof lastMeshes>[number]) => mesh.props.color;
const meshExtrude = (mesh: ReturnType<typeof lastMeshes>[number]) => ({
  depth: mesh.props.depth,
  bevelEnabled: false,
});

const defaultProps: RdsComp3DPieProps = {
  id: 'pie-3d-1',
  data: {
    labels: ['Red', 'Blue', 'Yellow'],
    datasets: [
      {
        label: 'Votes',
        data: [10, 20, 30],
        backgroundColor: ['#ff0000', '#0000ff', '#ffff00'],
      },
    ],
  },
};

const renderPie = (props: Partial<RdsComp3DPieProps> = {}) =>
  render(<RdsComp3DPieChart {...defaultProps} {...props} />);

describe('RdsComp3DPieChart', () => {
  beforeEach(() => {
    CanvasMock.mockClear();
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
  });

  describe('Basic rendering', () => {
    it('renders without crashing', () => {
      const { container } = renderPie();
      expect(container).toBeInTheDocument();
    });

    it('has the correct display name', () => {
      expect(RdsComp3DPieChart.displayName).toBe('RdsComp3DPieChart');
    });

    it('puts the id and the component class on the root element', () => {
      const { container } = renderPie();
      const root = container.firstElementChild as HTMLElement;
      expect(root).toHaveAttribute('id', 'pie-3d-1');
      expect(root).toHaveClass('rds-comp-chart-3d-pie');
    });

    it('renders the chart area and hidden table inside the root', () => {
      const { container } = renderPie();
      const root = container.firstElementChild as HTMLElement;
      expect(root.querySelector('.rds-comp-chart-3d-pie__canvas')).toBeInTheDocument();
      expect(root.querySelector('table')).toBeInTheDocument();
    });
  });

  describe('Prop forwarding', () => {
    it('merges a custom className with the component class', () => {
      const { container } = renderPie({ className: 'custom-class' });
      const root = container.firstElementChild as HTMLElement;
      expect(root).toHaveClass('rds-comp-chart-3d-pie');
      expect(root).toHaveClass('custom-class');
    });

    it('forwards the ref to the root element', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = renderPie({ ref });
      expect(ref.current).toBe(container.firstElementChild);
    });

    it('forwards other DOM props to the root element', () => {
      renderPie({ 'data-testid': 'pie-root' } as Partial<RdsComp3DPieProps>);
      expect(screen.getByTestId('pie-root')).toHaveAttribute('id', 'pie-3d-1');
    });

    it('applies sx styles to the root element', () => {
      const { container } = renderPie({ sx: { marginTop: '4px' } });
      expect(container.firstElementChild).toHaveStyle({ marginTop: '4px' });
    });

    it('turns a numeric height and width into px on the chart area', () => {
      const { container } = renderPie({ height: 200, width: 300 });
      const area = container.querySelector('.rds-comp-chart-3d-pie__canvas') as HTMLElement;
      expect(area.style.height).toBe('200px');
      expect(area.style.width).toBe('300px');
    });

    it('passes a string height and width through unchanged', () => {
      const { container } = renderPie({ height: '50vh', width: '80%' });
      const area = container.querySelector('.rds-comp-chart-3d-pie__canvas') as HTMLElement;
      expect(area.style.height).toBe('50vh');
      expect(area.style.width).toBe('80%');
    });

    it.each(['small', 'medium', 'large'] as const)('adds the %s size class to the root element', (size) => {
      const { container } = renderPie({ size });
      expect(container.firstElementChild).toHaveClass(`rds-comp-chart-3d-pie--${size}`);
    });

    it('adds no size class when size is omitted', () => {
      const { container } = renderPie();
      const root = container.firstElementChild as HTMLElement;
      expect(root.className).not.toMatch(/rds-comp-chart-3d-pie--(small|medium|large)/);
    });

    it('does not set an inline size when height and width are omitted', () => {
      const { container } = renderPie();
      const area = container.querySelector('.rds-comp-chart-3d-pie__canvas') as HTMLElement;
      expect(area.style.height).toBe('');
      expect(area.style.width).toBe('');
    });
  });

  describe('Scene', () => {
    it('renders the canvas with a responsive transparent setup', () => {
      renderPie();
      const scene = lastScene();
      expect(scene.camera.fov).toBeGreaterThan(0);
      expect(scene.gl).toEqual({ alpha: true, antialias: true });
      expect(scene.dpr).toEqual([1, 2]);
    });

    it('adds an ambient light, a directional light and the pie group', () => {
      renderPie();
      const [ambient, directional, group] = lastScene().children;
      expect(ambient.type).toBe('ambientLight');
      expect(directional.type).toBe('directionalLight');
      expect(group.type).toBe('group');
    });

    it('draws one slice per positive value', () => {
      renderPie();
      expect(lastMeshes()).toHaveLength(3);
    });

    it('skips zero, negative and non-finite values but keeps colours aligned to the data', () => {
      renderPie({
        data: {
          labels: ['A', 'B', 'C', 'D', 'E'],
          datasets: [
            {
              data: [10, 0, -5, Number.NaN, 20],
              backgroundColor: ['#111111', '#222222', '#333333', '#444444', '#555555'],
            },
          ],
        },
      });
      const meshes = lastMeshes();
      expect(meshes).toHaveLength(2);
      expect(meshColor(meshes[0])).toBe('#111111');
      expect(meshColor(meshes[1])).toBe('#555555');
    });

    it('uses the dataset colours when they are given', () => {
      renderPie();
      expect(lastMeshes().map(meshColor)).toEqual(['#ff0000', '#0000ff', '#ffff00']);
    });

    it('falls back to the series palette when no colours are given', () => {
      renderPie({ data: { labels: ['A', 'B'], datasets: [{ data: [1, 2] }] } });
      const colors = lastMeshes().map(meshColor);
      expect(colors[0]).toBe('#FF6384');
      expect(colors[1]).toBe('#36A2EB');
    });

    it('resolves series var() colours before theme tokens are injected', () => {
      renderPie({
        data: {
          labels: ['A', 'B'],
          datasets: [
            {
              data: [1, 2],
              backgroundColor: ['var(--rds-chart-series-2)', 'var(--rds-chart-series-6)'],
            },
          ],
        },
      });
      expect(lastMeshes().map(meshColor)).toEqual(['#36A2EB', '#9966FF']);
    });

    it('resolves var() slice colours from the document tokens', () => {
      document.documentElement.style.setProperty('--rds-test-slice', '#abcdef');
      renderPie({
        data: { labels: ['A'], datasets: [{ data: [1], backgroundColor: ['var(--rds-test-slice)'] }] },
      });
      expect(lastMeshes().map(meshColor)).toEqual(['#abcdef']);
      document.documentElement.style.removeProperty('--rds-test-slice');
    });

    it('draws a single value as a full circle', () => {
      renderPie({ data: { labels: ['Only'], datasets: [{ data: [5] }] } });
      expect(lastMeshes()).toHaveLength(1);
    });

    it('tilts the pie by options.alpha degrees', () => {
      renderPie({ options: { alpha: 30 } });
      expect(lastGroup().props.rotation?.[0]).toBeCloseTo(-(30 * Math.PI) / 180);
    });

    it('tilts the pie by 45 degrees by default', () => {
      renderPie();
      expect(lastGroup().props.rotation?.[0]).toBeCloseTo(-Math.PI / 4);
    });

    it('extrudes the slices by options.depth and centres them on the pie plane', () => {
      renderPie({ options: { depth: 0.8 } });
      const [mesh] = lastMeshes();
      expect(meshExtrude(mesh).depth).toBe(0.8);
      expect(meshExtrude(mesh).bevelEnabled).toBe(false);
    });

    it('uses a depth of 0.3 by default', () => {
      renderPie();
      expect(meshExtrude(lastMeshes()[0]).depth).toBe(0.3);
    });

    it('never extrudes by a negative depth', () => {
      renderPie({ options: { depth: -2 } });
      expect(meshExtrude(lastMeshes()[0]).depth).toBe(0);
    });
  });

  describe('Empty data', () => {
    it('does not render the canvas when the dataset is empty', () => {
      renderPie({ data: { labels: [], datasets: [{ data: [] }] } });
      expect(CanvasMock).not.toHaveBeenCalled();
    });

    it('does not render the canvas when there are no datasets', () => {
      renderPie({ data: { datasets: [] } });
      expect(CanvasMock).not.toHaveBeenCalled();
    });

    it('does not render the canvas when every value is zero or negative', () => {
      renderPie({ data: { labels: ['A', 'B'], datasets: [{ data: [0, -3] }] } });
      expect(CanvasMock).not.toHaveBeenCalled();
    });

    it('still renders the chart area and the label when empty', () => {
      const { container } = renderPie({ data: { datasets: [] } });
      expect(container.querySelector('[role="img"]')).toHaveAttribute('aria-label', '3D pie chart');
    });

    it('renders no table when empty', () => {
      const { container } = renderPie({ data: { datasets: [] } });
      expect(container.querySelector('table')).not.toBeInTheDocument();
    });
  });

  describe('Subtitle', () => {
    it('shows the subtitle under the title', () => {
      const { container } = renderPie({ title: 'Market share', subtitle: 'Source: Counterpoint Research' });
      const title = container.querySelector('.rds-comp-chart-3d-pie__title');
      const subtitle = container.querySelector('.rds-comp-chart-3d-pie__subtitle');
      expect(subtitle).toHaveTextContent('Source: Counterpoint Research');
      expect(title).toHaveClass('rds-comp-chart-3d-pie__title--with-subtitle');
      expect(title!.compareDocumentPosition(subtitle!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('renders a link passed as the subtitle', () => {
      renderPie({ subtitle: <a href="https://example.com">Source</a> });
      expect(screen.getByRole('link', { name: 'Source' })).toHaveAttribute('href', 'https://example.com');
    });

    it('has no subtitle by default', () => {
      const { container } = renderPie();
      expect(container.querySelector('.rds-comp-chart-3d-pie__subtitle')).toBeNull();
    });
  });

  describe('Sliced slices', () => {
    it('marks only the listed slices as sliced', () => {
      renderPie({ options: { sliced: [1] } });
      expect(lastMeshes().map((mesh) => mesh.props.sliced)).toEqual([false, true, false]);
    });

    it('marks no slice as sliced by default', () => {
      renderPie();
      expect(lastMeshes().some((mesh) => mesh.props.sliced)).toBe(false);
    });
  });

  describe('Hover', () => {
    const tooltipOf = (container: HTMLElement) =>
      container.querySelector('.rds-comp-chart-3d-pie__tooltip') as HTMLElement;

    it('hides the tooltip until a slice is hovered', () => {
      const { container } = renderPie();
      expect(tooltipOf(container)).toHaveAttribute('hidden');
    });

    it('shows the slice name and its share with the series name', () => {
      const { container } = renderPie({
        data: {
          labels: ['Red', 'Blue', 'Yellow'],
          datasets: [{ label: 'Votes', data: [10, 20, 30] }],
        },
      });
      act(() => lastMeshes()[2].props.onHover(2));
      expect(tooltipOf(container)).not.toHaveAttribute('hidden');
      expect(tooltipOf(container)).toHaveTextContent('Yellow');
      expect(tooltipOf(container)).toHaveTextContent('Votes: 50.0%');
    });

    it('colours the tooltip swatch with the hovered slice colour', () => {
      const { container } = renderPie();
      act(() => lastMeshes()[0].props.onHover(0));
      expect(container.querySelector('.rds-comp-chart-3d-pie__tooltip-swatch')).toHaveStyle({
        backgroundColor: '#ff0000',
      });
    });

    it('omits the series name when the dataset has no label', () => {
      const { container } = renderPie({ data: { labels: ['A', 'B'], datasets: [{ data: [1, 3] }] } });
      act(() => lastMeshes()[1].props.onHover(1));
      expect(tooltipOf(container).textContent).toBe('B75.0%');
    });

    it('marks the hovered slice and dims the others', () => {
      renderPie();
      act(() => lastMeshes()[0].props.onHover(0));
      const [first, second, third] = lastMeshes();
      expect(first.props.hovered).toBe(true);
      expect(first.props.dimmed).toBe(false);
      expect(second.props.hovered).toBe(false);
      expect(second.props.dimmed).toBe(true);
      expect(third.props.dimmed).toBe(true);
    });

    it('restores every slice and hides the tooltip when hover ends', () => {
      const { container } = renderPie();
      act(() => lastMeshes()[0].props.onHover(0));
      act(() => lastMeshes()[0].props.onHover(null));
      expect(tooltipOf(container)).toHaveAttribute('hidden');
      expect(lastMeshes().some((mesh) => mesh.props.dimmed)).toBe(false);
    });

    it('reuses the slice shapes when only the hover changes', () => {
      renderPie();
      const before = lastMeshes().map((mesh) => mesh.props.slice);
      act(() => lastMeshes()[1].props.onHover(1));
      act(() => lastMeshes()[1].props.onHover(null));
      const after = lastMeshes().map((mesh) => mesh.props.slice);
      expect(after).toHaveLength(3);
      after.forEach((slice, index) => expect(slice).toBe(before[index]));
    });

    it('clears hover when the pointer leaves the chart', () => {
      const { container } = renderPie();
      act(() => lastMeshes()[0].props.onHover(0));
      fireEvent.pointerLeave(container.querySelector('[role="img"]') as HTMLElement);
      expect(tooltipOf(container)).toHaveAttribute('hidden');
    });
  });

  describe('Intro animation', () => {
    it('renders the canvas on demand so it only draws while the intro runs', () => {
      renderPie();
      expect(lastScene()).toHaveProperty('frameloop', 'demand');
    });

    it('starts at 0 and ends at 1 with an ease-out curve', () => {
      expect(easeOutCubic(0)).toBe(0);
      expect(easeOutCubic(1)).toBe(1);
      expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
    });

    it('clamps progress outside 0..1 and rises monotonically', () => {
      expect(easeOutCubic(-1)).toBe(0);
      expect(easeOutCubic(2)).toBe(1);
      const steps = Array.from({ length: 11 }, (_, i) => easeOutCubic(i / 10));
      steps.slice(1).forEach((value, i) => expect(value).toBeGreaterThanOrEqual(steps[i]));
    });
  });

  describe('Reduced motion', () => {
    const originalMatchMedia = window.matchMedia;

    const mockReducedMotion = (reduce: boolean) => {
      window.matchMedia = jest.fn().mockImplementation((query: string) => ({
        matches: reduce && query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })) as unknown as typeof window.matchMedia;
    };

    const introProps = () =>
      (lastScene().children as unknown as ReactElement<{ target?: unknown; animate?: boolean }>[]).find(
        (child) => child.props && 'target' in child.props,
      )?.props;

    afterEach(() => {
      if (originalMatchMedia) window.matchMedia = originalMatchMedia;
      else delete (window as Partial<Window>).matchMedia;
    });

    it('spins the pie in and animates the slices when reduced motion is not requested', () => {
      mockReducedMotion(false);
      renderPie();
      expect(introProps()?.animate).toBe(true);
      expect(lastMeshes()[0].props.animate).toBe(true);
    });

    it('renders on the server, where there is no window', () => {
      const windowSpy = jest.spyOn(globalThis, 'window', 'get').mockReturnValue(undefined as never);
      try {
        expect(() => renderToString(<RdsComp3DPieChart {...defaultProps} />)).not.toThrow();
      } finally {
        windowSpy.mockRestore();
      }
    });

    it('draws the final pie straight away when reduced motion is requested', () => {
      mockReducedMotion(true);
      renderPie();
      expect(introProps()?.animate).toBe(false);
      expect(lastMeshes().every((mesh) => mesh.props.animate === false)).toBe(true);
    });
  });

  describe('Legend and title', () => {
    const legendItems = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.rds-comp-chart-3d-pie__legend-item'));

    it('lists every label in the legend by default', () => {
      const { container } = renderPie();
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['Red', 'Blue', 'Yellow']);
    });

    it('leaves out slices that are not drawn', () => {
      const { container } = renderPie({
        data: { labels: ['A', 'B', 'C'], datasets: [{ data: [10, 0, 30] }] },
      });
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['A', 'C']);
    });

    it('falls back to "Slice N" when labels are missing', () => {
      const { container } = renderPie({ data: { datasets: [{ data: [1, 2] }] } });
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['Slice 1', 'Slice 2']);
    });

    it('paints each swatch with the slice colour and hides it from assistive technology', () => {
      const { container } = renderPie();
      const swatches = container.querySelectorAll('.rds-comp-chart-3d-pie__swatch');
      expect(swatches).toHaveLength(3);
      expect(swatches[0]).toHaveStyle({ backgroundColor: '#ff0000' });
      expect(swatches[0]).toHaveAttribute('aria-hidden', 'true');
    });

    it('renders the legend above the chart', () => {
      const { container } = renderPie();
      const legend = container.querySelector('.rds-comp-chart-3d-pie__legend') as Node;
      const canvas = container.querySelector('.rds-comp-chart-3d-pie__canvas') as Node;
      expect(legend.compareDocumentPosition(canvas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('hides the legend when legend is false', () => {
      const { container } = renderPie({ legend: false });
      expect(container.querySelector('.rds-comp-chart-3d-pie__legend')).not.toBeInTheDocument();
    });

    it('shows no labels on the chart by default', () => {
      const { container } = renderPie();
      expect(container.querySelector('.rds-comp-chart-3d-pie__slice-labels')).not.toBeInTheDocument();
    });

    it('puts one label on the chart per slice with name and percentage', () => {
      const { container } = renderPie({ sliceLabels: true });
      const labels = Array.from(container.querySelectorAll('.rds-comp-chart-3d-pie__slice-label'));
      expect(labels.map((label) => label.textContent)).toEqual([
        'Red: 16.7%',
        'Blue: 33.3%',
        'Yellow: 50.0%',
      ]);
    });

    it('hides the slice labels from assistive technology', () => {
      const { container } = renderPie({ sliceLabels: true });
      expect(container.querySelector('.rds-comp-chart-3d-pie__slice-labels')).toHaveAttribute('aria-hidden', 'true');
    });


    it('keeps the colour list when labels are also on the chart', () => {
      const { container } = renderPie({ sliceLabels: true, legend: true });
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['Red', 'Blue', 'Yellow']);
    });

    it('renders the title above the chart when given', () => {
      const { container } = renderPie({ title: 'Pie Chart' });
      const title = container.querySelector('.rds-comp-chart-3d-pie__title');
      expect(title).toHaveTextContent('Pie Chart');
      expect(title?.compareDocumentPosition(container.querySelector('.rds-comp-chart-3d-pie__canvas') as Node)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });

    it('renders no title by default', () => {
      const { container } = renderPie();
      expect(container.querySelector('.rds-comp-chart-3d-pie__title')).not.toBeInTheDocument();
    });

    it('renders no summary paragraph when no description is given', () => {
      const { container } = renderPie();
      expect(container.querySelector('.rds-chart-accessible-alternative__summary')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('exposes the chart area as an image with a default label', () => {
      renderPie();
      expect(screen.getByRole('img', { name: '3D pie chart' })).toBeInTheDocument();
    });

    it('uses a custom aria label', () => {
      renderPie({ ariaLabel: 'Votes by colour' });
      expect(screen.getByRole('img', { name: 'Votes by colour' })).toBeInTheDocument();
    });

    it('renders the data as a hidden table with labels and values', () => {
      const { container } = renderPie();
      const table = container.querySelector('table') as HTMLElement;
      expect(table).toBeInTheDocument();
      expect(table.querySelector('caption')).toHaveTextContent('Chart data');
      expect(table).toHaveTextContent('Votes');
      expect(table).toHaveTextContent('Red');
      expect(table).toHaveTextContent('30');
    });

    it('links the chart to the table through aria-describedby', () => {
      const { container } = renderPie();
      const area = container.querySelector('[role="img"]') as HTMLElement;
      const table = container.querySelector('table') as HTMLElement;
      expect(area.getAttribute('aria-describedby')).toContain(table.id);
    });

    it('shows the description and links it through aria-describedby', () => {
      const { container } = renderPie({ description: 'Yellow wins.' });
      const summary = screen.getByText('Yellow wins.');
      const area = container.querySelector('[role="img"]') as HTMLElement;
      expect(summary).toBeVisible();
      expect(area.getAttribute('aria-describedby')).toContain(summary.id);
    });

    it('has no accessibility violations', async () => {
      const { container } = renderPie({ description: 'Yellow wins.' });
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no accessibility violations when empty', async () => {
      const { container } = renderPie({ data: { datasets: [] } });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('Theme', () => {
    it('uses softer ambient light in light mode', () => {
      renderPie();
      expect(lastScene().children[0].props.intensity).toBe(1.0);
    });

    it('uses brighter ambient light in dark mode', () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      renderPie();
      expect(lastScene().children[0].props.intensity).toBe(1.2);
    });

    it('updates the scene when the theme changes', async () => {
      renderPie();
      expect(lastScene().children[0].props.intensity).toBe(1.0);
      document.documentElement.setAttribute('data-theme', 'dark');
      await waitFor(() => expect(lastScene().children[0].props.intensity).toBe(1.2));
    });
  });

  describe('Updates', () => {
    it('redraws the slices when the data changes', () => {
      const { rerender } = renderPie();
      expect(lastMeshes()).toHaveLength(3);
      rerender(
        <RdsComp3DPieChart
          {...defaultProps}
          data={{ labels: ['A', 'B'], datasets: [{ data: [1, 1] }] }}
        />,
      );
      expect(lastMeshes()).toHaveLength(2);
    });

    it('unmounts cleanly', () => {
      const { unmount } = renderPie();
      expect(() => unmount()).not.toThrow();
    });
  });
});
