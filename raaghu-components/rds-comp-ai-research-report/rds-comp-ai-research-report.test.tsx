import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiResearchReport, { type RdsAiReportSection } from './rds-comp-ai-research-report';

const SECTIONS: RdsAiReportSection[] = [
  { id: 'a', title: 'Introduction', status: 'done', sources: 3 },
  { id: 'b', title: 'Market size', status: 'writing', sources: 1 },
  { id: 'c', title: 'Risks', status: 'waiting' },
];

describe('RdsCompAiResearchReport', () => {
  it('shows the title, overall progress and every section', () => {
    render(<RdsCompAiResearchReport title="Bike report" sections={SECTIONS} />);
    expect(screen.getByText('Bike report')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Report sections' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('progressbar', { name: 'Report progress' })).toHaveAttribute('aria-valuenow', '33');
  });

  it('announces only the summary, not every section', () => {
    render(<RdsCompAiResearchReport title="Bike report" sections={SECTIONS} />);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('1 of 3 sections');
    expect(status).not.toHaveTextContent('Introduction');
  });

  it('gives each section status and source count as text', () => {
    render(<RdsCompAiResearchReport title="Bike report" sections={SECTIONS} />);
    const [first, second, third] = screen.getAllByRole('listitem');
    expect(first).toHaveTextContent('IntroductionDone3 sources');
    expect(second).toHaveTextContent('Market sizeWriting1 source');
    expect(third).toHaveTextContent('RisksWaiting');
    expect(third).not.toHaveTextContent('source');
  });

  it('makes sections buttons only when onSectionClick is set', () => {
    const onSectionClick = jest.fn();
    const { rerender } = render(<RdsCompAiResearchReport title="Bike report" sections={SECTIONS} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<RdsCompAiResearchReport title="Bike report" sections={SECTIONS} onSectionClick={onSectionClick} />);
    fireEvent.click(screen.getByRole('button', { name: /Market size/ }));
    expect(onSectionClick).toHaveBeenCalledWith(SECTIONS[1]);
  });

  it('titles the report with a heading and counts one section in the singular', () => {
    render(<RdsCompAiResearchReport title="Bike report" sections={[SECTIONS[0]]} />);
    expect(screen.getByRole('heading', { name: 'Bike report' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 of 1 section');
    expect(screen.getByRole('status')).not.toHaveTextContent('sections');
  });

  it('handles an empty outline', () => {
    render(<RdsCompAiResearchReport title="Bike report" sections={[]} />);
    expect(screen.getByRole('status')).toHaveTextContent('0 of 0 sections');
  });

  it('uses custom labels and forwards root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <RdsCompAiResearchReport
        title="Bericht"
        sections={SECTIONS}
        labels={{ summary: (done, total) => `${done} von ${total} Abschnitten`, done: 'Fertig' }}
        className="extra"
        data-testid="root"
        ref={ref}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('1 von 3 Abschnitten');
    expect(screen.getByText('Fertig')).toBeInTheDocument();
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-research-report', 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it.each([
    ['read-only', {}],
    ['clickable', { onSectionClick: () => {} }],
  ])('has no accessibility violations: %s', async (_, props) => {
    const { container } = render(<RdsCompAiResearchReport title="Bike report" sections={SECTIONS} {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
