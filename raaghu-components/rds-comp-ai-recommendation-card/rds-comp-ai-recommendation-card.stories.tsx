import type { Meta, StoryObj } from '@storybook/react-vite';
import type React from 'react';
import { fn } from 'storybook/test';
import { useState } from 'react';
import RdsCompAiRecommendationCard, {
  type RdsAiRecommendationStatus,
} from './rds-comp-ai-recommendation-card';

const STORY_FRAME_STYLE: React.CSSProperties = {
  width: 'min(100%, 360px)',
};

const withCardWidth = (Story: React.ComponentType) => (
  <div style={STORY_FRAME_STYLE}>
    <Story />
  </div>
);

const meta: Meta<typeof RdsCompAiRecommendationCard> = {
  title: 'Components/AI Assistant/Recommendation Card',
  component: RdsCompAiRecommendationCard,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  decorators: [withCardWidth],
  argTypes: {
    status: { control: 'select', options: ['open', 'accepting', 'accepted'] },
    confidence: { control: 'inline-radio', options: ['high', 'medium', 'low'] },
    onAccept: { control: false, table: { disable: true } },
    onAlternative: { control: false, table: { disable: true } },
  },
  args: {
    title: 'Summarize the Q3 pipeline report',
    description: 'Group deals by stage and highlight accounts at risk of slipping this quarter.',
    confidence: 'high',
    status: 'open',
    onAccept: fn(),
    onAlternative: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiRecommendationCard>;

export const Default: Story = {};

export const HighConfidence: Story = {
  args: { confidence: 'high' },
};

export const MediumConfidence: Story = {
  args: { confidence: 'medium' },
};

export const LowConfidence: Story = {
  args: { confidence: 'low' },
};

export const Accepting: Story = {
  args: { status: 'accepting' },
};

export const Accepted: Story = {
  args: { status: 'accepted' },
};

export const InteractiveAccept: Story = {
  render: () => {
    const [status, setStatus] = useState<RdsAiRecommendationStatus>('open');

    return (
      <RdsCompAiRecommendationCard
        title="Export thread as PDF"
        description="Include assistant summaries and cited sources in a single downloadable file."
        confidence="high"
        status={status}
        onAccept={() =>
          new Promise<void>((resolve) => {
            setStatus('accepting');
            window.setTimeout(() => {
              setStatus('accepted');
              resolve();
            }, 1200);
          })
        }
        onAlternative={() => setStatus('open')}
      />
    );
  },
  parameters: { controls: { disable: true } },
};