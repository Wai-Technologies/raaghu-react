import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiTerminalBlock from './rds-comp-ai-terminal-block';

const ESC = String.fromCharCode(27);
const LINES = Array.from({ length: 12 }, (_, index) => `line ${index + 1}`).join('\n');
const output = () => screen.getByRole('group', { name: 'Output' });

describe('RdsCompAiTerminalBlock', () => {
  it('shows the command, path, status and time', () => {
    const { container, rerender } = render(
      <RdsCompAiTerminalBlock command="npm test" path="~/app" status="complete" duration="1.2s" />,
    );
    ['npm test', '~/app', 'Done', '1.2s'].forEach((text) => expect(container).toHaveTextContent(text));
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    rerender(<RdsCompAiTerminalBlock command="npm test" status="running" />);
    expect(container).toHaveTextContent('Running');
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
  });

  it('keeps colours and bold, and removes other control codes', () => {
    const text = `${ESC}[2K${ESC}[1;32mok${ESC}[0m plain${ESC}]0;title${String.fromCharCode(7)}\n10%\r100%`;
    const { container } = render(<RdsCompAiTerminalBlock command="x" status="complete" output={text} />);
    expect(output().textContent).toBe('ok plain\n100%\n');
    expect(container.querySelector('.rds-comp-ai-terminal-block__text--green')).toHaveClass(
      'rds-comp-ai-terminal-block__text--bold',
    );
  });

  it('marks error output', () => {
    const { container } = render(<RdsCompAiTerminalBlock command="x" status="error" errorOutput="boom" />);
    expect(container.querySelector('.rds-comp-ai-terminal-block__line--error')).toHaveTextContent('boom');
    expect(container).toHaveTextContent('Failed');
  });

  it('shortens long output, but not while running', () => {
    const { rerender } = render(<RdsCompAiTerminalBlock command="x" status="complete" output={LINES} />);
    expect(output()).not.toHaveTextContent(/line 2\b/);
    expect(output()).toHaveTextContent('line 12');
    fireEvent.click(screen.getByRole('button', { name: 'Show all (12)' }));
    expect(output()).toHaveTextContent(/line 2\b/);
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
    rerender(<RdsCompAiTerminalBlock command="x" status="running" output={LINES} />);
    expect(output()).toHaveTextContent(/line 2\b/);
    expect(screen.queryByRole('button', { name: 'Show less' })).not.toBeInTheDocument();
  });

  it('copies the whole output as plain text and announces it', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<RdsCompAiTerminalBlock command="x" status="complete" output={`${ESC}[31mred${ESC}[0m`} errorOutput="boom" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy output' }));
    });
    expect(writeText).toHaveBeenCalledWith('red\nboom');
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
  });

  it('forwards root props', () => {
    const { container } = render(
      <RdsCompAiTerminalBlock command="x" status="complete" variant="dark" className="extra" id="root" />,
    );
    expect(container.firstChild).toHaveClass('rds-comp-ai-terminal-block--dark', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiTerminalBlock command="x" status="complete" output={LINES} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
