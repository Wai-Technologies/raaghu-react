import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiPermissionGrant from './rds-comp-ai-permission-grant';

const meta: Meta<typeof RdsCompAiPermissionGrant> = {
  title: 'Components/AI Assistant/Permission Grant',
  component: RdsCompAiPermissionGrant,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    title: 'Filesystem access',
    requester: 'filesystem-mcp',
    grants: ['Read and write files under the workspace', 'Run commands you have already approved', 'No network access'],
    onDeny: fn(),
    onAllowSession: fn(),
    onAllowAlways: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiPermissionGrant>;

export const Default: Story = {};

export const LongListOfPermissions: Story = {
  args: {
    title: 'Workspace access',
    requester: 'workspace-mcp',
    grants: [
      'Read files under the workspace',
      'Write files under the workspace',
      'Create and delete folders',
      'Run commands you have already approved',
      'Install packages from the configured registry',
      'Read environment variables that are not secrets',
      'Open pull requests on your behalf',
      'Comment on issues',
      'Read build logs',
      'Restart local development servers',
    ],
  },
};

export const GrantedForThisSession: Story = {
  args: { status: 'session' },
};

export const AlwaysGranted: Story = {
  args: { status: 'always' },
};

export const Denied: Story = {
  args: { status: 'denied' },
};

export const Processing: Story = {
  args: { status: 'processing' },
};
