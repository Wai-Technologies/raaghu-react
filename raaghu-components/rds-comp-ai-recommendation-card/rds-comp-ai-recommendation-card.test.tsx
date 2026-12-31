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
    fireEvent.click(button('Alternatives'));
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

  it('keeps focus on the card and announces the confirmation', () => {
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
    const card = screen.getByRole('group');
    const live = screen.getByRole('status');
    expect(live).toBeEmptyDOMElement();
    fireEvent.click(button('Accept'));
    expect(card).toHaveFocus();
    expect(screen.getByRole('status')).toBe(live);
    expect(live).toHaveTextContent('Recommendation accepted');
  });

  it('can be accepted again after a failed accept', async () => {
    setup({ onAccept: () => Promise.reject(new Error('offline')) });
    await act(async () => {
      fireEvent.click(button('Accept'));
    });
    expect(button('Accept')).toBeEnabled();
  });

  it('forwards className, ref and custom labels', () => {
    const ref = { current: null as HTMLDivElement | null };
    setup({ confidence: 'low', labels: { low: 'Unsure' }, className: 'extra', ref });
    expect(ref.current).toBe(screen.getByRole('group'));
    expect(ref.current).toHaveClass('rds-comp-ai-recommendation-card', 'extra');
    expect(screen.getByText('Unsure')).toBeInTheDocument();
  });

  it('has displayName and passes axe', async () => {
    expect(RdsCompAiRecommendationCard.displayName).toBe('RdsCompAiRecommendationCard');
    const { container } = setup();
    expect(await axe(container)).toHaveNoViolations();
  });
});