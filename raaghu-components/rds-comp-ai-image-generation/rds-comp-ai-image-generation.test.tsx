import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiImageGeneration from './rds-comp-ai-image-generation';

const PROMPT = 'A cat reading a book';

describe('RdsCompAiImageGeneration', () => {
  it('shows a placeholder and announces generating', () => {
    const { container } = render(<RdsCompAiImageGeneration prompt={PROMPT} />);
    expect(screen.getByRole('status')).toHaveTextContent('Generating image');
    expect(container.querySelector('.rds-comp-ai-image-generation__placeholder')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(PROMPT)).toBeInTheDocument();
  });

  it('shows the finished image with alternative text and announces it', () => {
    render(<RdsCompAiImageGeneration status="complete" src="/cat.png" alt="A cat with glasses" prompt={PROMPT} />);
    expect(screen.getByRole('img', { name: 'A cat with glasses' })).toHaveAttribute('src', '/cat.png');
    expect(screen.getByRole('status')).toHaveTextContent('Image ready');
  });

  it('uses the prompt as alternative text when alt is not given', () => {
    render(<RdsCompAiImageGeneration status="complete" src="/cat.png" prompt={PROMPT} />);
    expect(screen.getByRole('img', { name: PROMPT })).toBeInTheDocument();
  });

  it('shows the image in the same frame the placeholder used', () => {
    const { container, rerender } = render(<RdsCompAiImageGeneration aspectRatio="16 / 9" />);
    const frame = container.querySelector('.rds-comp-ai-image-generation__frame');
    rerender(<RdsCompAiImageGeneration aspectRatio="16 / 9" status="complete" src="/cat.png" />);
    expect(container.querySelector('.rds-comp-ai-image-generation__frame')).toBe(frame);
    expect(frame).toContainElement(container.querySelector('img'));
    expect(frame?.querySelector('.rds-comp-ai-image-generation__placeholder')).toBeNull();
  });

  it('calls onRegenerate from a named button once finished', () => {
    const onRegenerate = jest.fn();
    const { rerender } = render(<RdsCompAiImageGeneration onRegenerate={onRegenerate} />);
    expect(screen.queryByRole('button', { name: 'Regenerate image' })).not.toBeInTheDocument();
    rerender(<RdsCompAiImageGeneration status="complete" src="/cat.png" onRegenerate={onRegenerate} />);
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate image' }));
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it('shows the error state with a retry action', () => {
    const onRetry = jest.fn();
    const { rerender } = render(<RdsCompAiImageGeneration status="error" onRetry={onRetry} />);
    expect(screen.getByRole('status')).toHaveTextContent('The image could not be created');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<RdsCompAiImageGeneration status="error" errorText="Quota reached" />);
    expect(screen.getByRole('status')).toHaveTextContent('Quota reached');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the error state when the image is missing or fails to load', () => {
    const { container, rerender } = render(<RdsCompAiImageGeneration status="complete" />);
    expect(screen.getByRole('status')).toHaveTextContent('The image could not be created');
    expect(container.firstChild).toHaveClass('rds-comp-ai-image-generation--error');
    rerender(<RdsCompAiImageGeneration status="complete" src="/broken.png" alt="Cat" />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('The image could not be created');
    rerender(<RdsCompAiImageGeneration status="complete" src="/other.png" alt="Cat" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/other.png');
  });

  it('replaces every built-in text with labels', () => {
    const labels = { running: 'Drawing', complete: 'Done', error: 'Broken', retry: 'Again', regenerate: 'Redo' };
    const { rerender } = render(<RdsCompAiImageGeneration labels={labels} />);
    expect(screen.getByRole('status')).toHaveTextContent('Drawing');
    rerender(<RdsCompAiImageGeneration labels={labels} status="complete" src="/cat.png" alt="Cat" onRegenerate={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('Done');
    expect(screen.getByRole('button', { name: 'Redo' })).toBeInTheDocument();
    rerender(<RdsCompAiImageGeneration labels={labels} status="error" onRetry={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('Broken');
    expect(screen.getByRole('button', { name: 'Again' })).toBeInTheDocument();
  });

  it('forwards className, ref and DOM props to the figure root', () => {
    const ref = { current: null as HTMLElement | null };
    render(<RdsCompAiImageGeneration className="extra" data-testid="root" ref={ref} />);
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-image-generation', 'rds-comp-ai-image-generation--running', 'extra');
    expect(screen.getByTestId('root').tagName).toBe('FIGURE');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it.each([
    ['generating', {}],
    ['finished', { status: 'complete' as const, src: '/cat.png', alt: 'Cat', onRegenerate: () => {} }],
    ['failed', { status: 'error' as const, onRetry: () => {} }],
  ])('has no accessibility violations: %s', async (_, props) => {
    const { container } = render(<RdsCompAiImageGeneration prompt={PROMPT} {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
