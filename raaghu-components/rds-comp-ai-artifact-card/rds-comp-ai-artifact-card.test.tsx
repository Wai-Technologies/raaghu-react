import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompAiArtifactCard from './rds-comp-ai-artifact-card';

describe('RdsCompAiArtifactCard', () => {
  it('shows writing state with word count hidden from AT', () => {
    render(
      <RdsCompAiArtifactCard
        title="Draft RFC"
        meta="Document · v1"
        generating
        words={120}
      />,
    );
    expect(screen.getByText('Draft RFC')).toBeInTheDocument();
    expect(screen.getByText('Writing')).toBeInTheDocument();
    expect(screen.getByText('120 words')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows meta when not generating', () => {
    render(
      <RdsCompAiArtifactCard
        title="Draft RFC"
        meta="Document · v3 · just now"
        generating={false}
      />,
    );
    expect(screen.getByText('Document · v3 · just now')).toBeInTheDocument();
    expect(screen.queryByText('Writing')).not.toBeInTheDocument();
  });

  it('renders as a button when clickable', () => {
    const onClick = jest.fn();
    render(
      <RdsCompAiArtifactCard
        title="Plan"
        meta="Done"
        onClick={onClick}
      />,
    );
    const button = screen.getByRole('button', { name: /Plan/i });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has displayName and passes axe', async () => {
    expect(RdsCompAiArtifactCard.displayName).toBe('RdsCompAiArtifactCard');
    const { container } = render(
      <RdsCompAiArtifactCard title="Plan" meta="v1" onClick={jest.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});