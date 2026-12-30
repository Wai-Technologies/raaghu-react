import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import RdsCompAiThreadList, { type RdsAiThread, type RdsCompAiThreadListProps } from './rds-comp-ai-thread-list';

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const THREADS: RdsAiThread[] = [
  { id: '1', title: 'Release notes for version 2.1', updatedAt: daysAgo(0) },
  { id: '2', title: 'Token naming rules', updatedAt: daysAgo(2), pinned: true },
  { id: '3', title: 'Why does the date picker need dayjs?', updatedAt: daysAgo(1) },
];

const Controlled = (args: RdsCompAiThreadListProps) => {
  const [threads, setThreads] = useState(args.threads);
  const [activeId, setActiveId] = useState(args.activeId);
  return (
    <RdsCompAiThreadList
      {...args}
      threads={threads}
      activeId={activeId}
      onSelect={setActiveId}
      onCreate={() => {
        const id = String(Date.now());
        setThreads((list) => [{ id, title: 'New chat', updatedAt: new Date() }, ...list]);
        setActiveId(id);
      }}
      onRename={(id, title) => setThreads((list) => list.map((t) => (t.id === id ? { ...t, title } : t)))}
      onArchive={(id) => setThreads((list) => list.map((t) => (t.id === id ? { ...t, archived: true } : t)))}
      onUnarchive={(id) => setThreads((list) => list.map((t) => (t.id === id ? { ...t, archived: false } : t)))}
      onDelete={(id) => setThreads((list) => list.filter((t) => t.id !== id))}
    />
  );
};

const meta: Meta<typeof RdsCompAiThreadList> = {
  title: 'Components/AI Assistant/Thread List',
  component: RdsCompAiThreadList,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  render: (args) => (
    <div style={{ maxWidth: '20rem' }}>
      <Controlled {...args} />
    </div>
  ),
};

export default meta;
type Story = StoryObj<typeof RdsCompAiThreadList>;

export const Default: Story = {
  args: { threads: THREADS, activeId: '1' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.firstChild).toBeTruthy();
  },
};

export const WithSearch: Story = {
  args: { threads: THREADS, activeId: '1', searchable: true },
};

export const NoSearchResult: Story = {
  args: { threads: THREADS, searchable: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search chats' }), 'invoice');
    await expect(canvas.getByRole('status')).toHaveTextContent('No matching chats');
  },
};

export const Rename: Story = {
  args: { threads: THREADS, activeId: '1' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Token naming rules' }));
    await userEvent.click(await page.findByRole('menuitem', { name: 'Rename' }));
    await expect(await canvas.findByRole('textbox', { name: 'Chat name' })).toHaveFocus();
  },
};

export const ArchivedSection: Story = {
  args: {
    threads: [
      ...THREADS,
      { id: '4', title: 'Old migration plan', updatedAt: daysAgo(20), archived: true },
      { id: '5', title: 'Trial feedback summary', updatedAt: daysAgo(40), archived: true },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Archived (2)' }));
    await expect(await canvas.findByRole('list', { name: 'Archived' })).toBeInTheDocument();
  },
};

export const UnreadAndRunning: Story = {
  args: {
    threads: [
      { id: '1', title: 'Summarise the sprint review', updatedAt: daysAgo(0), running: true },
      { id: '2', title: 'Accessibility audit results', updatedAt: daysAgo(0), unread: true },
      { id: '3', title: 'Token naming rules', updatedAt: daysAgo(1) },
    ],
  },
};

export const Empty: Story = {
  args: { threads: [] },
};

export const Loading: Story = {
  args: { threads: [], loading: true, searchable: true },
};

export const Untitled: Story = {
  args: {
    threads: [
      { id: '1', updatedAt: daysAgo(0) },
      { id: '2', title: '', updatedAt: daysAgo(0) },
      { id: '3', title: 'Rate limit headers', updatedAt: daysAgo(0) },
    ],
    searchable: true,
  },
};

export const LongList: Story = {
  args: {
    threads: [
      { id: 'a', title: 'Why does the staging deploy pick up the old environment variables?', updatedAt: daysAgo(0) },
      { id: 'b', title: 'Compare p95 latency across the two regions for last week', updatedAt: daysAgo(0) },
      ...Array.from({ length: 30 }, (_, index) => ({
        id: String(index),
        title: `Support ticket #${4812 - index}`,
        updatedAt: daysAgo(index + 3),
      })),
    ],
    searchable: true,
    sx: { height: '100%' },
  },
  render: (args) => (
    <div style={{ maxWidth: '20rem', height: '24rem' }}>
      <Controlled {...args} />
    </div>
  ),
};
