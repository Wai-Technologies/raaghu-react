import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiReasoningEffort, {
  type RdsAiReasoningLevel,
  type RdsCompAiReasoningEffortProps,
} from './rds-comp-ai-reasoning-effort';

const LEVELS: RdsAiReasoningLevel[] = [
  { value: 'low', label: 'Low', budget: 2000 },
  { value: 'medium', label: 'Medium', budget: 8000 },
  { value: 'high', label: 'High', budget: 32000 },
];

const Controlled = ({ value: initial, onChange, ...props }: RdsCompAiReasoningEffortProps) => {
  const [value, setValue] = useState(initial);
  return (
    <RdsCompAiReasoningEffort
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
};

const meta: Meta<typeof RdsCompAiReasoningEffort> = {
  title: 'Components/AI Assistant/Reasoning Effort',
  component: RdsCompAiReasoningEffort,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { levels: LEVELS, value: 'medium', spent: 0, disabled: false },
  render: (args) => <Controlled key={args.value} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsCompAiReasoningEffort>;

export const Default: Story = {};

export const EachLevelSelected: Story = {
  args: { spent: 1500, sx: { marginBottom: 'var(--rds-spacing-md)' } },
  render: (args) => (
    <>
      {LEVELS.map((level) => (
        <Controlled key={level.value} {...args} value={level.value} />
      ))}
    </>
  ),
};

export const PartlyUsedBudget: Story = {
  args: { spent: 3200 },
};

export const FullBudget: Story = {
  args: { spent: 8000 },
};

export const ReadOnly: Story = {
  args: { spent: 3200 },
  render: (args) => <RdsCompAiReasoningEffort {...args} onChange={undefined} />,
};

export const Disabled: Story = {
  args: { spent: 3200, disabled: true },
};
