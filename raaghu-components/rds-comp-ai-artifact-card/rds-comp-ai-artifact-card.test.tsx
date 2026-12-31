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
    expect(screen.getByText('· 120 words')).toHaveAttribute('aria-hidden', 'true');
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

  it('keeps one live region so finishing is announced', () => {
    const { rerender, container } = render(<RdsCompAiArtifactCard title="Plan" meta="v2" generating words={1} />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toHaveTextContent('Writing · 1 word');
    expect(live).not.toHaveTextContent('words');
    rerender(<RdsCompAiArtifactCard title="Plan" meta="v2" />);
    expect(container.querySelector('[aria-live="polite"]')).toBe(live);
    expect(live).toHaveTextContent('v2');
  });

  it('keeps the word count out of the button name', () => {
    render(<RdsCompAiArtifactCard title="Plan" meta="v2" generating words={8} onClick={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Plan. Writing. Open document');
  });

  it('forwards sx, className, ref and custom labels', () => {
    const ref = { current: null as HTMLDivElement | HTMLButtonElement | null };
    render(
      <RdsCompAiArtifactCard
        title="Plan"
        meta="v2"
        generating
        words={3}
        fileType="code"
        labels={{ words: (count) => `${count} Wörter` }}
        className="extra"
        sx={{ opacity: 0.5 }}
        data-testid="root"
        ref={ref}
      />,
    );
    const root = screen.getByTestId('root');
    expect(root).toHaveClass('rds-comp-ai-artifact-card', 'extra');
    expect(root).toHaveStyle({ opacity: '0.5' });
    expect(root).toHaveTextContent('3 Wörter');
    expect(ref.current).toBe(root);
  });

  it('has displayName and passes axe', async () => {
    expect(RdsCompAiArtifactCard.displayName).toBe('RdsCompAiArtifactCard');
    const { container } = render(
      <RdsCompAiArtifactCard title="Plan" meta="v1" onClick={jest.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});