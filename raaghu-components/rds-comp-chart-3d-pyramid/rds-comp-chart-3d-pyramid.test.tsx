import React, { createRef, type ReactElement } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import { renderToString } from 'react-dom/server';
import { Canvas } from '@react-three/fiber';
import RdsComp3DPyramidChart, { type RdsComp3DPyramidProps } from './rds-comp-chart-3d-pyramid';
import { chartPaletteTokens } from '../../raaghu-react-themes/tokens/design-tokens';
import { pyramid3dTokens } from '../../raaghu-react-themes/tokens/pyramid3d-tokens';

jest.mock('./rds-comp-chart-3d-pyramid.scss', () => ({}));

jest.mock('@react-three/fiber', () => ({ Canvas: jest.fn(() => null) }));

jest.mock('three', () => ({}));

const CanvasMock = Canvas as unknown as jest.Mock;

type SceneChild = ReactElement<{
  intensity?: number;
  position?: number[];
  alpha?: number;
  animate?: boolean;
  withLabels?: boolean;
  slice?: unknown;
  children?: ReactElement | ReactElement[];
}>;

type SceneProps = {
  camera: { position: number[]; fov: number };
  dpr: number[];
  gl: { alpha: boolean; antialias: boolean };
  frameloop: string;
  children: (SceneChild | null)[];
};

const lastScene = (): SceneProps => {
  const { calls } = CanvasMock.mock;
  return calls[calls.length - 1][0] as SceneProps;
};

const sceneChild = (name: string) =>
  lastScene().children.find((child) => child && typeof child.type === 'function' && child.type.name === name) ?? null;

const tiltGroup = () => lastScene().children[2] as SceneChild;
const scaleGroup = () => tiltGroup().props.children as SceneChild;

type SliceProps = {
  slice: { index: number; value: number; percent: number; bottom: number; top: number };
  color: string;
  hovered: boolean;
  dimmed: boolean;
  animate: boolean;
  onHover: (value: number | null | ((previous: number | null) => number | null)) => void;
};

const lastMeshes = (): ReactElement<SliceProps>[] =>
  React.Children.toArray(scaleGroup().props.children) as ReactElement<SliceProps>[];

const meshColor = (mesh: ReactElement<SliceProps>) => mesh.props.color;

