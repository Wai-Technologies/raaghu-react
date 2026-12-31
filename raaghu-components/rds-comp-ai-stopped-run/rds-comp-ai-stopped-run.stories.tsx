import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiStoppedRun from './rds-comp-ai-stopped-run';

const meta: Meta<typeof RdsCompAiStoppedRun> = {
  title: 'Components/AI Assistant/Stopped Run',
  component: RdsCompAiStoppedRun,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    children: 'The composer reads the draft from the per-thread slot, so switching threads mid-edit no longer',
    onContinue: fn(),
    onDiscard: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiStoppedRun>;

export const Default: Story = {};

export const LengthLimit: Story = {
  args: { reason: 'Length limit reached' },
};

export const Error: Story = {
  args: { reason: 'Stopped by an error' },
};

export const ContinueLoading: Story = {
  args: { loading: true },
};

export const WithoutActions: Story = {
  args: { onContinue: undefined, onDiscard: undefined },
};
