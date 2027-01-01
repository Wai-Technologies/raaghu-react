import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiMcpServerPanel, { type RdsAiMcpServer } from './rds-comp-ai-mcp-server-panel';

const GITHUB: RdsAiMcpServer = {
  id: 'github',
  name: 'github-mcp',
  status: 'connected',
  transport: 'streamable-http',
  tools: ['list_issues', 'create_pr', 'get_diff'],
};

const FILESYSTEM: RdsAiMcpServer = {
  id: 'filesystem',
  name: 'filesystem',
  status: 'connected',
  transport: 'stdio',
  tools: ['read_file', 'write_file'],
};

const LINEAR: RdsAiMcpServer = { id: 'linear', name: 'linear', status: 'needs-auth', transport: 'sse' };

const POSTGRES: RdsAiMcpServer = { id: 'postgres', name: 'postgres', status: 'connecting', transport: 'stdio' };

const SEARCH: RdsAiMcpServer = {
  id: 'search',
  name: 'web-search',
  status: 'failed',
  transport: 'streamable-http',
  error: 'The server did not respond.',
};

const meta: Meta<typeof RdsCompAiMcpServerPanel> = {
  title: 'Components/AI Assistant/MCP Server Panel',
  component: RdsCompAiMcpServerPanel,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { servers: [GITHUB, LINEAR, FILESYSTEM, SEARCH], onAuthorize: fn() },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiMcpServerPanel>;

export const Default: Story = {};

export const AllConnected: Story = {
  args: { servers: [GITHUB, FILESYSTEM] },
};

export const Connecting: Story = {
  args: { servers: [GITHUB, POSTGRES] },
};

export const NeedsSignIn: Story = {
  args: { servers: [GITHUB, LINEAR] },
};

export const Failed: Story = {
  args: { servers: [GITHUB, SEARCH], defaultOpen: ['search'] },
};

export const OpenServerWithTools: Story = {
  args: { servers: [GITHUB, LINEAR, FILESYSTEM], defaultOpen: ['github'] },
};

export const EmptyList: Story = {
  args: { servers: [] },
};
