import type { Meta, StoryObj } from '@storybook/react-vite';
import Add from '@mui/icons-material/Add';
import Edit from '@mui/icons-material/Edit';
import Favorite from '@mui/icons-material/Favorite';
import RdsFab from './rds-fab';

const meta: Meta<typeof RdsFab> = {
  title: 'Elements/Fab',
  component: RdsFab,
  parameters: {
        status: { type: 'stable' },
    layout: 'centered',
    controls: {
      exclude: ['component', 'slots', 'slotProps'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    color: {
      control: { type: 'select' },
      options: ['default', 'primary', 'secondary', 'error', 'success', 'warning'],
    },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
    },
    variant: {
      control: { type: 'select' },
      options: ['circular', 'extended'],
    },
    disabled: {
      control: { type: 'boolean' },
    },
    startIcon: { control: { disable: true }, table: { disable: true } },
    label: { control: { disable: true }, table: { disable: true } },
    children: { control: { disable: true }, table: { disable: true } },
    ref: { control: { disable: true }, table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: <Add />,
    'aria-label': 'Add',
    className: 'rds-fab-default-dark-override',
  },
};

export const Primary: Story = {
  args: {
    color: 'primary',
    children: <Add />,
    'aria-label': 'Add',
  },
};

export const Secondary: Story = {
  args: {
    color: 'secondary',
    children: <Favorite />,
    'aria-label': 'Favorite',
  },
};

export const Small: Story = {
  args: {
    size: 'small',
    color: 'primary',
    children: <Add />,
    'aria-label': 'Add',
  },
};

export const Large: Story = {
  args: {
    size: 'large',
    color: 'primary',
    children: <Add />,
    'aria-label': 'Add',
    disabled: false
  },
};

export const Extended: Story = {
  args: {
    variant: 'extended',
    color: 'primary',
  },
  render: (args) => {
      if (args.variant === 'extended') {
        return (
          <RdsFab
            {...args}
            startIcon={<div style={{ marginTop: '5px', }}><Edit /></div>}
            label="Edit"
          />
        );
      }
      return <RdsFab {...args} startIcon={<Edit />} aria-label="Edit" />;
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    color: 'primary',
    children: <Add />,
    'aria-label': 'Add',
  },
};

export const Error: Story = {
  args: {
    color: 'error',
    children: <Add />,
    'aria-label': 'Add',
  },
};

export const Success: Story = {
  args: {
    color: 'success',
    children: <Add />,
    'aria-label': 'Add',
  },
};
