import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiStreamingText from './rds-comp-ai-streaming-text';

const NEW = 'rds-comp-ai-streaming-text__new';
const view = (text: string, streaming = false) => (
  <RdsCompAiStreamingText streaming={streaming} data-testid="root">
    {text}
  </RdsCompAiStreamingText>
);

describe('RdsCompAiStreamingText', () => {
  it('keeps the text and its spacing exactly', () => {
    render(view('one  two\n\nthree'));
    expect(screen.getByTestId('root').textContent).toBe('one  two\n\nthree');
  });

  it('shows the caret and busy state only while streaming', () => {
    const { rerender, container } = render(view('hi', true));
    expect(screen.getByTestId('root')).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.rds-comp-ai-streaming-text__caret')).toHaveAttribute('aria-hidden', 'true');
    rerender(view('hi'));
    expect(screen.getByTestId('root')).not.toHaveAttribute('aria-busy');
    expect(container.querySelector('.rds-comp-ai-streaming-text__caret')).toBeNull();
    expect(container.querySelector('[aria-live]')).toBeNull();
  });

  it('keeps words on screen and highlights only words that arrive while streaming', () => {
    const { rerender } = render(view('old '));
    const old = screen.getByText('old');
    rerender(view('old new', true));
    expect(screen.getByText('old')).toBe(old);
    expect(old).not.toHaveClass(NEW);
    expect(screen.getByText('new')).toHaveClass(NEW);
  });

  it('renders inline code', () => {
    const { container } = render(view('run `npm test` now'));
    expect(container.querySelector('code')).toHaveTextContent('npm test');
    expect(screen.getByTestId('root').textContent).toBe('run npm test now');
  });

  it('keeps the same code element while its closing backtick arrives', () => {
    const { rerender, container } = render(view('run `npm', true));
    const code = container.querySelector('code');
    rerender(view('run `npm test` now', true));
    expect(container.querySelector('code')).toBe(code);
  });

  it('shows an unmatched backtick once streaming ends', () => {
    const { container } = render(view('a ` b'));
    expect(container.querySelector('code')).toBeNull();
    expect(screen.getByTestId('root').textContent).toBe('a ` b');
  });

  it('forwards root props', () => {
    render(
      <RdsCompAiStreamingText className="extra" data-testid="root">
        hi
      </RdsCompAiStreamingText>,
    );
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-streaming-text', 'extra');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(view('Run `npm test`', true));
    expect(await axe(container)).toHaveNoViolations();
  });
});
