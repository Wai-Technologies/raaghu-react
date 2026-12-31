import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiMessageQueue, { type RdsCompAiMessageQueueProps } from './rds-comp-ai-message-queue';

const RUNNING = { id: 'running', text: 'Summarise last quarter’s revenue' };

const QUEUE = [
  { id: 'a', text: 'Compare it with the year before' },
  { id: 'b', text: 'List the three biggest customers' },
  { id: 'c', text: 'Draft an email to the sales team' },
];

const MANY = Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, text: `Follow-up question ${index + 1}` }));

const Controlled = ({ queue: initial, onRemove, onSendNext, ...props }: RdsCompAiMessageQueueProps) => {
  const [queue, setQueue] = useState(initial);
  return (
    <RdsCompAiMessageQueue
      {...props}
      queue={queue}
      onRemove={(message) => {
        setQueue((items) => items.filter((item) => item.id !== message.id));
        onRemove?.(message);
      }}
      onSendNext={
        onSendNext &&
        ((message) => {
          setQueue((items) => [message, ...items.filter((item) => item.id !== message.id)]);
          onSendNext(message);
        })
      }
    />
  );
};

const meta: Meta<typeof RdsCompAiMessageQueue> = {
  title: 'Components/AI Assistant/Message Queue',
  component: RdsCompAiMessageQueue,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { running: RUNNING, queue: QUEUE },
  render: (args) => <Controlled key={args.queue.length} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsCompAiMessageQueue>;

export const Default: Story = {};

export const OneQueuedMessage: Story = {
  args: { queue: QUEUE.slice(0, 1) },
};

export const ManyQueuedMessages: Story = {
  args: { queue: MANY },
};

export const EmptyQueue: Story = {
  args: { queue: [] },
};

export const LongMessage: Story = {
  args: {
    running: { id: 'running', text: 'Summarise last quarter’s revenue by region and product line. '.repeat(4) },
    queue: [{ id: 'long', text: 'Then compare every region with the year before and explain the changes. '.repeat(4) }],
  },
};

export const WithSendNext: Story = {
  argTypes: { onSendNext: { action: 'send next' } },
  args: { onSendNext: () => {} },
};
