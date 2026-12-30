import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiTypingIndicator from './rds-comp-ai-typing-indicator';

const BLOCK = 'rds-comp-ai-typing-indicator';

describe('RdsCompAiTypingIndicator', () => {
  it('is a status with a default label and three hidden dots', () => {
    const { container } = render(<RdsCompAiTypingIndicator />);
    const status = screen.getByRole('status', { name: 'Assistant is typing' });
    expect(status).toHaveTextContent('Assistant is typing');
    expect(status).toHaveClass(`${BLOCK}--bubble`, `${BLOCK}--medium`);
    expect(container.querySelectorAll(`.${BLOCK}__dot[aria-hidden="true"]`)).toHaveLength(3);
  });

  it('takes a custom label, variant and size', () => {
    render(<RdsCompAiTypingIndicator variant="bare" size="large" label="Thinking" />);
    expect(screen.getByRole('status', { name: 'Thinking' })).toHaveClass(`${BLOCK}--bare`, `${BLOCK}--large`);
  });

  it('forwards root props and ref', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(<RdsCompAiTypingIndicator ref={ref} className="extra" data-testid="root" />);
    expect(screen.getByTestId('root')).toHaveClass(BLOCK, 'extra');
    expect(ref.current).toBe(screen.getByTestId('root'));
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiTypingIndicator />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
