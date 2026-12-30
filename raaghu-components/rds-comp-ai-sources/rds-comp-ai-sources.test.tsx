import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiSources, { RdsCompAiInlineCitation, type RdsAiSource } from './rds-comp-ai-sources';

const WEB: RdsAiSource = { id: '1', title: 'Report', url: 'https://www.example.com/r', description: 'Short', author: 'Ann' };
const DOC: RdsAiSource = { id: '2', title: 'Notes' };
const UNSAFE: RdsAiSource = { id: '3', title: 'Bad', url: 'javascript:alert(1)' };

const toggle = () => screen.getByRole('button', { name: /Sources/ });
const marker = () => screen.getByRole('button', { name: 'Source 1: Report' });
const focus = (element: HTMLElement) => act(() => element.focus());

describe('RdsCompAiSources', () => {
  it('opens a numbered list from a button with the count', () => {
    const onOpenChange = jest.fn();
    render(<RdsCompAiSources sources={[WEB, DOC]} onOpenChange={onOpenChange} />);
    expect(toggle()).toHaveTextContent('Sources (2)');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    const [web, doc] = screen.getAllByRole('listitem');
    expect(web).toHaveTextContent('1example.com · AnnReport');
    expect(web).toHaveTextContent('Short');
    expect(doc).toHaveTextContent('2DocumentNotes');
  });

  it('says that links open in a new tab', () => {
    render(<RdsCompAiSources sources={[WEB]} defaultOpen />);
    expect(screen.getByRole('link', { name: /opens in a new tab/ })).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows an unsafe address as plain text and fetches no icons', () => {
    const { container } = render(<RdsCompAiSources sources={[UNSAFE]} defaultOpen />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('javascript:alert(1)')).toBeInTheDocument();
    expect(screen.getByText('Bad')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('supports the list layout and root props', () => {
    render(<RdsCompAiSources sources={[WEB]} layout="list" className="extra" data-testid="root" />);
    expect(screen.getByTestId('root')).toHaveClass('extra');
    expect(screen.getByTestId('root').querySelector('ol')).toHaveClass('rds-comp-ai-sources__list--list');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiSources sources={[WEB, DOC, UNSAFE]} defaultOpen />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('RdsCompAiInlineCitation', () => {
  it('names the marker with the number and title', () => {
    render(<RdsCompAiInlineCitation index={1} source={WEB} />);
    expect(marker()).toHaveTextContent('1');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it.each([
    ['focus', () => focus(marker())],
    ['hover', () => fireEvent.mouseEnter(marker().parentElement!)],
    ['tap', () => fireEvent.click(marker())],
  ])('opens the preview on %s', (_, open) => {
    render(<RdsCompAiInlineCitation index={1} source={WEB} />);
    open();
    expect(screen.getByRole('group', { name: 'Report' })).toHaveTextContent('Short');
    expect(screen.getByRole('link', { name: /Open source/ })).toHaveAttribute('href', WEB.url);
  });

  it('closes with Escape and returns focus to the marker', () => {
    render(<RdsCompAiInlineCitation index={1} source={WEB} />);
    focus(marker());
    focus(screen.getByRole('link'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(marker()).toHaveFocus();
  });

  it('closes on a click outside', async () => {
    render(<RdsCompAiInlineCitation index={1} source={DOC} />);
    await act(() => new Promise((resolve) => setTimeout(resolve)));
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(document.body);
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('has no accessibility violations when open', async () => {
    const { container } = render(<RdsCompAiInlineCitation index={1} source={WEB} />);
    fireEvent.click(marker());
    expect(await axe(container)).toHaveNoViolations();
  });
});
