import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import RdsTabs from './rds-tabs';
import PersonIcon from '@mui/icons-material/Person';
import AddIcon from '@mui/icons-material/Add';
import HomeIcon from '@mui/icons-material/Home';

const meta: Meta<typeof RdsTabs> = {
  title: 'Elements/Tabs',
  component: RdsTabs,
  parameters: {
        a11y: { test: 'todo' },
        status: { type: 'stable' },
    layout: 'padded',
    controls: {
      include: ['tabs', 'activeTab', 'type', 'layout', 'title', 'selected', 'disabled', 'leftIcon', 'rightIcon', 'showLeftIcon', 'showRightIcon', 'level'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    tabs: {
      control: 'object',
      description: 'Array of tab configurations',
    },
    activeTab: {
      control: 'number',
      description: 'Index of the active tab',
    },
    type: {
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'Type of the tabs',
    },
    layout: {
      control: 'select',
      options: [
        'filled',
        'flap',
        'line-bottom',
        'line-bottom-solid',
        'line-left',
        'line-left-solid',
        'line-right',
        'line-right-solid',
        'line-top',
        'line-top-solid',
        'pill',
      ],
      description: 'Tab layout style',
      defaultValue: 'filled',
    },
    title: {
      control: 'text',
      description: 'Override label for the active tab (applies in story render only)',
      defaultValue: '',
    },
    selected: {
      control: 'boolean',
      description: 'Shows the active tab in its selected style',
      table: { defaultValue: { summary: 'true' } },
    },
    disabled: {
      control: 'boolean',
      description: 'Disables every tab',
      table: { defaultValue: { summary: 'false' } },
    },
    state: { table: { disable: true } },
    leftIcon: {
      control: 'select',
      options: ['Person', 'Add', 'Home'],
      description: 'Icon to display on the left side of the tab label',
      defaultValue: 'Person',
    },
    rightIcon: {
      control: 'select',
      options: ['Person', 'Add', 'Home'],
      description: 'Icon to display on the right side of the tab label',
      defaultValue: 'Add',
    },
    showLeftIcon: {
      control: 'boolean',
      description: 'Control to show/hide left icon',
      defaultValue: true,
    },
    showRightIcon: {
      control: 'boolean',
      description: 'Control to show/hide right icon',
      defaultValue: true,
    },
    level: {
      control: { type: 'number', min: 1, max: 8 },
      description: 'Number of tabs to show (level)',
      defaultValue: 4,
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const sampleTabs = [
  { id: 0, label: 'Tab 1', icon: undefined, disabled: false },
  { id: 1, label: 'Tab 2', icon: undefined, disabled: false },
  { id: 2, label: 'Tab 3', icon: undefined, disabled: false },
  { id: 3, label: 'Tab 4', icon: undefined, disabled: false },
  { id: 4, label: 'Tab 5', icon: undefined, disabled: false },
  { id: 5, label: 'Tab 6', icon: undefined, disabled: false },
  { id: 6, label: 'Tab 7', icon: undefined, disabled: false },
  { id: 7, label: 'Tab 8', icon: undefined, disabled: false },
];


const iconMap = {
  Person: <PersonIcon fontSize="small" />,
  Add: <AddIcon fontSize="small" />,
  Home: <HomeIcon fontSize="small" />,
};

const TabsStory = (args: ComponentProps<typeof RdsTabs>) => {
  const { leftIcon, rightIcon, level, title, ...rest } = args as any;
  let tabs = (args.tabs || []).slice(0, level || 1);
  if (typeof args.activeTab === 'number' && title && title.length > 0 && tabs[args.activeTab]) {
    tabs = tabs.map((tab: any, idx: number) => (idx === args.activeTab ? { ...tab, label: title, title } : tab));
  }
  return (
    <RdsTabs
      {...rest}
      tabs={tabs}
      leftIcon={iconMap[leftIcon as keyof typeof iconMap]}
      rightIcon={iconMap[rightIcon as keyof typeof iconMap]}
    />
  );
};

export const Default: Story = {
  args: {
    tabs: sampleTabs,
    activeTab: 0,
    selected: true,
    disabled: false,
    layout: 'filled',
    leftIcon: 'Person',
    rightIcon: 'Add',
    level: 4,
  },
  render: TabsStory,
};

export const ManyTabs: Story = {
  args: {
    tabs: Array.from({ length: 8 }, (_, i) => ({ id: i, label: `Tab ${i + 1}` })),
    activeTab: 0,
    selected: true,
    disabled: false,
    layout: "filled",
    leftIcon: 'Person',
    rightIcon: 'Add',
    type: "horizontal",
    level: 5
  },
  render: TabsStory,
};

export const SecondTabActive: Story = {
  args: {
    tabs: sampleTabs,
    activeTab: 1,
    selected: true,
    disabled: false,
    layout: 'filled',
    leftIcon: 'Person',
    rightIcon: 'Add',
    level: 4,
  },
  render: TabsStory,
};

export const SimpleTabs: Story = {
  args: {
    tabs: [
      { id: 0, label: 'Tab 1' },
      { id: 1, label: 'Tab 2' },
      { id: 2, label: 'Tab 3' },
      { id: 3, label: 'Tab 4' },
      { id: 4, label: 'Tab 5' },
      { id: 5, label: 'Tab 6' },
      { id: 6, label: 'Tab 7' },
      { id: 7, label: 'Tab 8' },
    ],
    activeTab: 0,
    selected: true,
    disabled: false,
    layout: 'filled',
    leftIcon: 'Person',
    rightIcon: 'Add',
  },
  render: TabsStory,
};

export const Vertical: Story = {
  args: {
    tabs: sampleTabs,
    activeTab: 0,
    selected: true,
    disabled: false,
    type: 'vertical',
    layout: 'filled',
    leftIcon: 'Person',
    rightIcon: 'Add',
    level: 4,
  },
  render: TabsStory,
};




