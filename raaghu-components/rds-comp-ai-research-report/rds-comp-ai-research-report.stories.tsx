import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiResearchReport, { type RdsAiReportSection, type RdsAiReportSectionStatus } from './rds-comp-ai-research-report';

const TITLES = ['Introduction', 'Market size', 'Main competitors', 'Customer needs', 'Risks', 'Recommendations'];

const sections = (statuses: RdsAiReportSectionStatus[], titles = TITLES): RdsAiReportSection[] =>
  titles.map((title, index) => ({
    id: `s${index}`,
    title,
    status: statuses[index] ?? 'waiting',
    sources: statuses[index] === 'done' ? (index % 3) + 2 : statuses[index] === 'writing' ? 1 : undefined,
  }));

const meta: Meta<typeof RdsCompAiResearchReport> = {
  title: 'Components/AI Assistant/Research Report',
  component: RdsCompAiResearchReport,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    title: 'Electric bikes in Europe: market report',
    sections: sections(['done', 'done', 'done', 'writing']),
    labels: {
      of: 'of',
      sections: 'sections',
      progress: 'Report progress',
      list: 'Report sections',
      waiting: 'Waiting',
      writing: 'Writing',
      done: 'Done',
      source: 'source',
      sourcesPlural: 'sources',
    },
  },
  argTypes: {
    title: { control: 'text', description: 'Report title.' },
    sections: { control: 'object', description: 'Sections: `id`, `title`, `status` (`waiting`, `writing` or `done`) and `sources` (number).' },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    onSectionClick: { table: { disable: true } },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiResearchReport>;

export const JustStarted: Story = {
  args: { sections: sections(['writing']) },
};

export const Writing: Story = {};

export const Finished: Story = {
  args: { sections: sections(TITLES.map(() => 'done')) },
};

export const ManySections: Story = {
  args: {
    sections: sections(
      ['done', 'done', 'done', 'done', 'done', 'writing'],
      [...TITLES.slice(0, 5), 'Pricing', 'Distribution channels', 'Regulation by country', 'Five-year forecast', 'Appendix: data sources and methods'],
    ),
  },
};

export const ClickableSections: Story = {
  args: { onSectionClick: fn() },
};
