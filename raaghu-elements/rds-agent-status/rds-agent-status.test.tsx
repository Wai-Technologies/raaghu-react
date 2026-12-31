import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsAgentStatus from './rds-agent-status';

jest.mock('./rds-agent-status.scss', () => ({}));

describe('RdsAgentStatus', () => {
  it('renders the label and working state', () => {
    render(
      <RdsAgentStatus state="working" label="Drafting reply" elapsed="0:12" />,
    );
    expect(screen.getByText('Drafting reply')).toBeInTheDocument();
    expect(screen.getByText('0:12')).toBeInTheDocument();
    expect(screen.getByText('Working')).toBeInTheDocument();
  });

  it('hides elapsed for done and failed states', () => {
    const { rerender } = render(
      <RdsAgentStatus state="done" label="Complete" elapsed="0:12" />,
    );
    expect(screen.queryByText('0:12')).not.toBeInTheDocument();

    rerender(<RdsAgentStatus state="failed" label="Failed task" elapsed="0:12" />);
    expect(screen.queryByText('0:12')).not.toBeInTheDocument();
  });

  it('marks elapsed as hidden from assistive technology', () => {
    render(<RdsAgentStatus state="waiting" label="Hold" elapsed="0:03" />);
    const elapsed = screen.getByText('0:03');
    expect(elapsed).toHaveAttribute('aria-hidden', 'true');
  });

  it('exposes a status live region', () => {
    render(<RdsAgentStatus state="waiting" label="Hold" />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('applies state modifiers', () => {
    const { container } = render(
      <RdsAgentStatus state="failed" label="Task" />,
    );
    expect(container.querySelector('.rds-agent-status--failed')).toBeInTheDocument();
  });

  it('renders custom trailing content', () => {
    render(
      <RdsAgentStatus state="working" label="Task" trailing={<span>custom</span>} />,
    );
    expect(screen.getByText('custom')).toBeInTheDocument();
  });

  it('has displayName', () => {
    expect(RdsAgentStatus.displayName).toBe('RdsAgentStatus');
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <RdsAgentStatus state="working" label="Drafting" elapsed="0:01" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});