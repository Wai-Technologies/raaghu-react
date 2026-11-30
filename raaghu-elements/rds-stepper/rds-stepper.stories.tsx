import type { ArgTypes, Meta, StoryObj } from '@storybook/react-vite';
import RdsStepper from './rds-stepper';

const meta: Meta<typeof RdsStepper> = {
  title: 'Elements/Stepper',
  component: RdsStepper,
  parameters: {
        status: { type: 'stable' },
    layout: 'centered',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    currentStep: {
      control: { type: 'number' },
    },
    steps: {
      control: { disable: true },
    },
    direction: {
      control: { type: 'select' },
      options: ['horizontal', 'vertical'],
    },
    showContent: {
      control: 'boolean',
      description: 'Shows the content of the active step',
    },
    alternativeLabel: {
      control: { type: 'boolean' },
      description: 'Places each step label below its icon (horizontal and vertical)',
    },
    nonLinear: {
      control: { type: 'boolean' },
    },
    ref: { control: { disable: true }, table: { disable: true } },
    component: { control: { disable: true }, table: { disable: true } },
    // `slots` and `slotProps` are not part of RdsStepperProps; spread so the hidden-control entries are kept.
    ...({
      slots: { control: { disable: true }, table: { disable: true } },
      slotProps: { control: { disable: true }, table: { disable: true } },
    } satisfies ArgTypes),
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const steps = [
  { label: 'Select campaign settings', content: 'Choose the campaign name, budget and schedule.' },
  { label: 'Create an ad group', content: 'Group your ads by theme and set the target audience.' },
  { label: 'Create an ad', content: 'Write the headline and description for your ad.' },
];

export const Default: Story = {
  args: {
  currentStep: 1,
    steps: steps,
  },
};

export const FirstStep: Story = {
  args: {
  currentStep: 0,
    steps: steps,
  },
};

export const LastStep: Story = {
  args: {
  currentStep: 2,
    steps: steps,
  },
};

export const Completed: Story = {
  args: {
  currentStep: 3,
    steps: steps,
  },
};

export const Vertical: Story = {
  args: {
  currentStep: 1,
  direction: 'vertical',
    steps: steps,
  },
};

export const AlternativeLabel: Story = {
  args: {
  currentStep: 1,
    alternativeLabel: true,
    steps: steps,
  },
};

export const NonLinear: Story = {
  args: {
  currentStep: 1,
    nonLinear: true,
    steps: steps,
  },
};

export const WithOptionalSteps: Story = {
  args: {
    currentStep: 1,
    steps: [
      { label: 'Select campaign settings' },
      { label: 'Create an ad group', optional: true },
      { label: 'Create an ad' },
    ],
  },
};

export const WithErrors: Story = {
  args: {
    currentStep: 1,
    steps: [
      { label: 'Select campaign settings' },
      { label: 'Create an ad group', error: true },
      { label: 'Create an ad' },
    ],
  },
};


