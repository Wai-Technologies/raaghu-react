import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import '@testing-library/jest-dom';
import RdsCompAiSpecSheet, { type RdsAiSpecRow } from './rds-comp-ai-spec-sheet';

const rows: RdsAiSpecRow[] = [
  { label: 'Battery', value: '625 Wh' },
  { label: 'Price', value: '€3,499', emphasis: true },
];

describe('RdsCompAiSpecSheet', () => {
  it('shows the title, subtitle and rows as a description list', () => {
    const { container } = render(<RdsCompAiSpecSheet title="Trail 500" subtitle="2027 model" rows={rows} />);
    expect(screen.getByRole('heading', { name: 'Trail 500' })).toBeInTheDocument();
    expect(screen.getByText('2027 model')).toBeInTheDocument();
    const dl = container.querySelector('dl');
    expect(dl).toHaveAttribute('aria-label', 'Trail 500');
    expect([...container.querySelectorAll('dt')].map((el) => el.textContent)).toEqual(['Battery', 'Price']);
    expect([...container.querySelectorAll('dd')].map((el) => el.textContent)).toEqual(['625 Wh', '€3,499']);
  });

  it('marks emphasised rows', () => {
    render(<RdsCompAiSpecSheet title="Trail 500" rows={rows} />);
    expect(screen.getByText('€3,499').parentElement).toHaveClass('rds-comp-ai-spec-sheet__row--emphasis');
    expect(screen.getByText('625 Wh').parentElement).not.toHaveClass('rds-comp-ai-spec-sheet__row--emphasis');
  });

  it('shows placeholder rows while loading with no rows', () => {
    const { container } = render(<RdsCompAiSpecSheet title="Trail 500" loading skeletonCount={3} />);
    expect(container.querySelector('dl')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.rds-comp-ai-spec-sheet__loading .rds-comp-ai-spec-sheet__row')).toHaveLength(3);
    expect(screen.getByRole('status')).toHaveTextContent('Loading details');
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
  });

  it('shows one placeholder after the rows while more arrive', () => {
    const { container, rerender } = render(<RdsCompAiSpecSheet title="Trail 500" rows={rows.slice(0, 1)} loading />);
    expect(container.querySelectorAll('.rds-comp-ai-spec-sheet__loading .rds-comp-ai-spec-sheet__row')).toHaveLength(1);
    rerender(<RdsCompAiSpecSheet title="Trail 500" rows={rows} />);
    expect(container.querySelectorAll('dt')).toHaveLength(2);
    expect(container.querySelector('.rds-comp-ai-spec-sheet__loading')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(container.firstChild).not.toHaveAttribute('aria-busy');
  });

  it('uses labels and forwards root props', () => {
    render(<RdsCompAiSpecSheet title="Trail 500" loading labels={{ loading: 'Wird geladen' }} className="extra" data-testid="root" />);
    expect(screen.getByRole('status')).toHaveTextContent('Wird geladen');
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-spec-sheet', 'extra');
  });

  it('has no accessibility violations', async () => {
    const { container, rerender } = render(<RdsCompAiSpecSheet title="Trail 500" subtitle="2027 model" rows={rows} />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<RdsCompAiSpecSheet title="Trail 500" rows={rows.slice(0, 1)} loading />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
