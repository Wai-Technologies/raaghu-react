import type { ComponentProps, ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsBadge from './rds-badge';
import { Avatar, IconButton } from '@mui/material';
import { expect } from 'storybook/test';
import Mail from '@mui/icons-material/Mail';
import Notifications from '@mui/icons-material/Notifications';
import Check from '@mui/icons-material/Check';
import Star from '@mui/icons-material/Star';
import Info from '@mui/icons-material/Info';

const iconMap = {
  None: undefined,
  Notifications: <Notifications fontSize="small" />,
  Check: <Check fontSize="small" />,
  Star: <Star fontSize="small" />,
  Info: <Info fontSize="small" />,
};

const iconOptions = Object.keys(iconMap);

type BadgeStoryArgs = Omit<
  ComponentProps<typeof RdsBadge>,
  'icon' | 'startIcon' | 'endIcon'
> & {
  icon?: string;
  startIcon?: boolean;
  endIcon?: boolean;
};

function resolveStoryIcon(value: unknown): ReactNode | undefined {
  if (value == null || value === 'None') return undefined;
  if (typeof value === 'string') {
    return iconMap[value as keyof typeof iconMap];
  }
  return value as ReactNode;
}

function bellIcon() {
  return <Notifications fontSize="small" />;
}

function renderBadge({ startIcon, endIcon, icon, children, ...args }: BadgeStoryArgs) {
  const resolvedIcon = resolveStoryIcon(icon);

  if (children != null) {
    return <RdsBadge {...args} children={resolvedIcon ?? children} />;
  }

  return (
    <RdsBadge
      {...args}
      icon={resolvedIcon}
      startIcon={startIcon ? bellIcon() : null}
      endIcon={endIcon ? bellIcon() : null}
    />
  );
}

const hideStartEnd = ['startIcon', 'endIcon'] as const;

const meta: Meta<BadgeStoryArgs> = {
  title: 'Elements/Badge',
  component: RdsBadge,
  parameters: {
        status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: ['component', 'slots', 'slotProps', 'colorVariant', 'styleType', 'children'],
    },
  },
  tags: ['autodocs', 'stable'],
  render: (args) => renderBadge(args),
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
    variant: {
      control: { type: 'select' },
      options: ['standard', 'dot', 'primary', 'outline', 'transparent'],
      description: 'MUI variant (standard, dot) or visual style (primary, outline, transparent)',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the badge',
      defaultValue: false,
    },
    selected: {
      control: 'boolean',
      description: 'Marks the badge as selected with a focus ring. Ignored while disabled.',
      defaultValue: false,
    },
    color: {
      control: { type: 'select' },
      options: ['primary', 'secondary', 'tertiary', 'error', 'warning', 'light', 'success'],
      description: 'Badge palette color (`danger` maps to `error`)',
      defaultValue: 'primary',
    },
    icon: {
      control: 'select',
      options: iconOptions,
      description: 'Icon for icon / icon-text / text-icon layouts',
      table: { type: { summary: 'ReactNode' } },
    },
    startIcon: {
      control: 'boolean',
      description: 'Icon before the content (standalone badge)',
      table: { type: { summary: 'boolean (story only; component takes ReactNode)' } },
    },
    endIcon: {
      control: 'boolean',
      description: 'Icon after the content (standalone badge)',
      table: { type: { summary: 'boolean (story only; component takes ReactNode)' } },
    },
  ['component' as string]: { control: { disable: true }, table: { disable: true } },
  slots: { control: { disable: true }, table: { disable: true } },
  slotProps: { control: { disable: true }, table: { disable: true } },
  },
  args: {
    icon: 'None',
    startIcon: false,
    endIcon: false,
    selected: false,
  },
};

export default meta;
type Story = StoryObj<BadgeStoryArgs>;

export const Default: Story = {
  args: {
    badgeContent: 4,
    children: <Mail />,
    icon: 'None',
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.firstChild).toBeTruthy();
  },
};
Default.parameters = {
  controls: { exclude: ['shape', 'layout', 'children', ...hideStartEnd] },
};

export const Dot: Story = {
  args: {
    variant: 'dot',
    children: <Mail />,
    icon: 'None',
  },
};
Dot.parameters = {
  controls: { exclude: ['shape', 'layout', 'children', ...hideStartEnd] },
};

export const WithAvatar: Story = {
  args: {
    badgeContent: 2,
    children: <Avatar>U</Avatar>,
    icon: 'None',
  },
};
WithAvatar.parameters = {
  controls: { exclude: ['shape', 'layout', 'badgeContent', 'children', ...hideStartEnd] },
};

export const WithIcon: Story = {
  args: {
    badgeContent: 10,
    icon: 'None',
  },
  render: ({ badgeContent, icon, children, startIcon, endIcon, ...args }) => (
    <RdsBadge {...args} badgeContent={badgeContent}>
      <IconButton aria-label={`Notifications, ${badgeContent ?? 0} new`}>
        <Notifications />
      </IconButton>
    </RdsBadge>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Notifications, 10 new' })).toBeTruthy();
  },
};
WithIcon.parameters = {
  controls: { exclude: ['shape', 'layout', 'children', 'icon', ...hideStartEnd] },
};

export const WithText: Story = {
  args: {
    badgeContent: 'Badge',
    color: 'secondary',
    size: 'medium',
    layout: 'text',
    icon: 'None',
    startIcon: false,
    endIcon: false,
  },
};

export const ShowZeroTrue: Story = {
  args: {
    badgeContent: 0,
    showZero: true,
    children: <Mail />,
    icon: 'None',
  },
};
ShowZeroTrue.parameters = {
  controls: { exclude: ['shape', 'layout', 'children', ...hideStartEnd] },
};

export const ShowZeroFalse: Story = {
  args: {
    badgeContent: 0,
    showZero: false,
    children: <Mail />,
    icon: 'None',
  },
};
ShowZeroFalse.parameters = {
  controls: { exclude: ['shape', 'layout', 'children', ...hideStartEnd] },
};
