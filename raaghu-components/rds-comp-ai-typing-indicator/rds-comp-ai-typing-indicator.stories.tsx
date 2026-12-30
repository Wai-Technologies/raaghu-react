import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import RdsAvatar from '../../raaghu-elements/rds-avatar/rds-avatar';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiTypingIndicator from './rds-comp-ai-typing-indicator';

const meta: Meta<typeof RdsCompAiTypingIndicator> = {
  title: 'Components/AI Assistant/Typing Indicator',
  component: RdsCompAiTypingIndicator,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['bubble', 'bare'] },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    label: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiTypingIndicator>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status', { name: 'Assistant is typing' })).toBeVisible();
  },
};

export const Bare: Story = {
  args: { variant: 'bare' },
};

export const Sizes: Story = {
  render: (args) => (
    <RdsBox sx={{ display: 'flex', alignItems: 'center', gap: 'var(--rds-spacing-md)' }}>
      <RdsCompAiTypingIndicator {...args} size="small" />
      <RdsCompAiTypingIndicator {...args} size="medium" />
      <RdsCompAiTypingIndicator {...args} size="large" />
    </RdsBox>
  ),
};

export const InsideAChatMessage: Story = {
  render: (args) => (
    <RdsBox sx={{ display: 'flex', alignItems: 'center', gap: 'var(--rds-spacing-sm)' }}>
      <RdsAvatar alt="Assistant" size="small">
        AI
      </RdsAvatar>
      <RdsCompAiTypingIndicator {...args} />
    </RdsBox>
  ),
};

export const ReducedMotion: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Turn on "reduce motion" in your system settings: the dots stay still.',
      },
    },
  },
};
