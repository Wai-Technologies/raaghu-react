import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import RdsCompAiComputerUse, { type RdsCompAiComputerUseProps } from './rds-comp-ai-computer-use';

const page = (
  <RdsBox sx={{ p: 'var(--rds-spacing-sm)' }}>
    {['35%', '100%', '80%', '65%', '25%', '75%'].map((width) => (
      <RdsSkeleton key={width} variant="text" width={width} />
    ))}
  </RdsBox>
);

const meta: Meta<typeof RdsCompAiComputerUse> = {
  title: 'Components/AI Assistant/Computer Use',
  component: RdsCompAiComputerUse,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    url: 'github.com/Wai-Technologies/raaghu-react/issues',
    children: page,
    steps: [
      { x: 20, y: 15, action: 'click', target: 'the Issues tab' },
      { x: 55, y: 35, action: 'type', target: '"cursor trail" in the search field' },
      { x: 30, y: 60, action: 'click', target: 'the first result' },
      { x: 65, y: 85, action: 'scroll', target: 'to the repro steps' },
    ],
    currentStep: 2,
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiComputerUse>;

export const Default: Story = {};

export const FirstStep: Story = {
  args: { currentStep: 0 },
};

export const LastStep: Story = {
  args: { currentStep: 3 },
};

export const NoSteps: Story = {
  args: { steps: [] },
};

const Playing = (args: RdsCompAiComputerUseProps) => {
  const [current, setCurrent] = useState(0);
  const total = args.steps?.length ?? 0;

  useEffect(() => {
    const timer = setInterval(() => setCurrent((value) => (value + 1) % total), 1500);
    return () => clearInterval(timer);
  }, [total]);

  return <RdsCompAiComputerUse {...args} currentStep={current} />;
};

export const PlayingThroughSteps: Story = {
  render: (args) => <Playing {...args} />,
};

export const SmallScreen: Story = {
  name: 'Small screen',
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
};
