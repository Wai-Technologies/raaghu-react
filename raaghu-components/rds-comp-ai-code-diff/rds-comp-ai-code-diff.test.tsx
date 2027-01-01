import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiCodeDiff, { type RdsAiDiffLine } from './rds-comp-ai-code-diff';

const LINES: RdsAiDiffLine[] = [
  { type: 'unchanged', content: 'a' },
  { type: 'removed', content: 'b' },
  { type: 'added', content: 'c' },
  { type: 'added', content: 'd' },
];

const rows = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.rds-comp-ai-code-diff__line'), (row) => row.textContent);

describe('RdsCompAiCodeDiff', () => {
  it('shows the file name and counts', () => {
    const { container } = render(<RdsCompAiCodeDiff fileName="a.ts" lines={LINES} />);
    const header = container.querySelector('.rds-comp-ai-code-diff__header');
    expect(header).toHaveTextContent('a.ts+2 added-1 removed');
  });

  it('marks each line with a sign and hidden text', () => {
    const { container } = render(<RdsCompAiCodeDiff fileName="a.ts" lines={LINES} />);
    expect(rows(container)).toEqual([' a', '-removed b', '+added c', '+added d']);
    expect(screen.getByRole('group', { name: 'Changes in a.ts' })).toHaveAttribute('tabindex', '0');
  });

  it('numbers old and new lines', () => {
    const { container } = render(<RdsCompAiCodeDiff fileName="a.ts" lines={LINES} showLineNumbers startLine={5} />);
    expect(rows(container)).toEqual(['55 a', '6-removed b', '6+added c', '7+added d']);
  });

  it('says when there are no changes', () => {
    const { container } = render(<RdsCompAiCodeDiff fileName="a.ts" lines={LINES.slice(0, 1)} />);
    expect(container).toHaveTextContent('No changes');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('forwards root props', () => {
    const { container } = render(<RdsCompAiCodeDiff fileName="a.ts" lines={[]} className="extra" id="root" />);
    expect(container.firstChild).toHaveClass('rds-comp-ai-code-diff', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiCodeDiff fileName="a.ts" lines={LINES} showLineNumbers />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
