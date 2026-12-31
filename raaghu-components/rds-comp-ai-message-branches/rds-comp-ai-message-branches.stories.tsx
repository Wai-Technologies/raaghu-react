import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiMarkdown from '../rds-comp-ai-markdown/rds-comp-ai-markdown';
import RdsCompAiMessageActions from '../rds-comp-ai-message-actions/rds-comp-ai-message-actions';
import RdsCompAiMessageBranches, { type RdsCompAiMessageBranchesProps } from './rds-comp-ai-message-branches';

const Controlled = ({ index: initial, onIndexChange, ...props }: RdsCompAiMessageBranchesProps) => {
  const [index, setIndex] = useState(initial);
  return (
    <RdsCompAiMessageBranches
      {...props}
      index={index}
      onIndexChange={(next) => {
        setIndex(next);
        onIndexChange?.(next);
      }}
    />
  );
};

const ANSWERS = [
  'Revenue grew **12%** over the previous quarter.',
  'Sales rose by 12% while costs stayed flat.',
  'This quarter was **12%** stronger than the last one.',
];

const ChatMessage = () => {
  const [index, setIndex] = useState(ANSWERS.length - 1);
  return (
    <>
      <RdsCompAiMarkdown>{ANSWERS[index]}</RdsCompAiMarkdown>
      <RdsCompAiMessageBranches index={index} total={ANSWERS.length} onIndexChange={setIndex} />
      <RdsCompAiMessageActions actions={['copy', 'like', 'dislike', 'regenerate']} copyText={ANSWERS[index]} />
    </>
  );
};

const meta: Meta<typeof RdsCompAiMessageBranches> = {
  title: 'Components/AI Assistant/Message Branches',
  component: RdsCompAiMessageBranches,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { index: 1, total: 3 },
  render: (args) => <Controlled key={`${args.index}-${args.total}`} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsCompAiMessageBranches>;

export const Default: Story = {};

export const FirstVersion: Story = {
  args: { index: 0 },
};

export const LastVersion: Story = {
  args: { index: 2 },
};

export const SingleVersionHidden: Story = {
  args: { index: 0, total: 1 },
};

export const InsideAChatMessage: Story = {
  render: () => <ChatMessage />,
};
