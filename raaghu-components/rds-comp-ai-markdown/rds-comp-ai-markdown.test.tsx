import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiMarkdown from './rds-comp-ai-markdown';

const html = (source: string) => render(<RdsCompAiMarkdown>{source}</RdsCompAiMarkdown>).container;

describe('RdsCompAiMarkdown', () => {
  it('renders headings, emphasis, strikethrough and inline code', () => {
    const container = html('## Title ##\n\n**bold** *italic* ***both*** ~~gone~~ `a * b` snake_case_name 2 * 3');
    expect(screen.getByRole('heading', { level: 2, name: 'Title' })).toBeInTheDocument();
    expect(container.querySelectorAll('strong')).toHaveLength(2);
    expect(container.querySelectorAll('em')).toHaveLength(2);
    expect(container.querySelector('del')).toHaveTextContent('gone');
    expect(container.querySelector('code')).toHaveTextContent('a * b');
    expect(container).toHaveTextContent('snake_case_name 2 * 3');
  });

  it('renders nested and ordered lists, quotes and rules', () => {
    const container = html('- one\n  - two\n- three\n\n3. c\n4. d\n\n> quoted\n> more\n\n---');
    expect(container.querySelector('ul ul li')).toHaveTextContent('two');
    expect(container.querySelector('ol')).toHaveAttribute('start', '3');
    expect(container.querySelectorAll('ol li')).toHaveLength(2);
    expect(container.querySelector('blockquote')).toHaveTextContent('quoted more');
    expect(container.querySelector('hr')).toBeInTheDocument();
  });

  it('renders tables with alignment and fills short rows', () => {
    const container = html('| a | b |\n| :-: | --: |\n| 1 \\| x |');
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(screen.getAllByRole('cell')).toHaveLength(2);
    expect(screen.getAllByRole('cell')[0]).toHaveTextContent('1 | x');
    expect(container.querySelector('th')).toHaveAttribute('align', 'center');
  });

  it('renders task lists as disabled checkboxes', () => {
    html('- [x] done\n- [ ] open');
    expect(screen.getByRole('checkbox', { name: 'Completed' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Not completed' })).not.toBeChecked();
  });

  it('copies code, shows the language and announces it', async () => {
    jest.useFakeTimers();
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    html('```ts\nconst a = 1;\n```');
    expect(screen.getByText('ts')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    });
    expect(writeText).toHaveBeenCalledWith('const a = 1;');
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    expect(screen.getByTestId('CheckIcon')).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(2000));
    expect(screen.queryByTestId('CheckIcon')).not.toBeInTheDocument();
    jest.useRealTimers();
  });

  it('does not execute raw HTML', () => {
    const container = html('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">');
    expect(container.querySelector('script, img')).toBeNull();
    expect(container).toHaveTextContent('<script>alert(1)</script>');
  });

  it.each([
    '[x](javascript:alert(1))',
    '[x](JaVaScRiPt:alert(1))',
    '[x](data:text/html,hi)',
    '[x](vbscript:msgbox)',
    '<javascript:alert(1)>',
    '![x](javascript:alert(1))',
  ])('keeps %s unclickable', (source) => {
    const container = html(source);
    expect(container.querySelector('a, img')).toBeNull();
  });

  it('links safe and bare addresses in a new tab', () => {
    html('[docs](https://example.com/a_(b)) and https://example.com/x.');
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['https://example.com/a_(b)', 'https://example.com/x']);
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(links[0]).toHaveAttribute('target', '_blank');
  });

  it('loads an external image only after a click', () => {
    const container = html('![chart](https://images.example.com/c.png)');
    expect(container.querySelector('img')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Load image from images.example.com: chart' }));
    expect(screen.getByRole('img', { name: 'chart' })).toHaveAttribute('src', 'https://images.example.com/c.png');
  });

  it('blocks protocol-relative images and loads allowed origins', () => {
    expect(html('![a](//evil.example.com/x.png)').querySelector('img')).toBeNull();
    const { container } = render(
      <RdsCompAiMarkdown allowedImageOrigins={['https://cdn.example.com']}>{'![b](https://cdn.example.com/b.png)'}</RdsCompAiMarkdown>,
    );
    expect(container.querySelector('img')).toBeInTheDocument();
  });

  it('never loads an image wrapped in a link', () => {
    const container = html('[![badge](https://x.example.com/b.svg)](https://example.com)');
    expect(container.querySelector('img, button')).toBeNull();
    expect(screen.getByRole('link', { name: 'badge' })).toBeInTheDocument();
  });

  it('survives every partial state of a streamed answer', () => {
    const source = '# H\n\n**b** [l](https://a.com) `c`\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] t\n\n> q\n\n```js\nx\n```';
    const { rerender, container } = render(<RdsCompAiMarkdown streaming>{''}</RdsCompAiMarkdown>);
    for (let length = 0; length <= source.length; length += 1) {
      rerender(<RdsCompAiMarkdown streaming>{source.slice(0, length)}</RdsCompAiMarkdown>);
    }
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('shows an unclosed fence as code', () => {
    expect(html('```py\nprint(1)').querySelector('pre')).toHaveTextContent('print(1)');
  });

  it('handles very deep nesting without failing', () => {
    expect(() => html(`${'> '.repeat(5000)}deep`)).not.toThrow();
  });

  it('forwards root props', () => {
    render(
      <RdsCompAiMarkdown className="extra" data-testid="root">
        hi
      </RdsCompAiMarkdown>,
    );
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-markdown', 'extra');
  });

  it('has no accessibility violations', async () => {
    const container = html('# T\n\n- [x] a\n\n| a |\n|---|\n| 1 |\n\n```js\nx\n```\n\n![i](https://x.example.com/i.png)');
    expect(await axe(container)).toHaveNoViolations();
  });
});
