import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiToolTimeline, { type RdsAiTimelineStep } from './rds-comp-ai-tool-timeline';

const STEPS: RdsAiTimelineStep[] = [
  { id: '1', action: 'Read', target: 'thread.tsx' },
  { id: '2', action: 'Edited', target: 'composer.tsx' },
];

const header = () => screen.getByRole('button');

describe('RdsCompAiToolTimeline', () => {
  it('summarises the steps and changed files', () => {
    const { rerender } = render(<RdsCompAiToolTimeline steps={STEPS} />);
    expect(header()).toHaveTextContent('2 steps');
    rerender(<RdsCompAiToolTimeline steps={STEPS.slice(0, 1)} changes={[{ file: 'a.ts', added: 1 }]} />);
    expect(header()).toHaveTextContent('1 step · 1 file changed');
    rerender(<RdsCompAiToolTimeline steps={STEPS} summary="Read 1 file, edited 1" />);
    expect(header()).toHaveTextContent('Read 1 file, edited 1');
  });

  it('shows the current step while streaming', () => {
    const { container, rerender } = render(<RdsCompAiToolTimeline steps={STEPS} streaming />);
    expect(header()).toHaveTextContent('Edited composer.tsx');
    expect(container.querySelector('.rds-comp-ai-tool-timeline__summary--shimmer')).toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
    rerender(<RdsCompAiToolTimeline steps={[]} streaming />);
    expect(header()).toHaveTextContent('Working');
  });

  it('opens to the steps in order', async () => {
    const onOpenChange = jest.fn();
    render(<RdsCompAiToolTimeline steps={STEPS} onOpenChange={onOpenChange} />);
    expect(header()).toHaveAttribute('aria-expanded', 'false');
    await act(async () => {
      fireEvent.click(header());
    });
    expect(header()).toHaveAttribute('aria-expanded', 'true');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Readthread.tsx', 'Editedcomposer.tsx']);
  });

  it('shows line counts for changed files', () => {
    render(<RdsCompAiToolTimeline steps={STEPS} open changes={[{ file: 'composer.tsx', added: 14, removed: 3 }]} />);
    expect(screen.getByRole('list', { name: 'Changed files' })).toHaveTextContent('composer.tsx +14 added -3 removed');
  });

  it('forwards root props', () => {
    const { container } = render(<RdsCompAiToolTimeline steps={STEPS} className="extra" id="root" />);
    expect(container.firstChild).toHaveClass('rds-comp-ai-tool-timeline', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiToolTimeline steps={STEPS} open changes={[{ file: 'a.ts', added: 1 }]} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
