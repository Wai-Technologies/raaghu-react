import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiApprovalCard from './rds-comp-ai-approval-card';

const meta: Meta<typeof RdsCompAiApprovalCard> = {
  title: 'Components/AI Assistant/Approval Card',
  component: RdsCompAiApprovalCard,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: {
    status: { control: 'select', options: ['request', 'running', 'done', 'denied'] },
    variant: { control: 'inline-radio', options: ['default', 'destructive'] },
  },
  args: {
    title: 'Send email to the sales team?',
    subtitle: 'The assistant wants to send an email',
    description: 'The Q3 summary will be sent to 12 people.',
    onAllowOnce: fn(),
    onAlwaysAllow: fn(),
    onDeny: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiApprovalCard>;

export const Default: Story = {};

export const WithCommand: Story = {
  args: {
    title: 'Run this command?',
    subtitle: 'Terminal',
    description: undefined,
    command: 'npm install @waiin/raaghu-react',
  },
};

export const WithDetails: Story = {
  args: {
    details: [
      { label: 'To', value: 'sales@example.com' },
      { label: 'Subject', value: 'Q3 summary' },
      { label: 'Attachments', value: '1 file' },
    ],
  },
};

export const Destructive: Story = {
  args: {
    title: 'Delete 24 files?',
    subtitle: 'This cannot be undone',
    description: undefined,
    command: 'rm -rf ./reports',
    variant: 'destructive',
    onAlwaysAllow: undefined,
  },
};

export const Running: Story = {
  args: { status: 'running' },
};

export const Done: Story = {
  args: { status: 'done' },
};

export const Denied: Story = {
  args: { status: 'denied' },
};
