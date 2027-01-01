import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiThreadListSidebar from './rds-comp-ai-thread-list-sidebar';

const DAY = 86_400_000;

const meta: Meta<typeof RdsCompAiThreadListSidebar> = {
  title: 'Components/AI Assistant/Thread List Sidebar',
  component: RdsCompAiThreadListSidebar,
  parameters: { layout: 'fullscreen', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    threadList: {
      threads: [
        { id: '1', title: 'Persist composer drafts', updatedAt: new Date() },
        { id: '2', title: 'Fix flaky checkout test', updatedAt: new Date() },
        { id: '3', title: 'Release notes for 2.0', updatedAt: new Date(Date.now() - DAY) },
        { id: '4', title: 'Compare chart libraries', updatedAt: new Date(Date.now() - 9 * DAY) },
      ],
      activeId: '1',
      searchable: true,
      onSelect: fn(),
      onCreate: fn(),
    },
    header: (compact) => !compact && <RdsBox sx={{ fontWeight: 'var(--rds-font-weight-medium)' }}>Raaghu AI</RdsBox>,
    footer: (compact) => (
      <RdsBox sx={{ display: 'flex', gap: 'var(--rds-spacing-xs)', p: 'var(--rds-spacing-xs)' }}>
        <ShieldOutlinedIcon fontSize="small" titleAccess={compact ? 'Privacy and data' : undefined} />
        {!compact && 'Privacy and data'}
      </RdsBox>
    ),
  },
  render: (args) => (
    <RdsBox
      sx={{
        display: 'flex',
        flexDirection: args.placement === 'right' ? 'row-reverse' : 'row',
        height: '80vh',
        fontFamily: 'var(--rds-font-family)',
        color: 'var(--rds-color-on-surface)',
      }}
    >
      <RdsCompAiThreadListSidebar {...args} />
      <RdsBox sx={{ flex: 1, minWidth: 0, p: 'var(--rds-spacing-md)' }}>How can I help you today?</RdsBox>
    </RdsBox>
  ),
};

export default meta;
type Story = StoryObj<typeof RdsCompAiThreadListSidebar>;

export const Default: Story = {};

export const OnlyIcons: Story = {
  args: { defaultOpen: false },
};

export const Hidden: Story = {
  args: { defaultOpen: false, collapsible: 'hidden' },
};

export const Floating: Story = {
  args: { variant: 'floating' },
};

export const RightSide: Story = {
  args: { placement: 'right' },
};

export const SmallScreen: Story = {
  name: 'Small screen',
  globals: {
    viewport: { value: 'mobile1' },
  },
};
