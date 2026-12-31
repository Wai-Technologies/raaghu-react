import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiReasoningEffort, { type RdsCompAiReasoningEffortProps } from './rds-comp-ai-reasoning-effort';

const LEVELS = [
  { value: 'low', label: 'Low', budget: 2000 },
  { value: 'medium', label: 'Medium', budget: 8000 },
];

const setup = (props: Partial<RdsCompAiReasoningEffortProps> = {}) =>
  render(<RdsCompAiReasoningEffort levels={LEVELS} onChange={jest.fn()} {...props} />);

const level = (name: string) => screen.getByRole('button', { name });
const bar = () => screen.getByRole('progressbar', { name: 'Reasoning budget used' });

describe('RdsCompAiReasoningEffort', () => {
  it('marks the active level and shows its budget', () => {
    const { container } = setup({ value: 'medium', spent: 2000 });
    expect(level('Medium')).toHaveAttribute('aria-pressed', 'true');
    expect(level('Low')).toHaveAttribute('aria-pressed', 'false');
    expect(container).toHaveTextContent('2,000 / 8,000');
    expect(bar()).toHaveAttribute('aria-valuenow', '25');
    expect(bar()).toHaveAttribute('aria-valuetext', '2,000 of 8,000');
  });

  it('keeps the bar at 100% when more than the budget is spent', () => {
    setup({ spent: 5000 });
    expect(bar()).toHaveAttribute('aria-valuenow', '100');
    expect(bar()).toHaveAttribute('aria-valuetext', '5,000 of 2,000');
  });

  it('selects a level and calls back', () => {
    const onChange = jest.fn();
    setup({ onChange });
    fireEvent.click(level('Medium'));
    expect(onChange).toHaveBeenCalledWith('medium');
    expect(level('Medium')).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps one level active when it is clicked again', () => {
    const onChange = jest.fn();
    setup({ onChange });
    fireEvent.click(level('Low'));
    expect(onChange).not.toHaveBeenCalled();
    expect(level('Low')).toHaveAttribute('aria-pressed', 'true');
  });

  it('is read-only without a callback', () => {
    setup({ onChange: undefined, defaultValue: 'low' });
    fireEvent.click(level('Medium'));
    expect(level('Low')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: 'Reasoning effort' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('disables every level', () => {
    setup({ disabled: true });
    expect(level('Low')).toBeDisabled();
    expect(level('Medium')).toBeDisabled();
  });

  it('renders nothing without levels', () => {
    const { container } = setup({ levels: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it('forwards root props', () => {
    const { container } = setup({ className: 'extra', id: 'root' });
    expect(container.firstChild).toHaveClass('rds-comp-ai-reasoning-effort', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = setup({ spent: 500 });
    expect(await axe(container)).toHaveNoViolations();
  });
});
