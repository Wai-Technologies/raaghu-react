import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiFollowUpSuggestions, { type RdsAiSuggestion } from './rds-comp-ai-follow-up-suggestions';

const SUGGESTIONS: RdsAiSuggestion[] = [
  { id: 'summary', title: 'Summarise the report', prompt: 'Summarise the Q3 sales report' },
  { id: 'compare', title: 'Compare with last quarter', prompt: 'Compare Q3 with Q2' },
  { id: 'email', title: 'Draft an email', prompt: 'Draft an email about the results' },
];

const meta: Meta<typeof RdsCompAiFollowUpSuggestions> = {
  title: 'Components/AI Assistant/Follow-up Suggestions',
  component: RdsCompAiFollowUpSuggestions,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['pills', 'list'] },
  },
  args: { suggestions: SUGGESTIONS, onSuggestionClick: fn() },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiFollowUpSuggestions>;

export const Default: Story = {};

export const List: Story = {
  args: { variant: 'list' },
};

export const ScrollingRow: Story = {
  args: {
    scrollable: true,
    suggestions: [
      ...SUGGESTIONS,
      { id: 'chart', title: 'Show this as a chart', prompt: 'Chart the results' },
      { id: 'risks', title: 'What are the main risks?', prompt: 'List the main risks' },
      { id: 'next', title: 'Plan the next steps', prompt: 'Plan the next steps' },
    ],
  },
};

export const WithLabels: Story = {
  args: {
    variant: 'list',
    suggestions: SUGGESTIONS.map((suggestion, index) => ({ ...suggestion, label: ['Data', 'Analysis', 'Write'][index] })),
  },
};

export const Selected: Story = {
  args: { selectedId: 'compare' },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const LongTextOnSmallScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  args: {
    suggestions: [
      {
        id: 'long',
        title: 'Explain why revenue grew faster in the northern region than anywhere else this quarter',
        prompt: 'Explain the northern region growth',
      },
      ...SUGGESTIONS,
    ],
  },
};
