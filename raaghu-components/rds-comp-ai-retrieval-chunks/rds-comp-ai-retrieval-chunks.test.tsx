import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiRetrievalChunks, { type RdsAiRetrievalChunk } from './rds-comp-ai-retrieval-chunks';

const CHUNKS: RdsAiRetrievalChunk[] = [
  { id: 'a', text: 'Remote work is allowed three days a week.', source: 'Handbook.pdf', location: 'Page 12', score: 0.92 },
  { id: 'b', text: 'Record remote days in the HR portal.', source: 'Policy.docx', score: 0.5 },
];

const LONG = 'word '.repeat(80).trim();

describe('RdsCompAiRetrievalChunks', () => {
  it('shows the query, the count and every passage with source, place and score', () => {
    render(<RdsCompAiRetrievalChunks query="remote work" chunks={CHUNKS} />);
    expect(screen.getByText('remote work')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 passages');
    expect(screen.getByRole('list', { name: 'Retrieved passages' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Handbook.pdf')).toBeInTheDocument();
    expect(screen.getByText('Page 12')).toBeInTheDocument();
    expect(screen.getByText('0.92')).toBeInTheDocument();
  });

  it('gives each score bar a name with the score and a value', () => {
    render(<RdsCompAiRetrievalChunks query="remote work" chunks={CHUNKS} />);
    const bar = screen.getByRole('progressbar', { name: 'Relevance score 0.92' });
    expect(bar).toHaveAttribute('aria-valuenow', '92');
    expect(screen.getByRole('progressbar', { name: 'Relevance score 0.50' })).toHaveAttribute('aria-valuenow', '50');
  });

  it('keeps scores between 0 and 1', () => {
    render(<RdsCompAiRetrievalChunks query="q" chunks={[{ ...CHUNKS[0], score: 1.7 }]} />);
    expect(screen.getByText('1.00')).toBeInTheDocument();
  });

  it('uses the singular for one passage', () => {
    render(<RdsCompAiRetrievalChunks query="q" chunks={[CHUNKS[0]]} />);
    expect(screen.getByRole('status')).toHaveTextContent('1 passage');
  });

  it('shortens long passages and opens them with aria-expanded', () => {
    render(<RdsCompAiRetrievalChunks query="q" chunks={[{ ...CHUNKS[0], text: LONG }]} previewLength={50} />);
    const toggle = screen.getByRole('button', { name: 'Show more' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(LONG)).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(LONG)).toBeInTheDocument();
  });

  it('has no toggle for short passages', () => {
    render(<RdsCompAiRetrievalChunks query="q" chunks={CHUNKS} />);
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('shows searching, no results and failed states', () => {
    const { container, rerender } = render(<RdsCompAiRetrievalChunks query="q" status="running" />);
    expect(screen.getByRole('status')).toHaveTextContent('Searching');
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
    rerender(<RdsCompAiRetrievalChunks query="q" />);
    expect(screen.getByRole('status')).toHaveTextContent('No passages found');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    rerender(<RdsCompAiRetrievalChunks query="q" status="error" />);
    expect(screen.getByRole('status')).toHaveTextContent('Search failed');
  });

  it('uses custom labels and forwards root props', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <RdsCompAiRetrievalChunks
        query="q"
        chunks={CHUNKS}
        labels={{ chunks: 'Treffer', score: 'Relevanz' }}
        className="extra"
        data-testid="root"
        ref={ref}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('2 Treffer');
    expect(screen.getByRole('progressbar', { name: 'Relevanz 0.92' })).toBeInTheDocument();
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-retrieval-chunks', 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it.each([
    ['results', { chunks: [...CHUNKS, { ...CHUNKS[0], id: 'c', text: LONG }] }],
    ['searching', { status: 'running' as const }],
    ['no results', {}],
  ])('has no accessibility violations: %s', async (_, props) => {
    const { container } = render(<RdsCompAiRetrievalChunks query="remote work" {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
