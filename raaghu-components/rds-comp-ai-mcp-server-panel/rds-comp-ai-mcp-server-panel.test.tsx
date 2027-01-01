import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMcpServerPanel, { type RdsAiMcpServer } from './rds-comp-ai-mcp-server-panel';

const SERVERS: RdsAiMcpServer[] = [
  { id: 'a', name: 'github', status: 'connected', transport: 'stdio', tools: ['list_issues', 'get_diff'] },
  { id: 'b', name: 'linear', status: 'needs-auth' },
  { id: 'c', name: 'search', status: 'failed', error: 'No response' },
];

const row = (name: RegExp) => screen.getByRole('button', { name });

describe('RdsCompAiMcpServerPanel', () => {
  it('shows the count and each status as text', () => {
    render(<RdsCompAiMcpServerPanel servers={SERVERS} />);
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 connected');
    expect(row(/github/)).toHaveTextContent('2 toolsConnected');
    expect(row(/linear/)).toHaveTextContent('Needs sign-in');
    expect(row(/search/)).toHaveTextContent('Failed');
  });

  it('opens and closes a server', () => {
    render(<RdsCompAiMcpServerPanel servers={SERVERS} />);
    expect(row(/github/)).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list', { name: 'Tools from github' })).not.toBeInTheDocument();
    fireEvent.click(row(/github/));
    expect(row(/github/)).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list', { name: 'Tools from github' })).toHaveTextContent('get_diff');
    fireEvent.click(row(/github/));
    expect(row(/github/)).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the servers named in defaultOpen', () => {
    render(<RdsCompAiMcpServerPanel servers={SERVERS} defaultOpen={['c']} />);
    expect(screen.getByText('No response')).toBeVisible();
  });

  it('authorizes and keeps focus when the button goes away', () => {
    const onAuthorize = jest.fn();
    const { rerender } = render(<RdsCompAiMcpServerPanel servers={SERVERS} onAuthorize={onAuthorize} />);
    const authorize = screen.getByRole('button', { name: 'Authorize linear' });
    authorize.focus();
    fireEvent.click(authorize);
    expect(onAuthorize).toHaveBeenCalledWith('b');
    rerender(
      <RdsCompAiMcpServerPanel
        servers={[SERVERS[0], { ...SERVERS[1], status: 'connecting' }, SERVERS[2]]}
        onAuthorize={onAuthorize}
      />,
    );
    expect(row(/linear/)).toHaveFocus();
  });

  it('shows an empty list', () => {
    render(<RdsCompAiMcpServerPanel servers={[]} />);
    expect(screen.getByText('No servers')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('forwards root props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<RdsCompAiMcpServerPanel ref={ref} servers={[]} className="extra" id="root" />);
    expect(ref.current).toBe(container.firstChild);
    expect(container.firstChild).toHaveClass('rds-comp-ai-mcp-server-panel', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiMcpServerPanel servers={SERVERS} defaultOpen={['a']} onAuthorize={() => {}} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
