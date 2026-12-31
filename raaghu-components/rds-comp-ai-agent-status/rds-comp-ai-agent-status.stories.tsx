import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import RdsAgentStatus from '../../raaghu-elements/rds-agent-status/rds-agent-status';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';

const meta: Meta<typeof RdsAgentStatus> = {
  title: 'Components/AI Assistant/Agent Status',
  component: RdsAgentStatus,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: {
    state: { control: 'select', options: ['working', 'waiting', 'done', 'failed'] },
    label: { control: 'text' },
    elapsed: { control: 'text' },
    ref: { control: { disable: true }, table: { disable: true } },
    trailing: { control: { disable: true }, table: { disable: true } },
  },
  args: {
    state: 'working',
    label: 'Drafting reply',
    elapsed: '0:42',
  },
};

export default meta;
type Story = StoryObj<typeof RdsAgentStatus>;

export const Default: Story = {};

export const Waiting: Story = {
  args: {
    state: 'waiting',
    label: 'Waiting for approval',
    elapsed: '1:05',
  },
};

export const Done: Story = {
  args: {
    state: 'done',
    label: 'Finished, 2 files changed',
    elapsed: undefined,
  },
};

export const Failed: Story = {
  args: {
    state: 'failed',
    label: 'Could not reach the API',
    elapsed: undefined,
  },
};

export const LongLabel: Story = {
  args: {
    state: 'working',
    label: 'Scanning repository for unused exports across all packages',
    elapsed: '2:18',
  },
  decorators: [
    (Story) => (
      <RdsBox sx={{ width: '280px', maxWidth: '100%' }}>
        <Story />
      </RdsBox>
    ),
  ],
};

const CHANGING_LABELS = [
  'Indexing workspace',
  'Reading open files',
  'Planning next edit',
  'Applying changes',
];

export const ChangingLabel: Story = {
  render: () => {
    const [index, setIndex] = useState(0);
    const [seconds, setSeconds] = useState(0);

    useEffect(() => {
      const tick = window.setInterval(() => setSeconds((value) => value + 1), 1000);
      return () => window.clearInterval(tick);
    }, []);

    useEffect(() => {
      const cycle = window.setInterval(
        () => setIndex((value) => (value + 1) % CHANGING_LABELS.length),
        2800,
      );
      return () => window.clearInterval(cycle);
    }, []);

    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    const elapsed = `${minutes}:${remainder.toString().padStart(2, '0')}`;

    return (
      <RdsAgentStatus state="working" label={CHANGING_LABELS[index]} elapsed={elapsed} />
    );
  },
  parameters: {
    controls: { disable: true },
  },
};