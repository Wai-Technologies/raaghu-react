import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import { useState } from 'react';
import RdsCompAiApprovalCard, {
  type RdsAiApprovalStatus,
  type RdsCompAiApprovalCardProps,
} from './rds-comp-ai-approval-card';

const setup = (props: Partial<RdsCompAiApprovalCardProps> = {}) =>
  render(<RdsCompAiApprovalCard title="Send email?" onAllowOnce={jest.fn()} onDeny={jest.fn()} {...props} />);

const button = (name: string) => screen.getByRole('button', { name });

describe('RdsCompAiApprovalCard', () => {
  it('is named by its title and shows the command and details', () => {
    setup({ subtitle: 'Mail', command: 'send --all', details: [{ label: 'To', value: 'team' }] });
    expect(screen.getByRole('group', { name: 'Send email?' })).toHaveTextContent('Mail');
    expect(screen.getByRole('group', { name: 'Command' })).toHaveTextContent('send --all');
    expect(screen.getByRole('term')).toHaveTextContent('To');
    expect(screen.getByRole('definition')).toHaveTextContent('team');
  });

  it('calls the handler for each decision, with custom labels', () => {
    const handlers = { onAllowOnce: jest.fn(), onAlwaysAllow: jest.fn(), onDeny: jest.fn() };
    setup({ ...handlers, labels: { deny: 'No' } });
    ['Allow once', 'Always allow', 'No'].forEach((name) => fireEvent.click(button(name)));
    Object.values(handlers).forEach((handler) => expect(handler).toHaveBeenCalledTimes(1));
  });

  it('shows "Always allow" only when it has a handler', () => {
    setup();
    expect(screen.queryByRole('button', { name: 'Always allow' })).not.toBeInTheDocument();
  });

  it('blocks a second click until an async decision finishes', async () => {
    let finish = () => {};
    const onAllowOnce = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const onDeny = jest.fn();
    setup({ onAllowOnce, onDeny });
    const allow = button('Allow once');
    fireEvent.click(allow);
    fireEvent.click(allow);
    fireEvent.click(button('Deny'));
    expect(onAllowOnce).toHaveBeenCalledTimes(1);
    expect(onDeny).not.toHaveBeenCalled();
    await act(async () => finish());
    expect(button('Deny')).toBeEnabled();
  });

  it.each([
    ['running', 'Running'],
    ['done', 'Done'],
    ['denied', 'Denied'],
  ] as const)('replaces the buttons with a message when %s', (status, message) => {
    setup({ status });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(message);
  });

  it('moves focus to the status message after a decision', () => {
    const Controlled = () => {
      const [status, setStatus] = useState<RdsAiApprovalStatus>('request');
      return (
        <RdsCompAiApprovalCard title="Send?" status={status} onAllowOnce={() => setStatus('done')} onDeny={jest.fn()} />
      );
    };
    render(<Controlled />);
    button('Allow once').focus();
    fireEvent.click(button('Allow once'));
    expect(screen.getByRole('status')).toHaveFocus();
  });

  it('forwards root props and marks the destructive variant', () => {
    setup({ variant: 'destructive', className: 'extra', id: 'root' });
    const card = screen.getByRole('group', { name: 'Send email?' });
    expect(card).toHaveClass('extra', 'rds-comp-ai-approval-card--destructive');
    expect(card).toHaveAttribute('id', 'root');
  });

  it.each(['request', 'done'] as const)('has no accessibility violations when %s', async (status) => {
    const { container } = setup({ status, command: 'ls', details: [{ label: 'To', value: 'team' }] });
    expect(await axe(container)).toHaveNoViolations();
  });
});
