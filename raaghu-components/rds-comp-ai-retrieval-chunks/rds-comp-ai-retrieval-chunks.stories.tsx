import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiRetrievalChunks, { type RdsAiRetrievalChunk } from './rds-comp-ai-retrieval-chunks';

const CHUNKS: RdsAiRetrievalChunk[] = [
  {
    id: 'c1',
    source: 'Employee handbook.pdf',
    location: 'Page 12',
    score: 0.92,
    text: 'Employees can work remotely up to three days a week, as agreed with their manager.',
  },
  {
    id: 'c2',
    source: 'Remote work policy.docx',
    location: 'Section 2.1',
    score: 0.81,
    text: 'Remote days must be recorded in the HR portal by the end of each week.',
  },
  {
    id: 'c3',
    source: 'IT security guide.pdf',
    location: 'Page 4',
    score: 0.64,
    text: 'When working from home, connect to the company network through the VPN only.',
  },
];

const LONG_TEXT =
  'Employees can work remotely up to three days a week, as agreed with their manager. Remote days must be planned at least one week ahead and recorded in the HR portal. Managers may ask for team days in the office for planning, training or customer visits, and employees are expected to attend those in person. Equipment for home working, including a laptop, monitor and headset, is provided by the company and must be returned when the employee leaves. Costs for internet and electricity are covered by the monthly home-working allowance described in section 5 of this handbook.';

const meta: Meta<typeof RdsCompAiRetrievalChunks> = {
  title: 'Components/AI Assistant/Retrieval Chunks',
  component: RdsCompAiRetrievalChunks,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    query: 'remote work policy',
    chunks: CHUNKS,
    status: 'complete',
    labels: {
      query: 'Searched for',
      searching: 'Searching',
      chunk: 'passage',
      chunks: 'passages',
      noResults: 'No passages found',
      failed: 'Search failed',
      list: 'Retrieved passages',
      score: 'Relevance score',
      showMore: 'Show more',
      showLess: 'Show less',
    },
  },
  argTypes: {
    query: { control: 'text', description: 'Search text shown in the pill.' },
    chunks: { control: 'object', description: 'Passages found: `id`, `text`, `source`, `location` and `score` (0 to 1).' },
    status: {
      control: 'select',
      options: ['running', 'complete', 'error'],
      description: 'Search state. `complete` with no passages shows "No passages found".',
    },
    previewLength: { control: 'number', description: 'Passages longer than this many characters are shortened, with a Show more button.' },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiRetrievalChunks>;

export const Default: Story = {};

export const Searching: Story = {
  args: { status: 'running', chunks: [] },
};

export const Results: Story = {
  args: { chunks: [...CHUNKS, { id: 'c4', source: 'Benefits overview.pdf', location: 'Page 8', score: 0.41, text: 'The home-working allowance is paid monthly with your salary.' }] },
};

export const SingleResult: Story = {
  args: { chunks: [CHUNKS[0]] },
};

export const LongPassage: Story = {
  args: { chunks: [{ ...CHUNKS[0], id: 'long', text: LONG_TEXT }, CHUNKS[1]] },
};

export const NoResults: Story = {
  args: { query: 'parking rules for visitors', chunks: [] },
};
