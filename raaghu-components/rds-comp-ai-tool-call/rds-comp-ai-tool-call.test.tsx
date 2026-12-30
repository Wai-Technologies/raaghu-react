import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiToolCall from './rds-comp-ai-tool-call';

const header = () => screen.getByRole('button');

describe('RdsCompAiToolCall', () => {
  it('shows the title, main input and status as text', () => {
    render(<RdsCompAiToolCall name="search" title="Search" status="running" input={{ limit: 3, query: 'sales' }} />);
    expect(header()).toHaveAccessibleName(/Search\s*sales\s*Running/);
  });

  it('falls back to the name and a text input', () => {
    render(<RdsCompAiToolCall name="read_file" status="complete" input="report.pdf" />);
    expect(header()).toHaveAccessibleName(/read_file\s*report\.pdf\s*Completed/);
  });

  it('opens from a real button to show request and result', () => {
    const onOpenChange = jest.fn();
    render(
      <RdsCompAiToolCall name="search" status="complete" input={{ query: 'a' }} output="done" onOpenChange={onOpenChange} />,
    );
    expect(header().tagName).toBe('BUTTON');
    expect(header()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(header());
    expect(header()).toHaveAttribute('aria-expanded', 'true');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('group', { name: 'Request' })).toHaveTextContent('"query": "a"');
    expect(screen.getByRole('group', { name: 'Result' })).toHaveTextContent('done');
  });

  it('follows the open prop', () => {
    render(<RdsCompAiToolCall name="search" status="complete" open={false} />);
    fireEvent.click(header());
    expect(header()).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the error message only for a failed call', () => {
    const { rerender } = render(<RdsCompAiToolCall name="search" status="error" errorText="Timed out" />);
    expect(screen.getByText('Timed out')).toBeInTheDocument();
    expect(header()).toHaveAccessibleName(/Failed/);
    rerender(<RdsCompAiToolCall name="search" status="complete" errorText="Timed out" />);
    expect(screen.queryByText('Timed out')).not.toBeInTheDocument();
  });

  it('keeps working with a value that is not JSON', () => {
    const output: Record<string, unknown> = {};
    output.self = output;
    render(<RdsCompAiToolCall name="search" status="complete" output={output} defaultOpen />);
    expect(screen.getByRole('group', { name: 'Result' })).toHaveTextContent('[object Object]');
  });

  it('forwards root props', () => {
    render(<RdsCompAiToolCall name="search" status="complete" className="extra" data-testid="root" />);
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-tool-call--complete', 'extra');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiToolCall name="search" status="error" input="a" output="b" errorText="c" defaultOpen />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
