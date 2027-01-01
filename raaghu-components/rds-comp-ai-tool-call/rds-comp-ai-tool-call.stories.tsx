import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiToolFailure from '../rds-comp-ai-tool-failure/rds-comp-ai-tool-failure';
import RdsCompAiToolCall from './rds-comp-ai-tool-call';

const INPUT = { query: 'Q3 sales report', limit: 3 };
const OUTPUT = { results: [{ title: 'Q3 revenue', change: '+12%' }] };

const meta: Meta<typeof RdsCompAiToolCall> = {
  title: 'Components/AI Assistant/Tool Call',
  component: RdsCompAiToolCall,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { name: 'search', title: 'Search', status: 'complete', input: INPUT, output: OUTPUT },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiToolCall>;

export const Running: Story = {
  args: { status: 'running', output: undefined },
};

export const Completed: Story = {};

export const Failed: Story = {
  args: { status: 'error', output: undefined, errorText: 'The search service did not respond.' },
};

export const FailedWithRetry: Story = {
  args: {
    status: 'error',
    output: undefined,
    failure: (
      <RdsCompAiToolFailure name="search" error="The search service did not respond." attempt={1} maxAttempts={3} onRetry={fn()} onSkip={fn()} />
    ),
  },
};

export const OpenWithRequestAndResult: Story = {
  args: { defaultOpen: true },
};

export const LongResult: Story = {
  args: {
    defaultOpen: true,
    output: Array.from({ length: 40 }, (_, index) => `${index + 1}. Matching line in the sales report`).join('\n'),
  },
};

export const SeveralToolCalls: Story = {
  render: () => (
    <>
      <RdsCompAiToolCall name="search" title="Search" status="complete" input={INPUT} output={OUTPUT} />
      <RdsCompAiToolCall name="read_file" title="Read file" status="error" input="report.pdf" errorText="File not found." />
      <RdsCompAiToolCall name="calculate" title="Calculate" status="running" input="revenue - cost" />
    </>
  ),
};