const defaultProps: RdsComp3DPyramidProps = {
  id: 'pyramid-3d-1',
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

const funnel = {
  labels: ['Website visits', 'Downloads', 'Requested price list', 'Invoice sent', 'Finalized'],
  datasets: [{ label: 'Unique users', data: [15654, 4064, 1987, 976, 846] }],
};

const renderPyramid = (props: Partial<RdsComp3DPyramidProps> = {}) =>
  render(<RdsComp3DPyramidChart {...defaultProps} {...props} />);

const area = (container: HTMLElement) =>
  container.querySelector('.rds-comp-chart-3d-pyramid__canvas') as HTMLElement;

describe('RdsComp3DPyramidChart', () => {
  beforeEach(() => {
    CanvasMock.mockClear();
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
  });

  describe('Basic rendering', () => {
    it('renders without crashing', () => {
      const { container } = renderPyramid();
      expect(container).toBeInTheDocument();
    });

    it('has the correct display name', () => {
      expect(RdsComp3DPyramidChart.displayName).toBe('RdsComp3DPyramidChart');
    });

    it('puts the id and the component class on the root element', () => {
      const { container } = renderPyramid();
      const root = container.firstElementChild as HTMLElement;
      expect(root).toHaveAttribute('id', 'pyramid-3d-1');
      expect(root).toHaveClass('rds-comp-chart-3d-pyramid');
    });

    it('renders the chart area and hidden table inside the root', () => {
      const { container } = renderPyramid();
      const root = container.firstElementChild as HTMLElement;
      expect(root.querySelector('.rds-comp-chart-3d-pyramid__canvas')).toBeInTheDocument();
      expect(root.querySelector('table')).toBeInTheDocument();
    });
  });

  describe('Prop forwarding', () => {
    it('merges a custom className with the component class', () => {
      const { container } = renderPyramid({ className: 'custom-class' });
      const root = container.firstElementChild as HTMLElement;
      expect(root).toHaveClass('rds-comp-chart-3d-pyramid');
      expect(root).toHaveClass('custom-class');
    });

    it('forwards the ref to the root element', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = renderPyramid({ ref });
      expect(ref.current).toBe(container.firstElementChild);
    });

    it('forwards other DOM props to the root element', () => {
      renderPyramid({ 'data-testid': 'pyramid-root' } as Partial<RdsComp3DPyramidProps>);
      expect(screen.getByTestId('pyramid-root')).toHaveAttribute('id', 'pyramid-3d-1');
    });

    it('applies sx styles to the root element', () => {
      const { container } = renderPyramid({ sx: { marginTop: '4px' } });
      expect(container.firstElementChild).toHaveStyle({ marginTop: '4px' });
    });

    it('turns a numeric height and width into px on the chart area', () => {
      const { container } = renderPyramid({ height: 200, width: 300 });
      expect(area(container).style.height).toBe('200px');
      expect(area(container).style.width).toBe('300px');
    });

    it('passes a string height and width through unchanged', () => {
      const { container } = renderPyramid({ height: '50vh', width: '80%' });
      expect(area(container).style.height).toBe('50vh');
      expect(area(container).style.width).toBe('80%');
    });

    it('uses a height alone as the largest height, through a CSS variable', () => {
      const { container } = renderPyramid({ height: 300 });
      expect(area(container).style.height).toBe('');
      expect(area(container).style.getPropertyValue('--rds-comp-chart-3d-pyramid-size')).toBe('300px');
    });

    it('uses a width alone as the width of the chart area', () => {
      const { container } = renderPyramid({ width: 260 });
      expect(area(container).style.width).toBe('260px');
      expect(area(container).style.height).toBe('');
    });

    it.each(['small', 'medium', 'large'] as const)('adds the %s size class to the root element', (size) => {
      const { container } = renderPyramid({ size });
      expect(container.firstElementChild).toHaveClass(`rds-comp-chart-3d-pyramid--${size}`);
    });

    it('adds no size class when size is omitted', () => {
      const { container } = renderPyramid();
      const root = container.firstElementChild as HTMLElement;
      expect(root.className).not.toMatch(/rds-comp-chart-3d-pyramid--(small|medium|large)/);
    });

    it('leaves the desktop width cap to the stylesheet by default', () => {
      const { container } = renderPyramid();
      expect(area(container).style.maxWidth).toBe('');
    });

    it('lifts the desktop width cap when an explicit width is given', () => {
      const { container } = renderPyramid({ width: 1200 });
      expect(area(container).style.width).toBe('1200px');
      expect(area(container).style.maxWidth).toBe('none');
    });

    it('does not set an inline size when height and width are omitted', () => {
      const { container } = renderPyramid();
      expect(area(container).style.height).toBe('');
      expect(area(container).style.width).toBe('');
      expect(area(container).style.getPropertyValue('--rds-comp-chart-3d-pyramid-size')).toBe('');
    });
  });

  describe('Scene', () => {
    it('renders a transparent canvas that draws on demand', () => {
      renderPyramid();
      const scene = lastScene();
      expect(scene.gl).toEqual({ alpha: true, antialias: true });
      expect(scene.dpr).toEqual([
        Number(pyramid3dTokens.dprMin),
        Number(pyramid3dTokens.dprMax),
      ]);
      expect(scene.frameloop).toBe('demand');
    });

    it('looks from far away through a narrow lens, so perspective stays weak', () => {
      renderPyramid();
      const { camera } = lastScene();
      expect(camera.position).toEqual([0, 0, 16]);
      expect(camera.fov).toBe(10);
    });

    it('adds an ambient light, a directional light and the pyramid groups', () => {
      renderPyramid();
      const [ambient, directional, tilt] = lastScene().children as SceneChild[];
      expect(ambient.type).toBe('ambientLight');
      expect(directional.type).toBe('directionalLight');
      expect(directional.props.position).toEqual([
        Number(pyramid3dTokens.lightKeyX),
        Number(pyramid3dTokens.lightKeyY),
        Number(pyramid3dTokens.lightKeyZ),
      ]);
      expect(tilt.type).toBe('group');
      expect(scaleGroup().type).toBe('group');
    });

    it('draws one slice per positive value', () => {
      renderPyramid();
      expect(lastMeshes()).toHaveLength(3);
    });

    it('stacks the slices from the first value at the bottom to the last at the apex', () => {
      renderPyramid();
      const slices = lastMeshes().map((mesh) => mesh.props.slice);
      expect(slices.map((slice) => slice.index)).toEqual([0, 1, 2]);
      expect(slices[0].bottom).toBe(0);
      expect(slices[2].top).toBe(1);
      slices.slice(1).forEach((slice, i) => expect(slice.bottom).toBe(slices[i].top));
    });

    it('makes each slice as tall as its share of the total, lifting thin slices to the minimum', () => {
      renderPyramid({ data: funnel });
      const slices = lastMeshes().map((mesh) => mesh.props.slice);
      const minimum = Number(pyramid3dTokens.minSliceShare);
      expect(slices[0].top - slices[0].bottom).toBeCloseTo(0.6033593670757683, 10);
      expect(slices[1].top - slices[1].bottom).toBeCloseTo(0.1566, 3);
      expect(slices[4].top - slices[4].bottom).toBeCloseTo(minimum, 10);
    });

    it('skips zero, negative and non-finite values but keeps colours aligned to the data', () => {
      renderPyramid({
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
      expect(meshes.map((mesh) => mesh.props.slice.index)).toEqual([0, 4]);
    });

    it('uses the dataset colours when they are given', () => {
      renderPyramid();
      expect(lastMeshes().map(meshColor)).toEqual(['#ff0000', '#0000ff', '#ffff00']);
    });

    it('falls back to the series palette when no colours are given', () => {
      renderPyramid({ data: { labels: ['A', 'B'], datasets: [{ data: [1, 2] }] } });
      const colors = lastMeshes().map(meshColor);
      expect(colors[0]).toBe(chartPaletteTokens.series[1]);
      expect(colors[1]).toBe(chartPaletteTokens.series[2]);
    });

    it('resolves var() slice colours from the document tokens', () => {
      document.documentElement.style.setProperty('--rds-test-slice', '#abcdef');
      renderPyramid({
        data: { labels: ['A'], datasets: [{ data: [1], backgroundColor: ['var(--rds-test-slice)'] }] },
      });
      expect(lastMeshes().map(meshColor)).toEqual(['#abcdef']);
      document.documentElement.style.removeProperty('--rds-test-slice');
    });

    it('resolves series var() colours before theme tokens are injected', () => {
      renderPyramid({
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
      expect(lastMeshes().map(meshColor)).toEqual([
        chartPaletteTokens.series[2],
        chartPaletteTokens.series[6],
      ]);
    });

    it('draws a single value as a whole cone', () => {
      renderPyramid({ data: { labels: ['Only'], datasets: [{ data: [5] }] } });
      expect(lastMeshes()).toHaveLength(1);
      expect(lastMeshes()[0].props.slice.bottom).toBe(0);
      expect(lastMeshes()[0].props.slice.top).toBe(1);
    });

    it('tilts the pyramid by 10 degrees by default, like Highcharts', () => {
      renderPyramid();
      expect(sceneChild('PyramidLayout')?.props.alpha).toBe(10);
    });

    it('tilts the pyramid by options.alpha degrees', () => {
      renderPyramid({ options: { alpha: 35 } });
      expect(sceneChild('PyramidLayout')?.props.alpha).toBe(35);
    });

    it('accepts a side-on view of 0 degrees', () => {
      renderPyramid({ options: { alpha: 0 } });
      expect(sceneChild('PyramidLayout')?.props.alpha).toBe(0);
    });

    it('keeps the tilt between 0 and 90 degrees', () => {
      renderPyramid({ options: { alpha: -20 } });
      expect(sceneChild('PyramidLayout')?.props.alpha).toBe(0);
      renderPyramid({ options: { alpha: 200 } });
      expect(sceneChild('PyramidLayout')?.props.alpha).toBe(90);
    });

    it('draws no projector for slice labels unless they are asked for', () => {
      renderPyramid();
      expect(sceneChild('SliceLabelsProjector')).toBeNull();
      expect(sceneChild('PyramidLayout')?.props.withLabels).toBe(false);
    });

    it('draws a projector for slice labels, and fits the pyramid to them, when they are asked for', () => {
      renderPyramid({ sliceLabels: true });
      expect(sceneChild('SliceLabelsProjector')).not.toBeNull();
      expect(sceneChild('PyramidLayout')?.props.withLabels).toBe(true);
      expect(sceneChild('SliceTooltipAnchor')?.props.withLabels).toBe(true);
    });
  });

  describe('Empty data', () => {
    it('does not render the canvas when the dataset is empty', () => {
      renderPyramid({ data: { labels: [], datasets: [{ data: [] }] } });
      expect(CanvasMock).not.toHaveBeenCalled();
    });

    it('does not render the canvas when there are no datasets', () => {
      renderPyramid({ data: { datasets: [] } });
      expect(CanvasMock).not.toHaveBeenCalled();
    });

    it('does not render the canvas when every value is zero or negative', () => {
      renderPyramid({ data: { labels: ['A', 'B'], datasets: [{ data: [0, -3] }] } });
      expect(CanvasMock).not.toHaveBeenCalled();
    });

    it('still renders the chart area and the label when empty', () => {
      const { container } = renderPyramid({ data: { datasets: [] } });
      expect(container.querySelector('[role="img"]')).toHaveAttribute('aria-label', '3D pyramid chart');
    });

    it('renders no legend, labels or table when empty', () => {
      const { container } = renderPyramid({ data: { datasets: [] }, sliceLabels: true });
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__legend')).not.toBeInTheDocument();
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__slice-labels')).not.toBeInTheDocument();
      expect(container.querySelector('table')).not.toBeInTheDocument();
    });
  });

  describe('Subtitle', () => {
    it('shows the subtitle under the title', () => {
      const { container } = renderPyramid({ title: 'Pyramid', subtitle: 'Source: Wikipedia' });
      const title = container.querySelector('.rds-comp-chart-3d-pyramid__title') as HTMLElement;
      const subtitle = container.querySelector('.rds-comp-chart-3d-pyramid__subtitle') as HTMLElement;
      expect(subtitle).toHaveTextContent('Source: Wikipedia');
      expect(title).toHaveClass('rds-comp-chart-3d-pyramid__title--with-subtitle');
      expect(title.compareDocumentPosition(subtitle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('renders a link passed as the subtitle', () => {
      renderPyramid({ subtitle: <a href="https://example.com">Source</a> });
      expect(screen.getByRole('link', { name: 'Source' })).toHaveAttribute('href', 'https://example.com');
    });

    it('has no subtitle by default', () => {
      const { container } = renderPyramid({ title: 'Pyramid' });
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__subtitle')).not.toBeInTheDocument();
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__title')).not.toHaveClass(
        'rds-comp-chart-3d-pyramid__title--with-subtitle',
      );
    });
  });

  describe('Hover', () => {
    const tooltipOf = (container: HTMLElement) =>
      container.querySelector('.rds-comp-chart-3d-pyramid__tooltip') as HTMLElement;

    it('hides the tooltip until a slice is hovered', () => {
      const { container } = renderPyramid();
      expect(tooltipOf(container)).toHaveAttribute('hidden');
    });

    it('starts the tooltip on the right, and keeps it out of assistive technology', () => {
      const { container } = renderPyramid();
      expect(tooltipOf(container)).toHaveAttribute('data-side', 'right');
      expect(tooltipOf(container)).toHaveAttribute('aria-hidden', 'true');
    });

    it('shows the slice name, the series name, the value and the share', () => {
      const { container } = renderPyramid();
      act(() => lastMeshes()[2].props.onHover(2));
      expect(tooltipOf(container)).not.toHaveAttribute('hidden');
      expect(tooltipOf(container)).toHaveTextContent('Yellow');
      expect(tooltipOf(container)).toHaveTextContent('Votes: 30 (50.0%)');
    });

    it('formats big values with thousands separators by default', () => {
      const { container } = renderPyramid({ data: funnel });
      act(() => lastMeshes()[0].props.onHover(0));
      expect(tooltipOf(container)).toHaveTextContent('Unique users: 15,654 (66.5%)');
    });

    it('formats the value with formatValue', () => {
      const { container } = renderPyramid({ formatValue: (value) => `$${value}k` });
      act(() => lastMeshes()[1].props.onHover(1));
      expect(tooltipOf(container)).toHaveTextContent('Votes: $20k (33.3%)');
    });

    it('colours the tooltip swatch with the hovered slice colour', () => {
      const { container } = renderPyramid();
      act(() => lastMeshes()[0].props.onHover(0));
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__tooltip-swatch')).toHaveStyle({
        backgroundColor: '#ff0000',
      });
    });

    it('omits the series name when the dataset has no label', () => {
      const { container } = renderPyramid({ data: { labels: ['A', 'B'], datasets: [{ data: [1, 3] }] } });
      act(() => lastMeshes()[1].props.onHover(1));
      expect(tooltipOf(container).textContent).toBe('B3 (75.0%)');
    });

    it('names a slice without a label "Slice N"', () => {
      const { container } = renderPyramid({ data: { datasets: [{ data: [1, 3] }] } });
      act(() => lastMeshes()[0].props.onHover(0));
      expect(tooltipOf(container)).toHaveTextContent('Slice 1');
    });

    it('keeps the slice index when earlier values are skipped', () => {
      const { container } = renderPyramid({
        data: { labels: ['A', 'B', 'C'], datasets: [{ data: [0, 10, 30] }] },
      });
      act(() => lastMeshes()[0].props.onHover(1));
      expect(tooltipOf(container)).toHaveTextContent('B');
      expect(tooltipOf(container)).toHaveTextContent('10 (25.0%)');
    });

    it('marks the hovered slice and dims the others', () => {
      renderPyramid();
      act(() => lastMeshes()[0].props.onHover(0));
      const [first, second, third] = lastMeshes();
      expect(first.props.hovered).toBe(true);
      expect(first.props.dimmed).toBe(false);
      expect(second.props.hovered).toBe(false);
      expect(second.props.dimmed).toBe(true);
      expect(third.props.dimmed).toBe(true);
    });

    it('tells the tooltip anchor which slice is hovered', () => {
      renderPyramid();
      expect(sceneChild('SliceTooltipAnchor')?.props.slice).toBeUndefined();
      act(() => lastMeshes()[1].props.onHover(1));
      expect((sceneChild('SliceTooltipAnchor')?.props.slice as { index: number }).index).toBe(1);
    });

    it('restores every slice and hides the tooltip when hover ends', () => {
      const { container } = renderPyramid();
      act(() => lastMeshes()[0].props.onHover(0));
      act(() => lastMeshes()[0].props.onHover(null));
      expect(tooltipOf(container)).toHaveAttribute('hidden');
      expect(lastMeshes().some((mesh) => mesh.props.dimmed)).toBe(false);
    });

    it('reuses the slice shapes when only the hover changes', () => {
      renderPyramid();
      const before = lastMeshes().map((mesh) => mesh.props.slice);
      act(() => lastMeshes()[1].props.onHover(1));
      act(() => lastMeshes()[1].props.onHover(null));
      const after = lastMeshes().map((mesh) => mesh.props.slice);
      expect(after).toHaveLength(3);
      after.forEach((slice, index) => expect(slice).toBe(before[index]));
    });

    it('clears hover when the pointer leaves the chart', () => {
      const { container } = renderPyramid();
      act(() => lastMeshes()[0].props.onHover(0));
      fireEvent.pointerLeave(container.querySelector('[role="img"]') as HTMLElement);
      expect(tooltipOf(container)).toHaveAttribute('hidden');
    });

    it('shows a pointer cursor over the chart only while a slice is hovered', () => {
      const { container } = renderPyramid();
      expect(area(container)).not.toHaveClass('rds-comp-chart-3d-pyramid__canvas--pointer');
      act(() => lastMeshes()[0].props.onHover(0));
      expect(area(container)).toHaveClass('rds-comp-chart-3d-pyramid__canvas--pointer');
    });
  });

  describe('Intro animation', () => {
    it('renders the canvas on demand so it only draws while the intro runs', () => {
      renderPyramid();
      expect(lastScene()).toHaveProperty('frameloop', 'demand');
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

    afterEach(() => {
      if (originalMatchMedia) window.matchMedia = originalMatchMedia;
      else delete (window as Partial<Window>).matchMedia;
    });

    it('grows the pyramid in and animates the slices when reduced motion is not requested', () => {
      mockReducedMotion(false);
      renderPyramid();
      expect(sceneChild('PyramidLayout')?.props.animate).toBe(true);
      expect(lastMeshes()[0].props.animate).toBe(true);
    });

    it('renders on the server, where there is no window', () => {
      const windowSpy = jest.spyOn(globalThis, 'window', 'get').mockReturnValue(undefined as never);
      try {
        expect(() => renderToString(<RdsComp3DPyramidChart {...defaultProps} />)).not.toThrow();
      } finally {
        windowSpy.mockRestore();
      }
    });

    it('draws the final pyramid straight away when reduced motion is requested', () => {
      mockReducedMotion(true);
      renderPyramid();
      expect(sceneChild('PyramidLayout')?.props.animate).toBe(false);
      expect(lastMeshes().every((mesh) => mesh.props.animate === false)).toBe(true);
    });
  });

  describe('Legend and title', () => {
    const legendItems = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.rds-comp-chart-3d-pyramid__legend-item'));

    it('lists every label in the legend by default', () => {
      const { container } = renderPyramid();
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['Red', 'Blue', 'Yellow']);
    });

    it('leaves out slices that are not drawn', () => {
      const { container } = renderPyramid({
        data: { labels: ['A', 'B', 'C'], datasets: [{ data: [10, 0, 30] }] },
      });
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['A', 'C']);
    });

    it('falls back to "Slice N" when labels are missing', () => {
      const { container } = renderPyramid({ data: { datasets: [{ data: [1, 2] }] } });
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['Slice 1', 'Slice 2']);
    });

    it('paints each swatch with the slice colour and hides it from assistive technology', () => {
      const { container } = renderPyramid();
      const swatches = container.querySelectorAll('.rds-comp-chart-3d-pyramid__swatch');
      expect(swatches).toHaveLength(3);
      expect(swatches[0]).toHaveStyle({ backgroundColor: '#ff0000' });
      expect(swatches[0]).toHaveAttribute('aria-hidden', 'true');
    });

    it('renders the legend above the chart', () => {
      const { container } = renderPyramid();
      const legend = container.querySelector('.rds-comp-chart-3d-pyramid__legend') as Node;
      expect(legend.compareDocumentPosition(area(container)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('hides the legend when legend is false', () => {
      const { container } = renderPyramid({ legend: false });
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__legend')).not.toBeInTheDocument();
    });

    it('shows no labels on the chart by default', () => {
      const { container } = renderPyramid();
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__slice-labels')).not.toBeInTheDocument();
    });

    it('puts one label on the chart per slice, with the name and the value', () => {
      const { container } = renderPyramid({ sliceLabels: true });
      const labels = Array.from(container.querySelectorAll('.rds-comp-chart-3d-pyramid__slice-label'));
      expect(labels.map((label) => label.textContent)).toEqual(['Red (10)', 'Blue (20)', 'Yellow (30)']);
    });

    it('labels the Highcharts demo data like Highcharts does', () => {
      const { container } = renderPyramid({ data: funnel, sliceLabels: true });
      const labels = Array.from(container.querySelectorAll('.rds-comp-chart-3d-pyramid__slice-label'));
      expect(labels.map((label) => label.textContent)).toEqual([
        'Website visits (15,654)',
        'Downloads (4,064)',
        'Requested price list (1,987)',
        'Invoice sent (976)',
        'Finalized (846)',
      ]);
    });

    it('formats the label values with formatValue', () => {
      const { container } = renderPyramid({ sliceLabels: true, formatValue: (value) => `${value}%` });
      const labels = Array.from(container.querySelectorAll('.rds-comp-chart-3d-pyramid__slice-label'));
      expect(labels.map((label) => label.textContent)).toEqual(['Red (10%)', 'Blue (20%)', 'Yellow (30%)']);
    });

    it('draws a leader and a stub, in the slice colour, for each label', () => {
      const { container } = renderPyramid({ sliceLabels: true });
      const leaders = container.querySelectorAll('.rds-comp-chart-3d-pyramid__slice-leader');
      const stubs = container.querySelectorAll('.rds-comp-chart-3d-pyramid__slice-stub');
      expect(leaders).toHaveLength(3);
      expect(stubs).toHaveLength(3);
      expect(leaders[1]).toHaveStyle({ backgroundColor: '#0000ff' });
      expect(stubs[2]).toHaveStyle({ backgroundColor: '#ffff00' });
    });

    it('hides the slice labels from assistive technology', () => {
      const { container } = renderPyramid({ sliceLabels: true });
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__slice-labels')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    });

    it('keeps the colour list when labels are also on the chart', () => {
      const { container } = renderPyramid({ sliceLabels: true, legend: true });
      expect(legendItems(container).map((item) => item.textContent)).toEqual(['Red', 'Blue', 'Yellow']);
    });

    it('renders the title above the chart when given', () => {
      const { container } = renderPyramid({ title: 'Pyramid Chart' });
      const title = container.querySelector('.rds-comp-chart-3d-pyramid__title');
      expect(title).toHaveTextContent('Pyramid Chart');
      expect(title?.compareDocumentPosition(area(container))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('renders no title by default', () => {
      const { container } = renderPyramid();
      expect(container.querySelector('.rds-comp-chart-3d-pyramid__title')).not.toBeInTheDocument();
    });

    it('renders no summary paragraph when no description is given', () => {
      const { container } = renderPyramid();
      expect(container.querySelector('.rds-chart-accessible-alternative__summary')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('exposes the chart area as an image with a default label', () => {
      renderPyramid();
      expect(screen.getByRole('img', { name: '3D pyramid chart' })).toBeInTheDocument();
    });

    it('uses a custom aria label', () => {
      renderPyramid({ ariaLabel: 'Funnel by stage' });
      expect(screen.getByRole('img', { name: 'Funnel by stage' })).toBeInTheDocument();
    });

    it('renders the data as a hidden table with labels and values', () => {
      const { container } = renderPyramid();
      const table = container.querySelector('table') as HTMLElement;
      expect(table).toBeInTheDocument();
      expect(table.querySelector('caption')).toHaveTextContent('Chart data');
      expect(table).toHaveTextContent('Votes');
      expect(table).toHaveTextContent('Red');
      expect(table).toHaveTextContent('30');
    });

    it('links the chart to the table through aria-describedby', () => {
      const { container } = renderPyramid();
      const table = container.querySelector('table') as HTMLElement;
      expect(container.querySelector('[role="img"]')?.getAttribute('aria-describedby')).toContain(table.id);
    });

    it('shows the description and links it through aria-describedby', () => {
      const { container } = renderPyramid({ description: 'Most users never finish.' });
      const summary = screen.getByText('Most users never finish.');
      expect(summary).toBeVisible();
      expect(container.querySelector('[role="img"]')?.getAttribute('aria-describedby')).toContain(summary.id);
    });

    it('has no accessibility violations', async () => {
      const { container } = renderPyramid({ description: 'Most users never finish.' });
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no accessibility violations with labels on the chart and a title', async () => {
      const { container } = renderPyramid({ sliceLabels: true, title: 'Pyramid', subtitle: 'Source' });
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no accessibility violations when empty', async () => {
      const { container } = renderPyramid({ data: { datasets: [] } });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('Theme', () => {
    const ambient = () => (lastScene().children[0] as SceneChild).props.intensity;

    it('uses softer ambient light in light mode', () => {
      renderPyramid();
      expect(ambient()).toBe(1.0);
    });

    it('uses brighter ambient light in dark mode', () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      renderPyramid();
      expect(ambient()).toBe(1.2);
    });

    it('lights the pyramid from the front with a stronger key light in both modes', () => {
      renderPyramid();
      expect((lastScene().children[1] as SceneChild).props.intensity).toBe(2.2);
    });

    it('updates the scene when the theme changes', async () => {
      renderPyramid();
      expect(ambient()).toBe(1.0);
      document.documentElement.setAttribute('data-theme', 'dark');
      await waitFor(() => expect(ambient()).toBe(1.2));
    });
  });

  describe('Updates', () => {
    it('redraws the slices when the data changes', () => {
      const { rerender } = renderPyramid();
      expect(lastMeshes()).toHaveLength(3);
      rerender(
        <RdsComp3DPyramidChart {...defaultProps} data={{ labels: ['A', 'B'], datasets: [{ data: [1, 1] }] }} />,
      );
      expect(lastMeshes()).toHaveLength(2);
    });

    it('retilts when alpha changes', () => {
      const { rerender } = renderPyramid({ options: { alpha: 10 } });
      rerender(<RdsComp3DPyramidChart {...defaultProps} options={{ alpha: 50 }} />);
      expect(sceneChild('PyramidLayout')?.props.alpha).toBe(50);
    });

    it('adds the slice labels when sliceLabels turns on', () => {
      const { container, rerender } = renderPyramid();
      rerender(<RdsComp3DPyramidChart {...defaultProps} sliceLabels />);
      expect(container.querySelectorAll('.rds-comp-chart-3d-pyramid__slice-label')).toHaveLength(3);
    });

    it('drops the canvas when the data becomes empty', () => {
      const { container, rerender } = renderPyramid();
      CanvasMock.mockClear();
      rerender(<RdsComp3DPyramidChart {...defaultProps} data={{ datasets: [] }} />);
      expect(CanvasMock).not.toHaveBeenCalled();
      expect(container.querySelector('[role="img"]')).toBeInTheDocument();
    });

    it('unmounts cleanly', () => {
      const { unmount } = renderPyramid();
      expect(() => unmount()).not.toThrow();
    });
  });
});
