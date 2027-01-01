import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiToolFailure from './rds-comp-ai-tool-failure';

const meta: Meta<typeof RdsCompAiToolFailure> = {
  title: 'Components/AI Assistant/Tool Failure',
  component: RdsCompAiToolFailure,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    name: 'fetch',
    target: 'https://api.example.com/v1/issues',
    error: 'ETIMEDOUT after 30000ms',
    attempt: 1,
    maxAttempts: 3,
    onRetry: fn(),
    onSkip: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiToolFailure>;

export const Default: Story = {};

export const Retrying: Story = {
  args: { attempt: 2, retrying: true },
};

export const LastAttempt: Story = {
  args: { attempt: 3 },
};

export const WithoutSkip: Story = {
  args: { onSkip: undefined },
};

export const LongErrorMessage: Story = {
  args: {
    error: [
      'Error: connect ETIMEDOUT 203.0.113.10:443',
      ...Array.from({ length: 30 }, (_, index) => `    at request (node:internal/http/client:${index + 120}:17)`),
    ].join('\n'),
  },
};
