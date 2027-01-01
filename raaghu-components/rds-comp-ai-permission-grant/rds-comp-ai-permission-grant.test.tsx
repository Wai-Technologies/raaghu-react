import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiPermissionGrant from './rds-comp-ai-permission-grant';

const props = {
  title: 'Filesystem access',
  requester: 'filesystem-mcp',
  grants: ['Read files', 'No network access'],
  onDeny: () => {},
  onAllowSession: () => {},
  onAllowAlways: () => {},
};
const button = (name: string) => screen.getByRole('button', { name });

describe('RdsCompAiPermissionGrant', () => {
  it('names the card and lists what is granted', () => {
    render(<RdsCompAiPermissionGrant {...props} />);
    expect(screen.getByRole('group', { name: 'Filesystem access' })).toHaveTextContent('Requested by filesystem-mcp');
    expect(screen.getByRole('list', { name: 'This grants' })).toHaveTextContent('No network access');
  });

  it('calls a callback once', () => {
    const onAllowSession = jest.fn();
    render(<RdsCompAiPermissionGrant {...props} onAllowSession={onAllowSession} />);
    fireEvent.click(button('This session'));
    expect(button('This session')).toBeDisabled();
    expect(button('Deny')).toBeDisabled();
    fireEvent.click(button('This session'));
    expect(onAllowSession).toHaveBeenCalledTimes(1);
  });

  it('enables the buttons again when a returned promise rejects', async () => {
    let fail = () => {};
    const onDeny = () => new Promise<void>((_, reject) => (fail = reject)).catch(() => {});
    render(<RdsCompAiPermissionGrant {...props} onDeny={onDeny} />);
    fireEvent.click(button('Deny'));
    expect(button('Always')).toBeDisabled();
    await act(async () => fail());
    expect(button('Always')).toBeEnabled();
  });

  it.each([
    ['session', 'Granted: this session'],
    ['always', 'Granted: always'],
    ['denied', 'Denied'],
    ['processing', 'Processing'],
  ] as const)('shows the %s result in place of the buttons', (status, text) => {
    render(<RdsCompAiPermissionGrant {...props} status={status} />);
    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('moves focus to the result when the buttons go away', () => {
    const { rerender } = render(<RdsCompAiPermissionGrant {...props} />);
    button('Always').focus();
    fireEvent.click(button('Always'));
    (document.activeElement as HTMLElement).blur();
    rerender(<RdsCompAiPermissionGrant {...props} status="always" />);
    expect(screen.getByRole('status')).toHaveFocus();
  });

  it('gives focus back when a returned promise settles without an answer', async () => {
    let done = () => {};
    const onDeny = () => new Promise<void>((resolve) => (done = resolve));
    render(<RdsCompAiPermissionGrant {...props} onDeny={onDeny} />);
    button('Deny').focus();
    fireEvent.click(button('Deny'));
    (document.activeElement as HTMLElement).blur();
    await act(async () => done());
    expect(button('Deny')).toHaveFocus();
  });

  it('enables the buttons again when the status returns to request', () => {
    const { rerender } = render(<RdsCompAiPermissionGrant {...props} />);
    fireEvent.click(button('Always'));
    rerender(<RdsCompAiPermissionGrant {...props} status="processing" />);
    rerender(<RdsCompAiPermissionGrant {...props} />);
    expect(button('Always')).toBeEnabled();
  });

  it('leaves out Always without a callback and takes other labels', () => {
    render(<RdsCompAiPermissionGrant {...props} onAllowAlways={undefined} labels={{ deny: 'No' }} />);
    expect(screen.queryByRole('button', { name: 'Always' })).not.toBeInTheDocument();
    expect(button('No')).toBeInTheDocument();
  });

  it('forwards root props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<RdsCompAiPermissionGrant {...props} ref={ref} className="extra" id="root" />);
    expect(ref.current).toBe(container.firstChild);
    expect(container.firstChild).toHaveClass('rds-comp-ai-permission-grant', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiPermissionGrant {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
