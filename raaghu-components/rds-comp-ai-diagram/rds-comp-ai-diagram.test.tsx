import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiDiagram from './rds-comp-ai-diagram';

const B = 'rds-comp-ai-diagram';
const level = () => screen.getByRole('status');

describe('RdsCompAiDiagram', () => {
  it('shows the title, the diagram and a described region', () => {
    render(
      <RdsCompAiDiagram title="Order flow" description="A request is validated.">
        <svg data-testid="chart" />
      </RdsCompAiDiagram>,
    );
    expect(screen.getByText('Order flow')).toBeInTheDocument();
    const region = screen.getByRole('region', { name: 'Order flow' });
    expect(region).toHaveAccessibleDescription('A request is validated.');
    expect(region).toContainElement(screen.getByTestId('chart'));
    expect(level()).toHaveTextContent('100%');
  });

  it('zooms in, out and back within the limits', () => {
    const onZoomChange = jest.fn();
    render(<RdsCompAiDiagram minZoom={0.5} maxZoom={1.5} zoomStep={0.5} onZoomChange={onZoomChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(level()).toHaveTextContent('150%');
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(level()).toHaveTextContent('50%');
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom' }));
    expect(level()).toHaveTextContent('100%');
    expect(onZoomChange.mock.calls.map(([zoom]) => zoom)).toEqual([1.5, 1, 0.5, 1]);
  });

  it('zooms with the keyboard when the diagram has focus', () => {
    render(<RdsCompAiDiagram title="Flow" defaultZoom={1.25} />);
    const region = screen.getByRole('region', { name: 'Flow' });
    expect(region).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(region, { key: '+' });
    expect(level()).toHaveTextContent('150%');
    fireEvent.keyDown(region, { key: '-' });
    fireEvent.keyDown(region, { key: '-' });
    expect(level()).toHaveTextContent('100%');
    fireEvent.keyDown(region, { key: '0' });
    expect(level()).toHaveTextContent('125%');
  });

  it('keeps the starting zoom inside the limits', () => {
    render(<RdsCompAiDiagram defaultZoom={10} maxZoom={2} />);
    expect(level()).toHaveTextContent('200%');
  });

  it('moves a large diagram by dragging', () => {
    render(<RdsCompAiDiagram title="Flow" />);
    const region = screen.getByRole('region', { name: 'Flow' });
    fireEvent.pointerDown(region, { clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(region, { clientX: 60, clientY: 70, pointerId: 1 });
    expect(region.scrollLeft).toBe(40);
    expect(region.scrollTop).toBe(30);
    fireEvent.pointerUp(region, { pointerId: 1 });
    fireEvent.pointerMove(region, { clientX: 0, clientY: 0, pointerId: 1 });
    expect(region.scrollLeft).toBe(40);
  });

  it('opens and closes full screen, showing the diagram in one place', () => {
    render(
      <RdsCompAiDiagram title="Order flow">
        <svg data-testid="chart" />
      </RdsCompAiDiagram>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByTestId('chart')).toBeInTheDocument();
    expect(screen.getAllByTestId('chart')).toHaveLength(1);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Exit full screen' }));
    expect(screen.getAllByTestId('chart')).toHaveLength(1);
  });

  it('hides the controls with controls={false}', () => {
    render(<RdsCompAiDiagram title="Flow" controls={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Flow')).toBeInTheDocument();
  });

  it('uses custom labels and forwards root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(<RdsCompAiDiagram labels={{ zoomIn: 'Vergrößern', diagram: 'Diagramm' }} className="extra" data-testid="root" ref={ref} />);
    expect(screen.getByRole('button', { name: 'Vergrößern' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Diagramm' })).toBeInTheDocument();
    expect(screen.getByTestId('root')).toHaveClass(B, 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiDiagram title="Order flow" description="A request is validated.">
        <svg aria-hidden="true" />
      </RdsCompAiDiagram>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
