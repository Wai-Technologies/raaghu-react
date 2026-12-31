import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiQuestionFlow, { type RdsCompAiQuestionFlowStep } from './rds-comp-ai-question-flow';

const STEPS: RdsCompAiQuestionFlowStep[] = [
  {
    id: 'goal',
    question: 'What do you want to accomplish?',
    description: 'This helps tailor the next steps.',
    options: [
      { id: 'research', label: 'Research a topic' },
      { id: 'draft', label: 'Draft content' },
      { id: 'code', label: 'Write or review code' },
    ],
  },
  {
    id: 'depth',
    question: 'How deep should we go?',
    options: [
      { id: 'quick', label: 'Quick overview' },
      { id: 'balanced', label: 'Balanced detail' },
      { id: 'deep', label: 'Deep dive' },
    ],
  },
  {
    id: 'format',
    question: 'Which output format do you prefer?',
    options: [
      { id: 'bullets', label: 'Bullet list' },
      { id: 'prose', label: 'Short prose' },
      { id: 'table', label: 'Table' },
    ],
  },
  {
    id: 'tools',
    question: 'Which capabilities should we use?',
    description: 'Pick all that apply.',
    selectionMode: 'multiple',
    minSelections: 1,
    maxSelections: 3,
    options: [
      { id: 'search', label: 'Web search' },
      { id: 'files', label: 'Project files' },
      { id: 'run', label: 'Run commands' },
    ],
  },
];

const meta: Meta<typeof RdsCompAiQuestionFlow> = {
  title: 'Components/AI Assistant/Question Flow',
  component: RdsCompAiQuestionFlow,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    steps: STEPS,
    onComplete: fn(),
    defaultStepIndex: 0,
  },
  argTypes: {
    onComplete: { control: false, table: { disable: true } },
    choice: { control: false, table: { disable: true } },
    defaultValue: { control: false, table: { disable: true } },
    defaultStepIndex: { control: { type: 'number', min: 0, max: STEPS.length - 1 } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiQuestionFlow>;

export const Default: Story = {};

export const MiddleQuestion: Story = {
  args: {
    defaultStepIndex: 1,
    defaultValue: { goal: ['research'] },
  },
};

export const LastQuestion: Story = {
  args: {
    defaultStepIndex: STEPS.length - 1,
    defaultValue: { goal: ['research'], depth: ['balanced'], format: ['bullets'] },
  },
};

export const MultipleChoice: Story = {
  args: {
    defaultStepIndex: STEPS.length - 1,
    defaultValue: { goal: ['code'], depth: ['deep'], format: ['table'] },
  },
};

export const Submitting: Story = {
  args: {
    defaultStepIndex: STEPS.length - 1,
    defaultValue: { goal: ['draft'], depth: ['quick'], format: ['prose'], tools: ['search'] },
    onComplete: () => new Promise(() => {}),
  },
};

export const Finished: Story = {
  args: {
    onComplete: undefined,
    choice: {
      goal: ['research'],
      depth: ['balanced'],
      format: ['bullets'],
      tools: ['search', 'files'],
    },
  },
};