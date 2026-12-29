import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { useArgs } from 'storybook/preview-api';
import Home from '@mui/icons-material/Home';
import Favorite from '@mui/icons-material/Favorite';
import LocationOn from '@mui/icons-material/LocationOn';
import Folder from '@mui/icons-material/Folder';
import RdsBottomNavigation, { type RdsBottomNavigationProps } from './rds-bottom-navigation';

const valueLabels = { home: 'Home', favorites: 'Favorites', nearby: 'Nearby', folder: 'Folder' };

const meta: Meta<typeof RdsBottomNavigation> = {
  title: 'Elements/Bottom Navigation',
  component: RdsBottomNavigation,
  parameters: {
    status: { type: 'stable' },
    layout: 'fullscreen',
    controls: { include: ['value', 'showLabels'] },
    docs: {
      story: {
        inline: true,
        height: '120px',
      },
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    value: {
      description: 'Value of the selected item.',
      control: { type: 'select', labels: valueLabels },
      options: Object.keys(valueLabels),
    },
    showLabels: {
      control: { type: 'boolean' },
    },
    // Icons are React elements, so the items can't be edited as JSON.
    items: { control: false },
    onChange: { table: { disable: true } },
    'data-testid': { table: { disable: true } },
  } as Meta<typeof RdsBottomNavigation>['argTypes'],
  args: {
    onChange: fn(),
  },
  render: function Render(args) {
    const [, updateArgs] = useArgs<RdsBottomNavigationProps>();
    return (
      <RdsBottomNavigation
        {...args}
        onChange={(event, newValue: string) => {
          args.onChange?.(event, newValue);
          updateArgs({ value: newValue });
        }}
      />
    );
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const navigationItems = [
  { label: 'Home', value: 'home', icon: <Home /> },
  { label: 'Favorites', value: 'favorites', icon: <Favorite /> },
  { label: 'Nearby', value: 'nearby', icon: <LocationOn /> },
  { label: 'Folder', value: 'folder', icon: <Folder /> },
];

export const Default: Story = {
  args: {
    items: navigationItems,
    value: 'home',
    showLabels: false,
  },
};

export const WithLabels: Story = {
  args: {
    items: navigationItems,
    value: 'home',
    showLabels: true,
  },
};

export const Interactive: Story = {
  args: {
    items: navigationItems,
    value: 'home',
    showLabels: false,
  },
};

export const ThreeItems: Story = {
  args: {
    items: navigationItems.slice(0, 3),
    value: 'home',
    showLabels: true,
  },
  argTypes: {
    value: {
      control: { type: 'select', labels: valueLabels },
      options: ['home', 'favorites', 'nearby'],
    },
  },
};

export const WithDisabledItem: Story = {
  args: {
    items: navigationItems.map((item) => (item.value === 'favorites' ? { ...item, disabled: true } : item)),
    value: 'home',
    showLabels: true,
  },
  argTypes: {
    value: {
      control: { type: 'select', labels: valueLabels },
      options: ['home', 'nearby', 'folder'],
    },
  },
};
