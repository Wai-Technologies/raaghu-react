import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiEditMessage, { type RdsCompAiEditMessageProps } from './rds-comp-ai-edit-message';

const Controlled = ({ value, editing, onEdit, onSave, onCancel, ...props }: RdsCompAiEditMessageProps) => {
  const [message, setMessage] = useState(value);
  const [isEditing, setEditing] = useState(editing);
  return (
    <RdsCompAiEditMessage
      {...props}
      value={message}
      editing={isEditing}
      onEdit={() => {
        setEditing(true);
        onEdit?.();
      }}
      onSave={(next) => {
        setMessage(next);
        setEditing(false);
        onSave?.(next);
      }}
      onCancel={() => {
        setEditing(false);
        onCancel?.();
      }}
    />
  );
};

const meta: Meta<typeof RdsCompAiEditMessage> = {
  title: 'Components/AI Assistant/Edit Message',
  component: RdsCompAiEditMessage,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: {
    onEdit: { action: 'edit' },
    onChange: { action: 'change' },
    onSave: { action: 'save' },
    onCancel: { action: 'cancel' },
  },
  args: { value: 'Explain how the composer keeps its draft.', editing: false },
  render: (args) => <Controlled key={`${args.editing}-${args.value}`} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsCompAiEditMessage>;

export const Default: Story = {};

export const Editing: Story = {
  args: { editing: true },
};

export const EditingWithRepliesNote: Story = {
  args: { editing: true, replyCount: 3 },
};

export const EmptyText: Story = {
  args: { editing: true, value: '' },
};

export const LongMessage: Story = {
  args: { value: 'Explain how the composer keeps its draft when I switch between threads and come back later. '.repeat(5) },
};
