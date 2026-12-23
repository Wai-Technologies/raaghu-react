import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsButton from './rds-button';

const ICON_LAYOUT = { arg: 'layout', neq: 'text-only' };
const ICON_NAMES = ['add', 'delete', 'save', 'edit', 'close', 'arrow-forward', 'arrow-back', 'circle', 'chevron_left', 'chevron_right', 'chevron_up', 'chevron_down'];

const meta: Meta<typeof RdsButton> = {
  title: 'Elements/Button',
  component: RdsButton,
  parameters: {
      status: { type: 'stable' },
  layout: 'padded',
  controls: { exclude: ['component'] },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    children: {
      control: 'text',
      description: 'The button label',
    },
 variant: {
  control: 'select',
  options: ['filled', 'outlined', 'transparent'],
  description: 'The visual variant of the button',
},
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'error', 'warning', 'success'],
      description: 'The color of the button',
    },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      description: 'The size of the button',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the button is disabled',
    },
    loading: {
      control: 'boolean',
      description: 'Whether the button is in loading state',
    },
    shape: {
      control: 'select',
      options: ['pill', 'rectangle'],
      description: 'The shape of the button',
    },
    selected: {
      control: 'boolean',
      description: 'Applies the selected treatment for toggle-style buttons',
    },
    layout: {
      control: 'select',
      options: ["icon+text", "icon-only", "text-only"],
      description: 'The layout of the button',
    },
    showLeftIcon: {
      control: 'boolean',
      description: 'Control to show/hide left icon (Add icon)',
      if: ICON_LAYOUT,
    },
    showRightIcon: {
      control: 'boolean',
      description: 'Control to show/hide right icon (Save icon)',
      if: ICON_LAYOUT,
    },
    changeLeftIcon: {
      control: 'select',
      options: ICON_NAMES,
      description: 'Icon on the left side',
      if: ICON_LAYOUT,
    },
    changeRightIcon: {
      control: 'select',
      options: ICON_NAMES,
      description: 'Icon on the right side',
      if: ICON_LAYOUT,
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'Default Button',
    variant: 'filled',
    color: 'primary',
    size: 'medium',
    disabled: false,
    loading: false,
    shape: 'rectangle',
    layout: 'text-only',
    showLeftIcon: true,
    showRightIcon: false,
    changeLeftIcon: 'add',
    changeRightIcon: 'save',
  },
};

export const Disabled: Story = {
  args: {
    children: 'Disabled Button',
    disabled: true,
  },
};

export const Large: Story = {
  args: {
    children: 'Large Button',
    size: 'large',
   variant: 'filled',
  },
};

export const Loading: Story = {
  args: {
    children: 'Loading Button',
    loading: true,
    variant: 'filled',
  },
};

export const Outlined: Story = {
  args: {
    children: 'Outlined Button',
    variant: 'outlined',
  },
};

export const Primary: Story = {
  args: {
    children: 'Primary Button',
    variant: 'filled',
    color: 'primary',
  },
};

export const Secondary: Story = {
  args: {
    children: 'Secondary Button',
   variant: 'filled',
    color: 'secondary',
  },
};

export const Small: Story = {
  args: {
    children: 'Small Button',
    size: 'small',
    variant: 'filled',
  },
};

export const Transparent: Story = {
  args: {
    children: 'Transparent Button',
   variant: 'transparent',
  },
};

export const WithEndIcon: Story = {
  args: {
    children: 'Save Item',
   variant: 'filled',
    color: 'primary',
    showRightIcon: true,
    changeRightIcon: 'save',
  },
};

export const WithStartIcon: Story = {
  args: {
    children: 'Add Item',
    variant: 'filled',
    showLeftIcon: true,
    changeLeftIcon: 'add',
  },
};
