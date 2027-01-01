import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiElicitationForm, { type RdsAiElicitationField } from './rds-comp-ai-elicitation-form';

const REPOSITORY: RdsAiElicitationField = {
  name: 'repository',
  label: 'Repository',
  type: 'text',
  required: true,
  placeholder: 'owner/name',
  validate: (value) => (String(value).includes('/') ? undefined : 'Use the form owner/name'),
};

const VISIBILITY: RdsAiElicitationField = {
  name: 'visibility',
  label: 'Visibility',
  type: 'choice',
  options: [
    { value: 'public', label: 'Public' },
    { value: 'private', label: 'Private' },
  ],
};

const NOTIFY: RdsAiElicitationField = { name: 'notify', label: 'Notify watchers', type: 'toggle' };

const FILLED = { repository: 'raaghu/release-notes', visibility: 'private', notify: true };

const meta: Meta<typeof RdsCompAiElicitationForm> = {
  title: 'Components/AI Assistant/Elicitation Form',
  component: RdsCompAiElicitationForm,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    title: 'github-mcp',
    message: 'Confirm where the release notes should be published before the tool runs.',
    fields: [REPOSITORY, VISIBILITY],
    onSend: fn(),
    onDecline: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiElicitationForm>;

export const Default: Story = {};

export const AllFieldTypes: Story = {
  args: { fields: [REPOSITORY, VISIBILITY, NOTIFY], defaultValue: FILLED },
};

export const ValidationError: Story = {
  args: { defaultValue: { repository: 'release-notes' } },
};

export const Sending: Story = {
  args: { fields: [REPOSITORY, VISIBILITY, NOTIFY], defaultValue: FILLED, status: 'sending' },
};

export const Sent: Story = {
  args: { fields: [REPOSITORY, VISIBILITY, NOTIFY], defaultValue: FILLED, status: 'sent' },
};

export const Declined: Story = {
  args: { status: 'declined' },
};
