import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsIconButton from './rds-icon-button';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ShareIcon from '@mui/icons-material/Share';
import AddIcon from '@mui/icons-material/Add';
import HomeIcon from '@mui/icons-material/Home';
import SettingsIcon from '@mui/icons-material/Settings';

const meta: Meta<typeof RdsIconButton> = {
  title: 'Elements/IconButton',
  component: RdsIconButton,
  parameters: {
        status: { type: 'stable' },
    layout: 'padded',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      description: 'Size of the icon button',
    },
    color: {
      control: 'select',
      options: ['default', 'primary', 'secondary', 'error', 'info', 'success', 'warning'],
      description: 'Color of the icon button',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the button is disabled',
    },
    variant: {
      control: 'select',
      options: ['standard', 'outlined'],
      description: 'Visual variant for icon button',
    },
    tooltip: {
      control: 'text',
      description: 'Tooltip/title text',
    },
    children: {
      control: { disable: true },
      table: { disable: true },
    },
    iconOutlined: {
      control: { disable: true },
      table: { disable: true },
    },
    iconFilled: {
      control: { disable: true },
      table: { disable: true },
    },
    icon: {
      control: { disable: true },
      table: { disable: true },
    },
    ['component' as string]: {
      control: { disable: true },
      table: { disable: true },
    },
    ref: {
      control: { disable: true },
      table: { disable: true },
    },
    onClick: {
      control: { disable: true },
      table: { disable: true },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: <FavoriteIcon />,
    'aria-label': 'Add to favorites',
  },
};
export const Disabled: Story = {
  args: {
    disabled: true,
    children: <ShareIcon />,
    'aria-label': 'Share',
  },
};
export const Delete_Button: Story = {
  args: {
    color: 'error',
    children: <DeleteIcon />,
    'aria-label': 'Delete',
  },
};
export const FilledVariant: Story = {
  render: (args) => (
    <RdsIconButton
      {...args}
      variant="standard"
      iconOutlined={<FavoriteBorderIcon />}
      iconFilled={<FavoriteIcon />}
      tooltip="Filled Icon"
    />
  ),
  args: {
    variant: 'standard',
    tooltip: 'Filled Icon',
  },
};
export const Large: Story = {
  args: {
    size: 'large',
    children: <AddIcon />,
    'aria-label': 'Add',
  },
};

export const OutlinedVariant: Story = {
  render: (args) => (
    <RdsIconButton
      {...args}
      variant="outlined"
      iconOutlined={<FavoriteBorderIcon />}
      iconFilled={<FavoriteIcon />}
      tooltip="Outlined Icon"
    />
  ),
  args: {
    variant: 'outlined',
    tooltip: 'Outlined Icon',
  },
};

export const Primary: Story = {
  args: {
    color: 'primary',
    children: <HomeIcon />,
    'aria-label': 'Home',
  },
};

export const Secondary: Story = {
  args: {
    color: 'secondary',
    children: <SettingsIcon />,
    'aria-label': 'Settings',
  },
};

export const Small: Story = {
  args: {
    size: 'small',
    children: <EditIcon />,
    'aria-label': 'Edit',
  },
};
