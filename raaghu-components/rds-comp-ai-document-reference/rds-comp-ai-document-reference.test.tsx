import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiDocumentReference, { type RdsAiDocumentQuote } from './rds-comp-ai-document-reference';

const REFS: RdsAiDocumentQuote[] = [
  { id: 'a', page: 3, quote: 'Revenue grew' },
  { id: 'b', page: 7, quote: 'Costs stayed flat' },
  { id: 'c', page: 12, quote: 'Two new offices' },
];

const reference = (page: number) => screen.getByRole('button', { name: new RegExp(`^Page ${page}\\b`) });

describe('RdsCompAiDocumentReference', () => {
  it('shows the document name, total pages and every reference', () => {
    render(<RdsCompAiDocumentReference name="Report.pdf" totalPages={24} references={REFS} />);
    expect(screen.getByText('Report.pdf')).toBeInTheDocument();
    expect(screen.getByText('24 pages')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'References' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(reference(7)).toHaveTextContent('Costs stayed flat');
  });

  it('marks the first reference active for screen readers', () => {
    render(<RdsCompAiDocumentReference name="Report.pdf" references={REFS} />);
    expect(reference(3)).toHaveAttribute('aria-current', 'true');
    expect(reference(7)).not.toHaveAttribute('aria-current');
  });

  it('moves between references with a click and with previous and next', () => {
    const onChange = jest.fn();
    render(<RdsCompAiDocumentReference name="Report.pdf" references={REFS} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Previous reference' })).toBeDisabled();
    fireEvent.click(reference(12));
    expect(reference(12)).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Next reference' })).toBeDisabled();
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous reference' }));
    expect(reference(7)).toHaveAttribute('aria-current', 'true');
    expect(onChange).toHaveBeenLastCalledWith(REFS[1]);
  });

  it('starts at defaultValue and follows a controlled value', () => {
    const { rerender } = render(<RdsCompAiDocumentReference name="Report.pdf" references={REFS} defaultValue="b" />);
    expect(reference(7)).toHaveAttribute('aria-current', 'true');
    rerender(<RdsCompAiDocumentReference name="Report.pdf" references={REFS} value="c" />);
    expect(reference(12)).toHaveAttribute('aria-current', 'true');
  });

  it('opens the document at the active page', () => {
    const onOpen = jest.fn();
    render(<RdsCompAiDocumentReference name="Report.pdf" references={REFS} defaultValue="b" onOpen={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: /Open page 7/ }));
    expect(onOpen).toHaveBeenCalledWith(REFS[1]);
  });

  it('hides previous and next with one reference', () => {
    render(<RdsCompAiDocumentReference name="Report.pdf" references={[REFS[0]]} />);
    expect(screen.queryByRole('button', { name: 'Next reference' })).not.toBeInTheDocument();
    expect(reference(3)).toHaveAttribute('aria-current', 'true');
  });

  it('uses custom labels and forwards root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <RdsCompAiDocumentReference
        name="Report.pdf"
        totalPages={2}
        references={REFS}
        labels={{ page: 'Seite', pages: 'Seiten', next: 'Weiter' }}
        className="extra"
        data-testid="root"
        ref={ref}
      />,
    );
    expect(screen.getByText('2 Seiten')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Seite 3/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Weiter' })).toBeInTheDocument();
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-document-reference', 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it.each([
    ['many references', REFS],
    ['one reference', [REFS[0]]],
  ])('has no accessibility violations: %s', async (_, references) => {
    const { container } = render(
      <RdsCompAiDocumentReference name="Report.pdf" totalPages={24} references={references} onOpen={() => {}} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
