import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiWebSearch, { type RdsAiWebSearchResult } from './rds-comp-ai-web-search';

const REACT: RdsAiWebSearchResult = { id: '1', title: 'React docs', url: 'https://www.react.dev/learn', siteName: 'React' };
const MUI: RdsAiWebSearchResult = { id: '2', title: 'MUI blog', url: 'https://mui.com/blog/' };
const UNSAFE: RdsAiWebSearchResult = { id: '3', title: 'Bad link', url: 'javascript:alert(1)' };
const many = Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, title: `Result ${index}`, url: `https://site${index}.com` }));

describe('RdsCompAiWebSearch', () => {
  it('shows the query in a pill and the result count in a status region', () => {
    render(<RdsCompAiWebSearch query="react hooks" results={[REACT, MUI]} />);
    expect(screen.getByText('react hooks')).toBeInTheDocument();
    expect(screen.getByText(/Searched the web for/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 results');
  });

  it('uses the singular word for one result', () => {
    render(<RdsCompAiWebSearch query="q" results={[REACT]} />);
    expect(screen.getByRole('status')).toHaveTextContent('1 result');
  });

  it('lists results with title, site name and a letter icon', () => {
    render(<RdsCompAiWebSearch query="q" results={[REACT, MUI]} />);
    const [first, second] = screen.getAllByRole('listitem');
    expect(first).toHaveTextContent('RReact docs');
    expect(first).toHaveTextContent('React');
    expect(second).toHaveTextContent('MMUI blog');
    expect(second).toHaveTextContent('mui.com');
    expect(screen.getByRole('list', { name: 'Search results' })).toBeInTheDocument();
  });

  it('opens links in a new tab and says so', () => {
    const onResultClick = jest.fn();
    render(<RdsCompAiWebSearch query="q" results={[REACT]} onResultClick={onResultClick} />);
    const link = screen.getByRole('link', { name: 'React docs (opens in a new tab)' });
    expect(link).toHaveAttribute('href', REACT.url);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    fireEvent.click(link);
    expect(onResultClick).toHaveBeenCalledWith(REACT, expect.anything());
  });

  it('shows an unsafe link as plain text', () => {
    render(<RdsCompAiWebSearch query="q" results={[UNSAFE]} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Bad link')).toBeInTheDocument();
    expect(screen.getByText('javascript:alert(1)')).toBeInTheDocument();
  });

  it('shows placeholders while searching with no results yet', () => {
    const { container } = render(<RdsCompAiWebSearch query="q" status="running" />);
    expect(screen.getByRole('status')).toHaveTextContent('Searching');
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll('.rds-comp-ai-web-search__loading .rds-comp-ai-web-search__item')).toHaveLength(3);
  });

  it('shows results as they arrive and announces the count when done', () => {
    const { container, rerender } = render(<RdsCompAiWebSearch query="q" status="running" results={[REACT]} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Searching');
    expect(container.querySelector('.rds-comp-ai-web-search__loading')).toBeNull();
    rerender(<RdsCompAiWebSearch query="q" status="complete" results={[REACT, MUI]} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('status')).toHaveTextContent('2 results');
    expect(container.firstChild).not.toHaveAttribute('aria-busy');
  });

  it('shows the no results state', () => {
    const { container } = render(<RdsCompAiWebSearch query="q" results={[]} />);
    expect(screen.getByRole('status')).toHaveTextContent('No results');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(container.firstChild).toHaveClass('rds-comp-ai-web-search--empty');
  });

  it('shows the failed state with the error text', () => {
    render(<RdsCompAiWebSearch query="q" status="error" errorText="Service down" />);
    expect(screen.getByRole('status')).toHaveTextContent('Search failed');
    expect(screen.getByText('Service down')).toBeInTheDocument();
  });

  it('limits visible results and expands with the keyboard', () => {
    render(<RdsCompAiWebSearch query="q" results={many} maxVisibleResults={3} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    const toggle = screen.getByRole('button', { name: 'Show more (5)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('starts expanded with defaultExpanded and hides the button when all fit', () => {
    const { rerender } = render(<RdsCompAiWebSearch query="q" results={many} maxVisibleResults={3} defaultExpanded />);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    rerender(<RdsCompAiWebSearch query="q" results={[REACT]} maxVisibleResults={3} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('uses custom labels', () => {
    render(<RdsCompAiWebSearch query="q" results={[]} labels={{ noResults: 'Nothing found' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Nothing found');
  });

  it('forwards className, ref and DOM props to the root', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(<RdsCompAiWebSearch query="q" className="extra" data-testid="root" ref={ref} />);
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-web-search', 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it.each([
    ['results', { results: [REACT, MUI, UNSAFE] }],
    ['searching', { status: 'running' as const }],
    ['failed', { status: 'error' as const, errorText: 'Down' }],
    ['many results', { results: many, maxVisibleResults: 3 }],
  ])('has no accessibility violations: %s', async (_, props) => {
    const { container } = render(<RdsCompAiWebSearch query="q" {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
