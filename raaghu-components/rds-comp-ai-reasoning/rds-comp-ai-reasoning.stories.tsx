import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiReasoning from './rds-comp-ai-reasoning';

const TEXT =
  'The user wants a summary of the sales report.\nFirst I check which quarter they mean.\nThen I compare revenue with the previous quarter.\nFinally I list the three biggest changes.';

const STEPS = [
  { title: 'Read the report', content: 'Found revenue and cost tables.' },
  { title: 'Compare quarters', content: 'Revenue grew while costs stayed flat.' },
  { title: 'Write the summary', content: 'Picking the three biggest changes.' },
];

const meta: Meta<typeof RdsCompAiReasoning> = {
  title: 'Components/AI Assistant/Reasoning',
  component: RdsCompAiReasoning,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { children: TEXT },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiReasoning>;

export const Default: Story = {};

export const Open: Story = {
  args: { defaultOpen: true },
};

const Thinking = () => {
  const [length, setLength] = useState(0);
  const text = Array(3).fill(TEXT).join('\n');

  useEffect(() => {
    const timer = setInterval(() => setLength((value) => value + 4), 100);
    return () => clearInterval(timer);
  }, []);

  return (
    <RdsCompAiReasoning streaming={length < text.length}>
      {text.slice(0, length)}
    </RdsCompAiReasoning>
  );
};

export const Streaming: Story = {
  render: () => <Thinking />,
};

export const WithDuration: Story = {
  args: { duration: 12 },
};

export const Variants: Story = {
  render: (args) => (
    <>
      {(['outline', 'ghost', 'muted'] as const).map((variant) => (
        <RdsCompAiReasoning key={variant} {...args} variant={variant} label={variant} defaultOpen />
      ))}
    </>
  ),
};

export const StepsView: Story = {
  args: { children: undefined, steps: STEPS, activeStep: 1, defaultOpen: true },
};
