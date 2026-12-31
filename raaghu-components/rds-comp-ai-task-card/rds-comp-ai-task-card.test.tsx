import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCompAiTaskCard from './rds-comp-ai-task-card';

const header = () => screen.getByRole('button');

describe('RdsCompAiTaskCard', () => {
  it('shows the label, meta tag, elapsed time and state in the header', () => {
    render(
      <RdsCompAiTaskCard label="Review runtime" meta="research" state="working" elapsed="2.1s">
        <span>Step one</span>
      </RdsCompAiTaskCard>,
    );
    expect(header()).toHaveAccessibleName(/Review runtime.*Working/);
    expect(screen.getByText('research')).toBeInTheDocument();
    expect(screen.getByText('2.1s')).toBeInTheDocument();
  });

  it('renders the header as a div when there is no transcript', () => {
    const { container } = render(<RdsCompAiTaskCard label="Task" state="done" elapsed="1s" />);
    expect(screen.queryByRole('button', { name: /Task/ })).not.toBeInTheDocument();
    const header = container.querySelector('.rds-comp-ai-task-card__header');
    expect(header?.tagName).toBe('DIV');
  });

  it('expands the transcript from a real button', () => {
    const onOpenChange = jest.fn();
    render(
      <RdsCompAiTaskCard label="Task" state="done" onOpenChange={onOpenChange}>
        <p>Transcript line</p>
      </RdsCompAiTaskCard>,
    );
    expect(header().tagName).toBe('BUTTON');
    expect(header()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(header());
    expect(header()).toHaveAttribute('aria-expanded', 'true');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByText('Transcript line')).toBeVisible();
  });

  it('respects a controlled open prop', () => {
    render(
      <RdsCompAiTaskCard label="Task" state="done" open={false} onOpenChange={jest.fn()}>
        Hidden
      </RdsCompAiTaskCard>,
    );
    fireEvent.click(header());
    expect(header()).toHaveAttribute('aria-expanded', 'false');
  });

  it('disables the header when open is controlled without onOpenChange', () => {
    render(
      <RdsCompAiTaskCard label="Task" state="done" open={false}>
        Hidden
      </RdsCompAiTaskCard>,
    );
    expect(header()).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders actions and result', () => {
    render(
      <RdsCompAiTaskCard
        label="Task"
        state="waiting"
        actions={<RdsButton textCase="unset">Approve</RdsButton>}
        result="Waiting on approval"
      />,
    );
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByText('Waiting on approval')).toBeInTheDocument();
  });

  it('forwards root props', () => {
    render(<RdsCompAiTaskCard label="Task" state="done" className="extra" data-testid="task-card" />);
    expect(screen.getByTestId('task-card')).toHaveClass('rds-comp-ai-task-card--done', 'extra');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <RdsCompAiTaskCard
        label="Review"
        meta="research"
        state="failed"
        elapsed="4s"
        defaultOpen
        result="Failed"
        actions={<RdsButton textCase="unset">Retry</RdsButton>}
      >
        <p>Detail</p>
      </RdsCompAiTaskCard>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});