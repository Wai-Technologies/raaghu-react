import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiStoppedRun, { type RdsCompAiStoppedRunProps } from './rds-comp-ai-stopped-run';

const setup = (props: Partial<RdsCompAiStoppedRunProps> = {}) =>
  render(<RdsCompAiStoppedRun {...props}>Half an answer</RdsCompAiStoppedRun>);

describe('RdsCompAiStoppedRun', () => {
  it('shows the partial answer and names the group with the reason', () => {
    setup();
    expect(screen.getByRole('group', { name: 'Stopped by you' })).toHaveTextContent('Half an answer');
  });

  it('shows the given reason', () => {
    setup({ reason: 'Length limit reached' });
    expect(screen.getByRole('group', { name: 'Length limit reached' })).toBeInTheDocument();
  });

  it('calls back from Continue and Discard', () => {
    const onContinue = jest.fn();
    const onDiscard = jest.fn();
    setup({ onContinue, onDiscard });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it('shows a button only when its callback is given', () => {
    const { unmount } = setup();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    unmount();
    setup({ onDiscard: jest.fn() });
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Discard' })).toBeInTheDocument();
  });

  it('disables both buttons while continuing', () => {
    setup({ onContinue: jest.fn(), onDiscard: jest.fn(), loading: true });
    expect(screen.getByRole('button', { name: /Continue/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Discard' })).toBeDisabled();
  });

  it('hides the cursor from screen readers and leaves it out without text', () => {
    const { container, unmount } = setup();
    expect(container.querySelector('.rds-comp-ai-stopped-run__cursor')).toHaveAttribute('aria-hidden', 'true');
    unmount();
    const empty = render(<RdsCompAiStoppedRun />);
    expect(empty.container.querySelector('.rds-comp-ai-stopped-run__cursor')).not.toBeInTheDocument();
  });

  it('forwards root props', () => {
    const { container } = setup({ className: 'extra', id: 'root' });
    expect(container.firstChild).toHaveClass('rds-comp-ai-stopped-run', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = setup({ onContinue: jest.fn(), onDiscard: jest.fn() });
    expect(await axe(container)).toHaveNoViolations();
  });
});
