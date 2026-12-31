import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import { useState } from 'react';
import RdsCompAiRecommendationCard, {
  type RdsAiRecommendationStatus,
  type RdsCompAiRecommendationCardProps,
} from './rds-comp-ai-recommendation-card';

const setup = (props: Partial<RdsCompAiRecommendationCardProps> = {}) =>
  render(
    <RdsCompAiRecommendationCard
      title="Summarize the report?"
      description="Use the latest pipeline data."
      onAccept={jest.fn()}
      onAlternative={jest.fn()}
      {...props}
    />,
  );

const button = (name: string) => screen.getByRole('button', { name });

describe('RdsCompAiRecommendationCard', () => {
  it('shows title, description, and confidence as text', () => {
    setup({ confidence: 'medium' });
    expect(screen.getByRole('group', { name: 'Summarize the report?' })).toBeInTheDocument();
    expect(screen.getByText('Use the latest pipeline data.')).toBeInTheDocument();
    expect(screen.getByText('Medium confidence')).toBeInTheDocument();
  });

  it('calls accept and alternative handlers', () => {
    const onAccept = jest.fn();
    const onAlternative = jest.fn();
    setup({ onAccept, onAlternative });
    fireEvent.click(button('Accept'));
    fireEvent.click(button('Alternative'));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onAlternative).toHaveBeenCalledTimes(1);
  });

  it('blocks duplicate accept clicks while async accept is pending', async () => {
    let finish = () => {};
    const onAccept = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    setup({ onAccept });
    const accept = button('Accept');
    fireEvent.click(accept);
    fireEvent.click(accept);
    expect(onAccept).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(accept).toBeEnabled();
  });

  it('shows a single confirmation line when accepted', () => {
    setup({ status: 'accepted' });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Recommendation accepted');
  });

  it('moves focus to confirmation after accept', () => {
    const Controlled = () => {
      const [status, setStatus] = useState<RdsAiRecommendationStatus>('open');
      return (
        <RdsCompAiRecommendationCard
          title="Export?"
          description="PDF export"
          status={status}
          onAccept={() => setStatus('accepted')}
          onAlternative={jest.fn()}
        />
      );
    };
    render(<Controlled />);
    button('Accept').focus();
    fireEvent.click(button('Accept'));
    expect(screen.getByRole('status')).toHaveFocus();
  });

  it('has displayName and passes axe', async () => {
    expect(RdsCompAiRecommendationCard.displayName).toBe('RdsCompAiRecommendationCard');
    const { container } = setup();
    expect(await axe(container)).toHaveNoViolations();
  });
});