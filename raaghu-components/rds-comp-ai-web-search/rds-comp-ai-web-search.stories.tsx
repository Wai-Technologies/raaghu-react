import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import RdsCompAiWebSearch, { type RdsAiWebSearchResult, type RdsCompAiWebSearchProps } from './rds-comp-ai-web-search';

const RESULTS: RdsAiWebSearchResult[] = [
  { id: '1', title: 'React 19 release notes', url: 'https://react.dev/blog/2024/12/05/react-19', siteName: 'React' },
  { id: '2', title: 'Material UI 7: what is new', url: 'https://mui.com/blog/material-ui-v7-is-here/' },
  { id: '3', title: 'Accessible rich internet applications (WAI-ARIA)', url: 'https://www.w3.org/TR/wai-aria-1.2/' },
  { id: '4', title: 'Using ARIA live regions', url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/ARIA_Live_Regions', siteName: 'MDN Web Docs' },
  { id: '5', title: 'Design tokens explained', url: 'https://css-tricks.com/what-are-design-tokens/' },
];

const MANY: RdsAiWebSearchResult[] = [
  ...RESULTS,
  { id: '6', title: 'Storybook 10 docs', url: 'https://storybook.js.org/docs' },
  { id: '7', title: 'Testing Library guiding principles', url: 'https://testing-library.com/docs/guiding-principles' },
  { id: '8', title: 'Vite configuration', url: 'https://vite.dev/config/' },
  { id: '9', title: 'Internal planning notes', url: 'javascript:alert(1)' },
  { id: '10', title: 'TypeScript 5 handbook', url: 'https://www.typescriptlang.org/docs/handbook/intro.html' },
  { id: '11', title: 'CSS color-mix()', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix', siteName: 'MDN Web Docs' },
  { id: '12', title: 'Web Content Accessibility Guidelines 2.2', url: 'https://www.w3.org/TR/WCAG22/' },
];

const meta: Meta<typeof RdsCompAiWebSearch> = {
  title: 'Components/AI Assistant/Web Search',
  component: RdsCompAiWebSearch,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { query: 'React 19 accessibility best practices', results: RESULTS, status: 'complete', onResultClick: fn() },
  render: (args) => <RdsCompAiWebSearch key={`${args.defaultExpanded}-${args.maxVisibleResults}`} {...args} />,
  argTypes: {
    query: { control: 'text', description: 'Text the assistant searched for, shown in the pill.' },
    results: { control: 'object', description: 'Results found: `id`, `title`, `url` and an optional `siteName`.' },
    status: {
      control: 'select',
      options: ['running', 'complete', 'error'],
      description: 'Search state. `complete` with no results shows "No results".',
      table: { defaultValue: { summary: 'complete' } },
    },
    errorText: { control: 'text', description: 'Message shown under the header when `status` is `error`.' },
    maxVisibleResults: {
      control: 'number',
      description: 'Shows this many results with a "Show more" button for the rest. Shows all when not set.',
    },
    defaultExpanded: {
      control: 'boolean',
      description: 'Starts with every result shown. Works with `maxVisibleResults`; "Show less" still collapses the list.',
      table: { defaultValue: { summary: 'false' } },
    },
    skeletonCount: {
      control: 'number',
      description: 'Number of placeholder rows while searching with no results yet.',
      table: { defaultValue: { summary: '3' } },
    },
    onResultClick: { table: { disable: true } },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiWebSearch>;

const Streaming = (args: RdsCompAiWebSearchProps) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (count >= RESULTS.length) return;
    const timer = window.setTimeout(() => setCount(count + 1), count === 0 ? 1500 : 700);
    return () => window.clearTimeout(timer);
  }, [count]);

  return (
    <RdsCompAiWebSearch
      {...args}
      results={RESULTS.slice(0, count)}
      status={count < RESULTS.length ? 'running' : 'complete'}
    />
  );
};

export const Default: Story = {
  args: { maxVisibleResults: 3 },
};

export const Searching: Story = {
  args: { status: 'running', results: [] },
};

export const ResultsArriving: Story = {
  render: (args) => <Streaming {...args} />,
};

export const Results: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('5 results');
    await expect(canvas.getByRole('link', { name: /React 19 release notes/ })).toHaveAttribute('target', '_blank');
  },
};

export const NoResults: Story = {
  args: { query: 'raaghu quarterly lunch menu 1999', results: [] },
};

export const Failed: Story = {
  args: { status: 'error', results: [], errorText: 'The search service did not respond. Try again later.' },
};

export const ManyResults: Story = {
  args: { results: MANY, maxVisibleResults: 5 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    await expect(canvas.getByRole('button', { name: 'Show more (7)' })).toHaveAttribute('aria-expanded', 'false');
  },
};
