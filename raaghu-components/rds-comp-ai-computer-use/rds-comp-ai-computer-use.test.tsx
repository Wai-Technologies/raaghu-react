import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiComputerUse from './rds-comp-ai-computer-use';

const steps = [
  { x: 10, y: 20, action: 'click', target: 'Issues' },
  { x: 30, y: 40, action: 'type', target: 'search' },
  { x: 50, y: 60, action: 'click', target: 'result' },
  { x: 150, y: -5, action: 'scroll', target: 'down' },
];
const url = 'https://example.com';
const find = (container: HTMLElement, part: string) => container.querySelectorAll<HTMLElement>(`.rds-comp-ai-computer-use__${part}`);

describe('RdsCompAiComputerUse', () => {
  it('shows the address, content and current action', () => {
    render(
      <RdsCompAiComputerUse url={url} steps={steps} currentStep={1}>
        page content
      </RdsCompAiComputerUse>,
    );
    expect(screen.getByRole('region', { name: 'Computer use' })).toHaveTextContent('page content');
    expect(screen.getByText(url)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('type search2/4');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('places the cursor in percent with a trail of the last two steps', () => {
    const { container } = render(<RdsCompAiComputerUse url={url} steps={steps} currentStep={2} />);
    expect(find(container, 'cursor')[0]).toHaveStyle({ left: '50%', top: '60%' });
    expect(find(container, 'trail')).toHaveLength(2);
    expect(find(container, 'pointers')[0]).toHaveAttribute('aria-hidden', 'true');
  });

  it('starts on the last step and keeps positions inside the screen', () => {
    const { container } = render(<RdsCompAiComputerUse url={url} steps={steps} />);
    expect(screen.getByRole('status')).toHaveTextContent('4/4');
    expect(find(container, 'cursor')[0]).toHaveStyle({ left: '100%', top: '0%' });
  });

  it('keeps an out of range step inside the list', () => {
    const { rerender } = render(<RdsCompAiComputerUse url={url} steps={steps} currentStep={-3} />);
    expect(screen.getByRole('status')).toHaveTextContent('1/4');
    rerender(<RdsCompAiComputerUse url={url} steps={steps} currentStep={1.5} />);
    expect(screen.getByRole('status')).toHaveTextContent('2/4');
    rerender(<RdsCompAiComputerUse url={url} steps={steps} currentStep={Number.NaN} />);
    expect(screen.getByRole('status')).toHaveTextContent('1/4');
  });

  it('shows only the frame without steps', () => {
    const { container } = render(<RdsCompAiComputerUse url={url}>page content</RdsCompAiComputerUse>);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(find(container, 'cursor')).toHaveLength(0);
    expect(screen.getByText('page content')).toBeInTheDocument();
  });

  it('forwards root props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<RdsCompAiComputerUse url={url} ref={ref} className="extra" id="root" />);
    expect(ref.current).toBe(container.firstChild);
    expect(container.firstChild).toHaveClass('rds-comp-ai-computer-use', 'extra');
    expect(container.firstChild).toHaveAttribute('id', 'root');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompAiComputerUse url={url} steps={steps} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
