import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiRunActivity, { type RdsAiRunEntry } from './rds-comp-ai-run-activity';

const ENTRIES: RdsAiRunEntry[] = [
  { id: '1', note: "I'll inspect the files." },
  { id: '2', tool: { name: 'read_file', status: 'complete', input: { path: 'src/date.ts' } } },
  { id: '3', note: 'I found the issue; checking the fix.' },
  { id: '4', tool: { name: 'run_command', status: 'complete', input: { command: 'npm test' }, output: '12 tests passed' } },
];

const ANSWER = 'The fix is ready. The tests pass.';

const meta: Meta<typeof RdsCompAiRunActivity> = {
  title: 'Components/AI Assistant/Run Activity',
  component: RdsCompAiRunActivity,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { status: 'complete', entries: ENTRIES, duration: 133, onOpenChange: fn() },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiRunActivity>;

export const Running: Story = {
  args: {
    status: 'running',
    duration: undefined,
    entries: [...ENTRIES.slice(0, 3), { id: '4', tool: { name: 'run_command', status: 'running', input: { command: 'npm test' } } }],
  },
};

export const NeedsInput: Story = {
  args: { status: 'needs-input', duration: undefined, entries: ENTRIES.slice(0, 2), children: 'May I run npm test?' },
};

export const CompleteClosed: Story = {
  args: { children: ANSWER },
};

export const CompleteOpen: Story = {
  args: { children: ANSWER, defaultOpen: true },
};

export const Cancelled: Story = {
  args: { status: 'cancelled', duration: undefined, entries: ENTRIES.slice(0, 2) },
};

export const Failed: Story = {
  args: {
    status: 'failed',
    duration: undefined,
    defaultOpen: true,
    entries: [
      ENTRIES[0],
      { id: '2', tool: { name: 'read_file', status: 'error', input: { path: 'src/date.ts' }, errorText: 'File not found' } },
    ],
  },
};

export const NoEntries: Story = {
  args: { entries: [], duration: 4, children: ANSWER },
};
