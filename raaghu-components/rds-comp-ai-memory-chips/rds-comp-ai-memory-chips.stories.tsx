import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiMemoryChips, { type RdsAiMemoryFact, type RdsCompAiMemoryChipsProps } from './rds-comp-ai-memory-chips';

const FACTS: RdsAiMemoryFact[] = [
  { id: 'f1', text: 'Prefers short answers' },
  { id: 'f2', text: 'Works as a product designer' },
  { id: 'f3', text: 'Based in Pune, India' },
  { id: 'f4', text: 'Uses React and TypeScript' },
];

const Playground = ({ facts = [], onForget, ...args }: RdsCompAiMemoryChipsProps) => {
  const [items, setItems] = useState(facts);
  return (
    <RdsCompAiMemoryChips
      {...args}
      facts={items}
      onForget={
        onForget &&
        ((fact) => {
          onForget(fact);
          setItems((current) => current.filter((item) => item.id !== fact.id));
        })
      }
    />
  );
};

const meta: Meta<typeof RdsCompAiMemoryChips> = {
  title: 'Components/AI Assistant/Memory Chips',
  component: RdsCompAiMemoryChips,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    facts: FACTS,
    onForget: fn(),
    maxLength: 60,
    emptyText: 'Nothing saved yet',
    labels: { list: 'Saved memories', forget: 'Forget', new: 'New', updated: 'Updated' },
  },
  argTypes: {
    facts: { control: 'object', description: 'Saved facts: `id`, `text` and `status` (`new`, `updated` or `existing`).' },
    maxLength: { control: 'number', description: 'Facts longer than this many characters are shortened; the full text shows in a tooltip.' },
    emptyText: { control: 'text', description: 'Message shown when there are no facts. Leave empty to show nothing.' },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    onForget: { table: { disable: true } },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
  render: (args) => <Playground key={JSON.stringify(args.facts)} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsCompAiMemoryChips>;

export const Default: Story = {};

export const NewAndUpdated: Story = {
  args: {
    facts: [
      { id: 'n1', text: 'Is planning a trip to Japan', status: 'new' },
      { id: 'u1', text: 'Now based in Bengaluru, India', status: 'updated' },
      ...FACTS.slice(0, 2),
    ],
  },
};

export const ReadOnly: Story = {
  args: { onForget: undefined },
};

export const LongText: Story = {
  args: {
    facts: [
      {
        id: 'l1',
        text: 'Prefers answers with a short summary first, then the details as a numbered list, and code examples in TypeScript',
        status: 'new',
      },
      ...FACTS.slice(0, 2),
    ],
  },
};

export const Empty: Story = {
  args: { facts: [] },
};
