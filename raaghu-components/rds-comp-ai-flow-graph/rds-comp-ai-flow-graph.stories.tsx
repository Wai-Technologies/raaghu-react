import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiFlowGraph, { type RdsAiFlowConnection, type RdsAiFlowNode } from './rds-comp-ai-flow-graph';

const chain = (ids: string[]): RdsAiFlowConnection[] => ids.slice(1).map((to, index) => ({ from: ids[index], to }));

const DEFAULT_NODES: RdsAiFlowNode[] = [
  { id: 'fetch', label: 'Fetch orders', status: 'done', detail: '1.2 s' },
  { id: 'clean', label: 'Clean data', status: 'done', detail: '0.8 s' },
  { id: 'report', label: 'Write report', status: 'done', detail: '2.4 s' },
];

const JOIN_NODES: RdsAiFlowNode[] = [
  { id: 'question', label: 'Read question', status: 'done' },
  { id: 'web', label: 'Search the web', status: 'done' },
  { id: 'docs', label: 'Search documents', status: 'done' },
  { id: 'merge', label: 'Merge results', status: 'done' },
  { id: 'answer', label: 'Write answer', status: 'done' },
];

const JOIN_LINKS: RdsAiFlowConnection[] = [
  { from: 'question', to: 'web' },
  { from: 'question', to: 'docs' },
  { from: 'web', to: 'merge' },
  { from: 'docs', to: 'merge' },
  { from: 'merge', to: 'answer' },
];

const LABELS = {
  graph: 'Flow graph',
  waiting: 'Waiting',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
  next: 'Next',
  end: 'Last step',
};

const meta: Meta<typeof RdsCompAiFlowGraph> = {
  title: 'Components/AI Assistant/Flow Graph',
  component: RdsCompAiFlowGraph,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    title: 'Sales report',
    nodes: DEFAULT_NODES,
    connections: chain(DEFAULT_NODES.map((node) => node.id)),
    labels: LABELS,
  },
  argTypes: {
    title: { control: 'text', description: 'Graph title, also used as the name of the graph for screen readers.' },
    nodes: { control: 'object', description: 'Steps: `id`, `label`, `status` (`waiting`, `running`, `done` or `failed`) and optional `detail`.' },
    connections: { control: 'object', description: 'Lines between steps: `from` and `to` are node ids. Columns follow the connections.' },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    onNodeClick: { table: { disable: true } },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiFlowGraph>;

export const Default: Story = {};

export const BranchesThatJoin: Story = {
  args: { title: 'Research answer', nodes: JOIN_NODES, connections: JOIN_LINKS },
};

export const Running: Story = {
  args: {
    title: 'Research answer',
    nodes: JOIN_NODES.map((node) => ({
      ...node,
      status: node.id === 'question' || node.id === 'docs' ? 'done' : node.id === 'web' ? 'running' : 'waiting',
    })),
    connections: JOIN_LINKS,
  },
};

export const FailedStep: Story = {
  args: {
    title: 'Research answer',
    nodes: JOIN_NODES.map((node) => ({
      ...node,
      status: node.id === 'web' ? 'failed' : node.id === 'merge' || node.id === 'answer' ? 'waiting' : 'done',
      detail: node.id === 'web' ? 'Timed out' : undefined,
    })),
    connections: JOIN_LINKS,
  },
};

const LARGE_NODES: RdsAiFlowNode[] = [
  'Plan',
  'Load sales',
  'Load stock',
  'Load prices',
  'Join tables',
  'Check totals',
  'Forecast',
  'Find risks',
  'Build charts',
  'Write summary',
  'Review',
  'Publish',
].map((label, index) => ({ id: `n${index}`, label, status: index < 6 ? 'done' : index === 6 ? 'running' : 'waiting' }));

export const LargeGraph: Story = {
  args: {
    title: 'Quarterly planning',
    nodes: LARGE_NODES,
    connections: [
      { from: 'n0', to: 'n1' },
      { from: 'n0', to: 'n2' },
      { from: 'n0', to: 'n3' },
      { from: 'n1', to: 'n4' },
      { from: 'n2', to: 'n4' },
      { from: 'n3', to: 'n4' },
      { from: 'n4', to: 'n5' },
      { from: 'n5', to: 'n6' },
      { from: 'n5', to: 'n7' },
      { from: 'n5', to: 'n8' },
      { from: 'n6', to: 'n9' },
      { from: 'n7', to: 'n9' },
      { from: 'n8', to: 'n9' },
      { from: 'n9', to: 'n10' },
      { from: 'n10', to: 'n11' },
    ],
  },
};

export const ClickableNodes: Story = {
  args: { ...BranchesThatJoin.args, onNodeClick: fn() },
};
