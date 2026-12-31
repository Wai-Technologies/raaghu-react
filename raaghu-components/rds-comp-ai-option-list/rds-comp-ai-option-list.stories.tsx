import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { useState } from 'react';
import RdsCompAiOptionList from './rds-comp-ai-option-list';
import type { RdsCompAiOptionListOption } from './rds-comp-ai-option-list';

const FRAMEWORKS: readonly RdsCompAiOptionListOption[] = [
  { id: 'react', label: 'React', description: 'Component-based UI library.' },
  { id: 'vue', label: 'Vue', description: 'Progressive framework.' },
  { id: 'angular', label: 'Angular', description: 'Full-featured platform.', disabled: true },
  { id: 'svelte', label: 'Svelte', description: 'Compile-time optimized UI.' },
];

const CHECKS: readonly RdsCompAiOptionListOption[] = [
  { id: 'lint', label: 'Lint', description: 'Run ESLint on changed packages.' },
  { id: 'typecheck', label: 'Typecheck', description: 'Run the TypeScript project references build.' },
  { id: 'unit', label: 'Unit tests', description: 'Run Jest for affected components.' },
  { id: 'storybook', label: 'Storybook', description: 'Smoke-test stories in CI.' },
];

const meta: Meta<typeof RdsCompAiOptionList> = {
  title: 'Components/AI Assistant/Option List',
  component: RdsCompAiOptionList,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    options: FRAMEWORKS,
    'aria-label': 'Which framework should we scaffold?',
    onConfirm: fn(),
  },
  argTypes: {
    onConfirm: { control: false, table: { disable: true } },
    onSelectionChange: { control: false, table: { disable: true } },
    choice: { control: false, table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiOptionList>;

export const Default: Story = {};

export const Multiple: Story = {
  args: {
    options: CHECKS,
    selectionMode: 'multiple',
    'aria-label': 'Which checks should run before deploy?',
    defaultValue: ['lint', 'typecheck'],
    maxSelections: 3,
  },
};

export const MinAndMaxSelections: Story = {
  args: {
    options: CHECKS,
    selectionMode: 'multiple',
    minSelections: 2,
    maxSelections: 2,
    'aria-label': 'Pick exactly two checks',
  },
};

export const DisplayOnly: Story = {
  args: {
    onConfirm: undefined,
    'aria-label': 'Suggested options',
  },
};

export const Receipt: Story = {
  args: {
    choice: ['react'],
    onConfirm: undefined,
    'aria-label': 'Your answer',
  },
};

export const EmptyReceipt: Story = {
  args: {
    choice: [],
    onConfirm: undefined,
    'aria-label': 'Your answer',
  },
};

export const InteractiveReceipt: Story = {
  render: (args) => {
    const [choice, setChoice] = useState<readonly string[] | undefined>(undefined);
    return (
      <RdsCompAiOptionList
        {...args}
        choice={choice}
        onConfirm={async (ids) => {
          await new Promise((resolve) => window.setTimeout(resolve, 400));
          setChoice(ids);
        }}
      />
    );
  },
  args: {
    selectionMode: 'multiple',
    options: CHECKS,
    maxSelections: 2,
    'aria-label': 'Select checks, then confirm',
  },
  parameters: {
    controls: { exclude: ['choice', 'onConfirm'] },
  },
};

export const LongLabels: Story = {
  args: {
    options: [
      {
        id: 'a',
        label: 'Generate an integration test suite for the authentication callback handler',
        description:
          'Covers social login, token refresh failures, and the redirect URI allow list validation path.',
      },
      {
        id: 'b',
        label: 'Refactor the message composer layout for narrow screens',
        description: 'Keeps attachments, dictation, and model picker usable at 320px width.',
      },
    ],
  },
};