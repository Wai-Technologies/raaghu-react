import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import RdsCompAiDocumentReference, { type RdsAiDocumentQuote } from './rds-comp-ai-document-reference';

const REFERENCES: RdsAiDocumentQuote[] = [
  { id: 'r1', page: 3, quote: 'Revenue grew 12% over the previous quarter, driven mainly by the northern region.' },
  { id: 'r2', page: 7, quote: 'Operating costs stayed flat because of the new supplier contracts signed in July.' },
  { id: 'r3', page: 12, quote: 'The team plans to open two new offices before the end of the financial year.' },
];

const MANY: RdsAiDocumentQuote[] = Array.from({ length: 8 }, (_, index) => ({
  id: `m${index}`,
  page: index * 4 + 2,
  quote: `Finding ${index + 1}: a short quoted sentence taken from page ${index * 4 + 2} of the report.`,
}));

const meta: Meta<typeof RdsCompAiDocumentReference> = {
  title: 'Components/AI Assistant/Document Reference',
  component: RdsCompAiDocumentReference,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { name: 'Q3 sales report.pdf', totalPages: 24, references: REFERENCES, onOpen: fn(), onChange: fn() },
  argTypes: {
    name: { control: 'text', description: 'Document name shown in the header.' },
    totalPages: { control: 'number', description: 'Total number of pages, shown next to the name.' },
    references: { control: 'object', description: 'Quoted passages: `id`, `page` and `quote`.' },
    value: { control: 'text', description: 'Id of the active reference, when the app controls it.' },
    defaultValue: { control: 'text', description: 'Id of the reference that starts active. Defaults to the first one.' },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    onChange: { table: { disable: true } },
    onOpen: { table: { disable: true } },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiDocumentReference>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Next reference' }));
    await expect(canvas.getByRole('button', { name: /^Page 7/ })).toHaveAttribute('aria-current', 'true');
  },
};

export const OneReference: Story = {
  args: { references: [REFERENCES[0]] },
};

export const ManyReferences: Story = {
  args: { name: 'Annual review 2026.pdf', totalPages: 40, references: MANY, defaultValue: 'm3' },
};

export const LongQuote: Story = {
  args: {
    references: [
      {
        id: 'long',
        page: 18,
        quote:
          'Across all regions, the company saw steady growth in both new and returning customers, with the strongest results in the northern region, where a combination of new partnerships, faster delivery times and a refreshed product line led to the highest quarterly revenue recorded since the company was founded, while costs were kept flat through careful supplier management.',
      },
      REFERENCES[1],
    ],
  },
};

export const LongFileName: Story = {
  args: { name: 'Quarterly-business-review-for-the-northern-and-southern-regions-final-version-approved.pdf' },
};
