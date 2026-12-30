import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiReasoning from './rds-comp-ai-reasoning';

const header = () => screen.getByRole('button', { name: /Reasoning/ });
const expectOpen = (open: boolean) => expect(header()).toHaveAttribute('aria-expanded', String(open));

describe('RdsCompAiReasoning', () => {
  it('is closed by default and toggles from a real button', () => {
    const onOpenChange = jest.fn();
    render(<RdsCompAiReasoning onOpenChange={onOpenChange}>Thought</RdsCompAiReasoning>);
    expectOpen(false);
    fireEvent.click(header());
    expectOpen(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(header().tagName).toBe('BUTTON');
    expect(document.getElementById(header().getAttribute('aria-controls')!)).toHaveTextContent('Thought');
  });

  it('opens while thinking and returns to the default when done', () => {
    const { rerender } = render(<RdsCompAiReasoning streaming>Thought</RdsCompAiReasoning>);
    expectOpen(true);
    rerender(<RdsCompAiReasoning>Thought</RdsCompAiReasoning>);
    expectOpen(false);
  });

  it('keeps the choice the user made after thinking ends', () => {
    const { rerender } = render(<RdsCompAiReasoning streaming>Thought</RdsCompAiReasoning>);
    fireEvent.click(header());
    expectOpen(false);
    fireEvent.click(header());
    rerender(<RdsCompAiReasoning>Thought</RdsCompAiReasoning>);
    expectOpen(true);
  });

  it('follows the open prop', () => {
    render(<RdsCompAiReasoning open={false}>Thought</RdsCompAiReasoning>);
    fireEvent.click(header());
    expectOpen(false);
  });

  it('scrolls to the newest line while thinking', () => {
    const { rerender } = render(<RdsCompAiReasoning streaming>One</RdsCompAiReasoning>);
    const content = screen.getByRole('group', { name: 'Reasoning' });
    Object.defineProperty(content, 'scrollHeight', { value: 500 });
    rerender(<RdsCompAiReasoning streaming>One two</RdsCompAiReasoning>);
    expect(content.scrollTop).toBe(500);
  });

  it('shows the duration', () => {
    render(<RdsCompAiReasoning duration={12} />);
    expect(header()).toHaveTextContent('Reasoning (12s)');
  });

  it('lists steps and shows the active one', () => {
    render(
      <RdsCompAiReasoning
        defaultOpen
        activeStep={1}
        steps={[{ title: 'Read', content: 'first' }, { title: 'Compare', content: 'second' }]}
      />,
    );
    expect(screen.getByText('Read')).toBeInTheDocument();
    expect(screen.getByText('second')).toBeInTheDocument();
    expect(screen.queryByText('first')).not.toBeInTheDocument();
  });

  it('forwards root props and the variant', () => {
    render(<RdsCompAiReasoning variant="muted" className="extra" data-testid="root" />);
    expect(screen.getByTestId('root')).toHaveClass('rds-comp-ai-reasoning--muted', 'extra');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiReasoning defaultOpen steps={[{ title: 'Read', content: 'first' }]}>Thought</RdsCompAiReasoning>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
