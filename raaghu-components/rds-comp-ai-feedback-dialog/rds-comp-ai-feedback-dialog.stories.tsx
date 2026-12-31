import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';
import RdsCompAiMessageActions from '../rds-comp-ai-message-actions/rds-comp-ai-message-actions';
import RdsCompAiFeedbackDialog, { type RdsCompAiFeedbackDialogProps } from './rds-comp-ai-feedback-dialog';

const WithMessageActions = ({ open, onClose, onSubmit, ...props }: RdsCompAiFeedbackDialogProps) => {
  const [isOpen, setOpen] = useState(open);
  return (
    <>
      <RdsCompAiMessageActions
        actions={['like', 'dislike']}
        onReactionChange={(reaction) => setOpen(reaction === 'dislike')}
      />
      <RdsCompAiFeedbackDialog
        {...props}
        open={isOpen}
        onClose={() => {
          setOpen(false);
          onClose?.();
        }}
        onSubmit={onSubmit}
      />
    </>
  );
};

const meta: Meta<typeof RdsCompAiFeedbackDialog> = {
  title: 'Components/AI Assistant/Feedback Dialog',
  component: RdsCompAiFeedbackDialog,
  parameters: { layout: 'padded', status: { type: 'beta' }, docs: { story: { inline: false, height: '24rem' } } },
  tags: ['autodocs'],
  argTypes: { onClose: { action: 'close' }, onSubmit: { action: 'submit' } },
  args: { open: true },
  render: (args) => <WithMessageActions key={`${args.open}`} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsCompAiFeedbackDialog>;

const body = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

export const Default: Story = {};

export const ReasonsSelected: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await body(canvasElement).findByRole('button', { name: 'Not factual' }));
    await userEvent.click(await body(canvasElement).findByRole('button', { name: 'Too long' }));
  },
};

export const WithNote: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.type(await body(canvasElement).findByRole('textbox'), 'The dates in the answer are wrong.');
  },
};

export const Sending: Story = {
  args: { loading: true },
};

export const Sent: Story = {
  args: { submitted: true },
};

export const SmallScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
};
