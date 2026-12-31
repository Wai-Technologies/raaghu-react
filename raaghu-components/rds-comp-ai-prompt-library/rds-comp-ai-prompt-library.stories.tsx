import { useState, type ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiPromptLibrary, { type RdsAiSavedPrompt } from './rds-comp-ai-prompt-library';

const canvasSx = {
  maxWidth: 'var(--rds-breakpoint-576)',
  width: '100%',
  minWidth: 0,
};

const narrowSx = {
  width: 'var(--rds-breakpoint-mobile-sm)',
  maxWidth: '100%',
  minWidth: 0,
};

const SAMPLE_PROMPTS: RdsAiSavedPrompt[] = [
  {
    id: 'review-pr',
    name: 'Review this PR',
    body:
      'Review {branch} against the repo conventions. Judge whether it should exist before checking correctness.',
    variables: ['branch'],
  },
  {
    id: 'changeset',
    name: 'Write a changeset',
    body: 'Write a changeset for {package} describing the user-visible change.',
    variables: ['package'],
  },
  {
    id: 'explain-file',
    name: 'Explain this file',
    body: 'Explain what this file does, who should edit it, and what to watch out for.',
    variables: [],
  },
];

const PromptLibraryStory = ({
  prompts = SAMPLE_PROMPTS,
  initialQuery = '',
  initialSelectedId = prompts[0]?.id ?? '',
  onInsert = fn(),
  ...rest
}: Omit<ComponentProps<typeof RdsCompAiPromptLibrary>, 'query' | 'selectedId' | 'onQueryChange' | 'onSelect'> & {
  initialQuery?: string;
  initialSelectedId?: string;
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  return (
    <RdsCompAiPromptLibrary
      {...rest}
      prompts={prompts}
      query={query}
      selectedId={selectedId}
      onQueryChange={setQuery}
      onSelect={setSelectedId}
      onInsert={onInsert}
    />
  );
};

const meta: Meta<typeof PromptLibraryStory> = {
  title: 'Components/AI Assistant/Prompt library',
  component: PromptLibraryStory,
  parameters: {
    layout: 'padded',
    status: { type: 'beta' },
    controls: {
      include: ['prompts', 'initialQuery', 'initialSelectedId'],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    prompts: { control: 'object' },
    initialQuery: { control: 'text' },
    initialSelectedId: { control: 'text' },
    onInsert: { control: false, table: { disable: true } },
  },
  args: {
    prompts: SAMPLE_PROMPTS,
    initialQuery: '',
    initialSelectedId: 'review-pr',
    onInsert: fn(),
  },
  render: (args) => (
    <RdsBox sx={canvasSx}>
      <PromptLibraryStory {...args} />
    </RdsBox>
  ),
};

export default meta;
type Story = StoryObj<typeof PromptLibraryStory>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox')).toBeInTheDocument();
    await expect(canvas.getByRole('option', { name: /Review this PR/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(canvas.getByText('{branch}')).toBeInTheDocument();
  },
};

export const Search: Story = {
  args: {
    initialQuery: 'write',
    initialSelectedId: 'review-pr',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('option', { name: /Write a changeset/ })).toBeVisible();
    await expect(canvas.queryByRole('option', { name: /Review this PR/ })).not.toBeInTheDocument();
  },
};

export const PromptWithVariables: Story = {
  name: 'Prompt with variables',
  args: {
    initialSelectedId: 'changeset',
  },
};

export const NoResult: Story = {
  name: 'No result',
  args: {
    initialQuery: 'documentation',
    initialSelectedId: 'review-pr',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent(/Nothing matches/);
  },
};

export const Empty: Story = {
  args: {
    prompts: [],
    initialSelectedId: '',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('No saved prompts yet')).toBeInTheDocument();
  },
};

export const SmallScreen: Story = {
  name: 'Small screen',
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
  render: (args) => (
    <RdsBox sx={narrowSx}>
      <PromptLibraryStory {...args} />
    </RdsBox>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const option = canvas.getByRole('option', { name: /Review this PR/ });
    await userEvent.dblClick(option);
    await expect(args.onInsert).toHaveBeenCalledWith('review-pr');
  },
};