import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsBreadcrumbs, { BreadcrumbSeparator } from './rds-breadcrumbs';

const meta: Meta<typeof RdsBreadcrumbs> = {
  title: 'Elements/Breadcrumbs',
  component: RdsBreadcrumbs,
  parameters: {
        a11y: { test: 'todo' },
        status: { type: 'stable' },
    layout: 'padded',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    items: {
      control: 'object',
      description: 'Array of breadcrumb items',
    },
    title: {
      control: 'text',
      description: 'Title for the first breadcrumb item',
    },
    separatorType: {
      control: 'select',
      options: Object.values(BreadcrumbSeparator),
      description: 'Type of separator to use between breadcrumb items',
    },
    separator: {
      control: false,
      table: { disable: true },
    },
    autoIcons: {
      control: 'boolean',
      description: 'Automatically assign different icons based on breadcrumb position and content',
    },
    level: {
      control: {
        type: 'select',
        labels: {
          'level1': 'Level 1',
          'level2': 'Level 2',
          'level3': 'Level 3',
          'level4': 'Level 4',
          'level5': 'Level 5'
        }
      },
      options: ['level1', 'level2', 'level3', 'level4', 'level5'],
      description: 'Breadcrumb level to display specific number of items',
    },
    layout: {
      control: 'select',
      options: ['pill background', 'without background', 'square background'],
      description: 'Breadcrumb item style layout',
    },
    showIcon: {
      control: 'boolean',
      description: 'Show icon in breadcrumb items',
    },
    selected: {
      control: 'boolean',
      description: 'Shows the clicked breadcrumb item in its selected style',
      table: { defaultValue: { summary: 'false' } },
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the breadcrumb trail',
      table: { defaultValue: { summary: 'false' } },
    },
    hover: {
      control: 'boolean',
      description: 'Enables the hover effect on breadcrumb items',
      table: { defaultValue: { summary: 'false' } },
    },
    state: { table: { disable: true } },
    icon: {
      control: 'text',
      description: 'Icon to display in breadcrumb items',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Products', href: '/products' },
      { label: 'Category', href: '/products/category' },
      { label: 'Subcategory', href: '/products/category/subcategory' },
      { label: 'Current Page', active: true },
    ],
    title: 'Home',
    layout: 'without background',
    showIcon: true,
    selected: false,
    disabled: false,
    hover: false,
    level: 'level3',
    separatorType: BreadcrumbSeparator.GreaterThan,
    autoIcons: false,
  },
};

export const Simple: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Current', active: true },
      { label: 'Category', href: '/products/category' },
      { label: 'Subcategory', href: '/products/category/subcategory' },
      { label: 'Current Page', active: true },
    ],
    layout: 'without background',
    showIcon: false,
    selected: false,
    disabled: false,
    hover: false,
    level: 'level2',
    separatorType: BreadcrumbSeparator.GreaterThan,
  },
};

export const WithClickHandlers: Story = {
  args: {
    items: [
      { label: 'Home', onClick: fn().mockName('navigateToHome') },
      { label: 'Products', onClick: fn().mockName('navigateToProducts') },
      { label: 'Category', onClick: fn().mockName('navigateToCategory') },
      { label: 'Subcategory', onClick: fn().mockName('navigateToSubcategory') },
      { label: 'Current Page', active: true },
    ],
    layout: 'pill background',
    showIcon: true,
    selected: false,
    disabled: false,
    hover: false,
    separatorType: BreadcrumbSeparator.Arrow,
    autoIcons: false,
    level: 'level3',
  },
};

