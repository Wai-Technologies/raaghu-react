import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsBadge from './rds-badge';
import { Avatar, IconButton } from '@mui/material';
import { Mail, Notifications } from '@mui/icons-material';
const meta: Meta<typeof RdsBadge> = {
  title: 'Elements/Badge',
  component: RdsBadge,
  parameters: {
        a11y: { test: 'todo' },
        status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: ['component', 'slots', 'slotProps', 'children'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
      description: 'Badge size',
      defaultValue: 'medium',
    },
    shape: {
      control: { type: 'select' },
      options: ['rectangle', 'pill'],
      description: 'Badge shape',
      defaultValue: 'pill',
    },
    layout: {
      control: { type: 'select' },
      options: ['text', 'icon', 'icon-text', 'text-icon'],
      description: 'Badge layout',
      defaultValue: 'text',
    },
    styleType: {
      control: { type: 'select' },
      options: ['primary', 'outline', 'transparent'],
      description: 'Badge style',
      defaultValue: 'primary',
    },
    disabled: {
      control: 'boolean',
      description: 'Shows the badge in its disabled style',
      table: { defaultValue: { summary: 'false' } },
    },
    selected: {
      control: 'boolean',
      description: 'Shows the badge in its selected style',
      table: { defaultValue: { summary: 'false' } },
    },
    state: { control: { disable: true }, table: { disable: true } },
    color: {
      control: { type: 'select' },
      options: ['primary', 'secondary', 'tertiary', 'error', 'warning', 'light', 'success'],
      description: 'Badge color',
      defaultValue: 'primary',
    },
    colorVariant: { control: { disable: true }, table: { disable: true } },
  component: { control: { disable: true }, table: { disable: true } },
  slots: { control: { disable: true }, table: { disable: true } },
  slotProps: { control: { disable: true }, table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    badgeContent: 4,
    children: <Mail />,
  },
};
Default.parameters = {
  controls: { exclude: ['layout'] },
};

export const Dot: Story = {
  args: {
    variant: 'dot',
    children: <Mail />,
  },
};
Dot.parameters = {
  controls: { exclude: ['shape', 'layout'] },
};

export const WithAvatar: Story = {
  args: {
    badgeContent: 2,
    children: <Avatar>U</Avatar>,
  },
};
WithAvatar.parameters = {
  controls: { exclude: ['layout', 'badgeContent'] },
};

export const WithIcon: Story = {
  args: {
    badgeContent: 10,
    children: (
      <IconButton>
        <Notifications />
      </IconButton>
    ),
  },
};
WithIcon.parameters = {
  controls: { exclude: ['layout'] },
};

export const WithText: Story = {
  args: {
    badgeContent: 'Badge',
    color: 'secondary',
    size: 'medium',
  },
};

export const ShowZeroTrue: Story = {
  args: {
    badgeContent: 0,
    showZero: true,
    children: <Mail />,
  },
};
ShowZeroTrue.parameters = {
  controls: { exclude: ['layout'] },
};

export const ShowZeroFalse: Story = {
  args: {
    badgeContent: 0,
    showZero: false,
    children: <Mail />,
  },
};
ShowZeroFalse.parameters = {
  controls: { exclude: ['layout'] },
};


