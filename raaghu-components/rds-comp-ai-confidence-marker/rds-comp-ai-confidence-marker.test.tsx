import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiConfidenceMarker from './rds-comp-ai-confidence-marker';

const marker = () => screen.getByText('claim');

const advance = async () => {
  await act(async () => {
    jest.advanceTimersByTime(500);
  });
};

describe('RdsCompAiConfidenceMarker', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([
    ['grounded', 'Based on a source'],
    ['inferred', 'A conclusion'],
    ['uncertain', 'Uncertain'],
  ] as const)('describes a %s claim with its level and reason', (level, label) => {
    const { container } = render(
      <RdsCompAiConfidenceMarker level={level} reason="why">claim</RdsCompAiConfidenceMarker>,
    );
    expect(container.firstChild).toHaveClass(`rds-comp-ai-confidence-marker--${level}`);
    expect(marker()).toHaveAccessibleDescription(new RegExp(`^${label} ?: why$`));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('can be reached with the keyboard', () => {
    render(<RdsCompAiConfidenceMarker level="grounded">claim</RdsCompAiConfidenceMarker>);
    expect(marker()).toHaveAttribute('tabindex', '0');
  });

  it('shows the reason on hover', async () => {
    render(<RdsCompAiConfidenceMarker level="inferred" reason="why">claim</RdsCompAiConfidenceMarker>);
    fireEvent.mouseOver(marker());
    await advance();
    expect(screen.getByRole('tooltip')).toHaveTextContent('A conclusion: why');
  });

  it('shows the reason on focus', async () => {
    render(<RdsCompAiConfidenceMarker level="uncertain" reason="why">claim</RdsCompAiConfidenceMarker>);
    act(() => marker().focus());
    await advance();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Uncertain: why');
  });

  it('shows the reason on tap', async () => {
    render(<RdsCompAiConfidenceMarker level="grounded" reason="why">claim</RdsCompAiConfidenceMarker>);
    fireEvent.touchStart(marker());
    await advance();
    fireEvent.touchEnd(marker());
    expect(screen.getByRole('tooltip')).toHaveTextContent('why');
  });

  it('accepts its own labels', () => {
    render(
      <RdsCompAiConfidenceMarker level="grounded" labels={{ grounded: 'Sourced' }}>claim</RdsCompAiConfidenceMarker>,
    );
    expect(marker()).toHaveAccessibleDescription('Sourced');
  });

  it('forwards root props', () => {
    const { container } = render(
      <RdsCompAiConfidenceMarker level="grounded" className="extra" id="root">claim</RdsCompAiConfidenceMarker>,
    );
    expect(container.firstChild).toHaveClass('rds-comp-ai-confidence-marker', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    jest.useRealTimers();
    const { container } = render(
      <p>
        <RdsCompAiConfidenceMarker level="grounded" reason="why">claim</RdsCompAiConfidenceMarker>
      </p>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
