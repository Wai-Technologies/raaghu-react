import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Box, Typography } from '@mui/material';
import RdsDivider from './rds-divider';

const meta: Meta<typeof RdsDivider> = {
  title: 'Elements/Divider',
  component: RdsDivider,
  parameters: {
        status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: ['component', 'flexItem', 'orientation'],
    },
  },
  tags: ['autodocs', 'stable'],

  argTypes: {
    layout: {
      name: 'layout',
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'Horizontal or vertical divider line.',
    },
    orientation: {
      table: { disable: true },
      control: false,
    },
    children: {
      control: 'text',
      description: 'Text shown next to the line',
    },
    textAlign: {
      control: 'select',
      options: ['left', 'center', 'right'],
    },
    flexItem: {
      control: 'boolean',
    },
    icon: {
      control: 'select',
      options: ['none', 'InfoOutlined', 'Add', 'Notification'],
      mapping: { none: null },
      description: 'Icon shown next to the text: a built-in icon name or any ReactNode. Choose none to hide it.',
    },
    'data-testid': {
      table: { disable: true },
      control: false,
    },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      description: 'Size of the divider',
      defaultValue: 'medium',
    },
    color: {
      name: 'color',
      control: 'select',
      options: ['subtle', 'strong', 'primary'],
      description: 'Style appearance of the divider',
      defaultValue: 'subtle',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'Default Divider',
    textAlign: 'center',
    size: 'medium',
    color: 'subtle',
    icon: 'InfoOutlined',
  },
  play: async ({ canvasElement }) => {
    const hr = canvasElement.querySelector('hr, [role="separator"]');
    expect(hr).toBeTruthy();
  },
};
export const Vertical: Story = {
  args: {
    flexItem: true,
    layout: "vertical",
    icon: null
  },
  parameters: {
    controls: { exclude: ['layout', 'component', 'icon', 'children', 'textAlign'] },
  },
  render: (args) => (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <Typography variant="body2">Left</Typography>
      <RdsDivider {...args} />
      <Typography variant="body2">Right</Typography>
    </Box>
  ),
};


export const WithText: Story = {
  args: {
    children: 'OR',
    textAlign: 'center',
    size: 'medium',
    color: 'subtle',
  },
};

export const Flexed: Story = {
  args: {
    children: 'Flexed',
    flexItem: true,
    size: 'medium',
    color: 'subtle',
  },
};
