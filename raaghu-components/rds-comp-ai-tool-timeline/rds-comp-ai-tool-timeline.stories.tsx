import type { Meta, StoryObj } from '@storybook/react-vite';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CodeIcon from '@mui/icons-material/Code';
import { fn } from 'storybook/test';
import RdsCompAiToolTimeline, { type RdsAiTimelineStep } from './rds-comp-ai-tool-timeline';

const STEPS: RdsAiTimelineStep[] = [
  { id: '1', action: 'Thinking', target: 'planning the change', icon: <AutoAwesomeOutlinedIcon fontSize="inherit" /> },
  { id: '2', action: 'Read', target: 'thread.tsx', icon: <DescriptionOutlinedIcon fontSize="inherit" /> },
  { id: '3', action: 'Ran', target: 'npm test', icon: <CodeIcon fontSize="inherit" /> },
  { id: '4', action: 'Edited', target: 'composer.tsx', icon: <EditOutlinedIcon fontSize="inherit" /> },
];

const meta: Meta<typeof RdsCompAiToolTimeline> = {
  title: 'Components/AI Assistant/Tool Timeline',
  component: RdsCompAiToolTimeline,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { steps: STEPS, summary: 'Read 1 file, edited 1', onOpenChange: fn() },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiToolTimeline>;

export const Closed: Story = {};

export const Open: Story = {
  args: { defaultOpen: true },
};

export const Running: Story = {
  args: {
    streaming: true,
    defaultOpen: true,
    steps: [...STEPS.slice(0, 2), { id: '3', action: 'Running', target: 'npm test', icon: <CodeIcon fontSize="inherit" /> }],
  },
};

export const WithFileChanges: Story = {
  args: {
    summary: undefined,
    defaultOpen: true,
    changes: [
      { file: 'composer.tsx', added: 14, removed: 3 },
      { file: 'use-draft.ts', added: 42 },
    ],
  },
};

export const ManySteps: Story = {
  args: {
    summary: undefined,
    defaultOpen: true,
    steps: Array.from({ length: 16 }, (_, index) => ({ ...STEPS[1], id: `${index}`, target: `file-${index + 1}.tsx` })),
  },
};
