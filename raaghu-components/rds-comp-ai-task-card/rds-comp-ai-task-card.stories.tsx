import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCompAiTaskCard from './rds-comp-ai-task-card';

const TRANSCRIPT = (
  <>
    <p>Read the runtime entry point.</p>
    <p>Checked the thread lifecycle.</p>
  </>
);

const meta: Meta<typeof RdsCompAiTaskCard> = {
  title: 'Components/AI Assistant/Task Card',
  component: RdsCompAiTaskCard,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: {
    result: { control: false, table: { disable: true } },
  },
  args: {
    label: 'Review the runtime',
    meta: 'research',
    state: 'working',
    elapsed: '1.8s',
    children: TRANSCRIPT,
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiTaskCard>;

export const Default: Story = {};

export const Working: Story = {
  args: { state: 'working', elapsed: '1.8s' },
};

export const DoneWithResult: Story = {
  args: {
    state: 'done',
    elapsed: '4.2s',
    result: 'Found the relevant runtime path.',
  },
};

export const WaitingWithActions: Story = {
  args: {
    state: 'waiting',
    elapsed: '6.1s',
    actions: (
      <>
        <RdsButton size="small" variant="filled" textCase="unset">
          Approve
        </RdsButton>
        <RdsButton size="small" variant="outlined" textCase="unset">
          Deny
        </RdsButton>
      </>
    ),
  },
};

export const Failed: Story = {
  args: {
    state: 'failed',
    elapsed: '2.0s',
    result: 'The search service did not respond.',
  },
};

export const Cancelled: Story = {
  args: {
    state: 'cancelled',
    elapsed: '0.4s',
    meta: undefined,
  },
};

export const DetailsOpen: Story = {
  args: { defaultOpen: true },
};