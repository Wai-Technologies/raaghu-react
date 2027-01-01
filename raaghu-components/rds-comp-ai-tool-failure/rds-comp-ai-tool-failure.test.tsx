import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiToolCall from '../rds-comp-ai-tool-call/rds-comp-ai-tool-call';
import RdsCompAiToolFailure from './rds-comp-ai-tool-failure';

const props = { name: 'fetch', target: '/v1/issues', error: 'ETIMEDOUT', onRetry: () => {} };
const retry = () => screen.getByRole('button', { name: 'Retry fetch' });

describe('RdsCompAiToolFailure', () => {
  it('shows the tool, target, attempt and announced error', () => {
    render(<RdsCompAiToolFailure {...props} attempt={2} maxAttempts={3} />);
    expect(screen.getByRole('group', { name: 'fetch' })).toHaveTextContent('/v1/issues');
    expect(screen.getByRole('img', { name: 'Attempt 2 of 3' })).toHaveTextContent('2/3');
    expect(screen.getByRole('alert')).toHaveTextContent('ETIMEDOUT');
    expect(screen.getByRole('group', { name: 'Error' })).toHaveAttribute('tabindex', '0');
  });

  it('announces the error again on a new attempt', () => {
    const { rerender } = render(<RdsCompAiToolFailure {...props} attempt={1} maxAttempts={3} />);
    const first = screen.getByRole('alert');
    rerender(<RdsCompAiToolFailure {...props} attempt={2} maxAttempts={3} />);
    expect(screen.getByRole('alert')).not.toBe(first);
  });

  it('calls the callbacks', () => {
    const onRetry = jest.fn();
    const onSkip = jest.fn();
    render(<RdsCompAiToolFailure {...props} onRetry={onRetry} onSkip={onSkip} />);
    fireEvent.click(retry());
    fireEvent.click(screen.getByRole('button', { name: 'Skip fetch' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('disables both buttons while retrying and gives focus back', () => {
    const { rerender } = render(<RdsCompAiToolFailure {...props} onSkip={() => {}} />);
    retry().focus();
    fireEvent.click(retry());
    rerender(<RdsCompAiToolFailure {...props} onSkip={() => {}} retrying />);
    expect(retry()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Skip fetch' })).toBeDisabled();
    (document.activeElement as HTMLElement).blur();
    rerender(<RdsCompAiToolFailure {...props} onSkip={() => {}} />);
    expect(retry()).toHaveFocus();
  });

  it('disables Retry after the last attempt', () => {
    render(<RdsCompAiToolFailure {...props} attempt={3} maxAttempts={3} />);
    expect(retry()).toBeDisabled();
  });

  it('leaves out Skip without a callback', () => {
    render(<RdsCompAiToolFailure {...props} />);
    expect(screen.queryByRole('button', { name: 'Skip fetch' })).not.toBeInTheDocument();
  });

  it('can be the failed state of the tool call', () => {
    render(
      <RdsCompAiToolCall name="fetch" status="error" errorText="plain" failure={<RdsCompAiToolFailure {...props} />} />,
    );
    expect(retry()).toBeInTheDocument();
    expect(screen.queryByText('plain')).not.toBeInTheDocument();
  });

  it('forwards root props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<RdsCompAiToolFailure {...props} ref={ref} className="extra" id="root" />);
    expect(ref.current).toBe(container.firstChild);
    expect(container.firstChild).toHaveClass('rds-comp-ai-tool-failure', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiToolFailure {...props} attempt={1} maxAttempts={3} onSkip={() => {}} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
