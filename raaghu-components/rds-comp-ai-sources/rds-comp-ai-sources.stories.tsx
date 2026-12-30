import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import RdsCompAiSources, { RdsCompAiInlineCitation, type RdsAiSource } from './rds-comp-ai-sources';

const SOURCES: RdsAiSource[] = [
  {
    id: 'report',
    title: 'Q3 sales report',
    url: 'https://www.example.com/reports/q3',
    description: 'Revenue grew 12% over the previous quarter while costs stayed flat.',
    author: 'Finance team',
    date: '12 Oct 2026',
  },
  {
    id: 'blog',
    title: 'What changed for customers this quarter',
    url: 'https://blog.example.com/q3-changes',
    description: 'A short summary of the three biggest changes.',
  },
  {
    id: 'notes',
    title: 'Planning notes.pdf',
    description: 'Internal notes from the planning meeting.',
    author: 'A. Sharma',
  },
];

const meta: Meta<typeof RdsCompAiSources> = {
  title: 'Components/AI Assistant/Sources',
  component: RdsCompAiSources,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { sources: SOURCES },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiSources>;

export const SourcesClosed: Story = {};

export const SourcesOpenGrid: Story = {
  args: { defaultOpen: true },
};

export const SourcesOpenList: Story = {
  args: { defaultOpen: true, layout: 'list' },
};

export const DocumentSource: Story = {
  args: { defaultOpen: true, sources: [SOURCES[2]] },
};

export const InlineCitation: Story = {
  render: () => (
    <p>
      Revenue grew 12% this quarter.
      <RdsCompAiInlineCitation index={1} source={SOURCES[0]} />
    </p>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Source 1: Q3 sales report' }));
    await expect(canvas.getByRole('link', { name: /Open source/ })).toBeVisible();
  },
};

export const CitationsWithSources: Story = {
  render: (args) => (
    <>
      <p>
        Revenue grew 12% this quarter.
        <RdsCompAiInlineCitation index={1} source={SOURCES[0]} /> Customers saw three main changes.
        <RdsCompAiInlineCitation index={2} source={SOURCES[1]} /> More work is planned.
        <RdsCompAiInlineCitation index={3} source={SOURCES[2]} />
      </p>
      <RdsCompAiSources {...args} />
    </>
  ),
};
