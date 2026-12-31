import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiRunActivity, { type RdsAiRunEntry, type RdsAiRunStatus } from './rds-comp-ai-run-activity';

const ENTRIES: RdsAiRunEntry[] = [
  { id: '1', note: 'Looking at the files' },
  { id: '2', tool: { name: 'read_file', status: 'complete' } },
];

const header = () => screen.getByRole('button', { expanded: false });

describe('RdsCompAiRunActivity', () => {
  it('shows the latest activity while running', () => {
    const { rerender } = render(<RdsCompAiRunActivity status="running" entries={ENTRIES} />);
    expect(header()).toHaveTextContent('read_file');
    rerender(<RdsCompAiRunActivity status="running" entries={ENTRIES.slice(0, 1)} />);
    expect(header()).toHaveTextContent('Looking at the files');
    rerender(<RdsCompAiRunActivity status="running" />);
    expect(screen.getByRole('status')).toHaveTextContent('Working');
  });

  it('summarises the time a finished run took', () => {
    const { rerender } = render(<RdsCompAiRunActivity status="complete" entries={ENTRIES} duration={133} />);
    expect(header()).toHaveTextContent('Worked for 2m 13s');
    rerender(<RdsCompAiRunActivity status="complete" entries={ENTRIES} duration={4} />);
    expect(header()).toHaveTextContent('Worked for 4s');
    rerender(<RdsCompAiRunActivity status="complete" entries={ENTRIES} />);
    expect(header()).toHaveTextContent('Completed');
  });

  it.each<[RdsAiRunStatus, string]>([
    ['needs-input', 'Needs your input'],
    ['cancelled', 'Cancelled'],
    ['failed', 'Failed'],
    ['incomplete', 'Incomplete'],
  ])('names the %s state and announces only that', (status, text) => {
    render(<RdsCompAiRunActivity status={status} entries={ENTRIES} />);
    expect(header()).toHaveTextContent(text);
    expect(screen.getByRole('status').textContent).toBe(text);
  });

  it('opens to every entry in order and keeps the answer visible', async () => {
    const onOpenChange = jest.fn();
    render(
      <RdsCompAiRunActivity status="complete" entries={ENTRIES} onOpenChange={onOpenChange}>
        Done
      </RdsCompAiRunActivity>,
    );
    expect(screen.getByText('Done')).toBeVisible();
    await act(async () => {
      fireEvent.click(header());
    });
    expect(onOpenChange).toHaveBeenCalledWith(true);
    const toggle = screen.getByRole('button', { expanded: true, name: 'Completed' });
    const content = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(content.textContent!.indexOf('Looking at the files')).toBeLessThan(content.textContent!.indexOf('read_file'));
  });

  it('can be controlled', () => {
    render(<RdsCompAiRunActivity status="complete" entries={ENTRIES} open />);
    expect(screen.getByRole('button', { name: 'Completed' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('has no open button without entries', () => {
    render(<RdsCompAiRunActivity status="complete" duration={4} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Worked for 4s')).toBeInTheDocument();
  });

  it('forwards root props', () => {
    const { container } = render(<RdsCompAiRunActivity status="complete" className="extra" id="root" />);
    expect(container.firstChild).toHaveClass('rds-comp-ai-run-activity', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiRunActivity status="running" entries={ENTRIES} defaultOpen />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
