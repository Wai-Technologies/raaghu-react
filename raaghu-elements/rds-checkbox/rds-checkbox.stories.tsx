import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import RdsCheckbox from './rds-checkbox';

const meta: Meta<typeof RdsCheckbox> = {
  title: 'Elements/Checkbox',
  component: RdsCheckbox,
  parameters: {
        a11y: { test: 'todo' },
        status: { type: 'stable' },
    layout: 'padded',
  controls: { exclude: ['cssStyle', 'slots', 'slotProps', 'component'] },
  },
  tags: ['autodocs', 'stable'],
  // `status` is controlled: write the toggled value back to the story args so the canvas stays interactive.
  render: function InteractiveCheckbox(args) {
    const [, updateArgs] = useArgs();
    return (
      <RdsCheckbox
        {...args}
        onChange={(event, checked) => {
          if (args.status !== undefined) updateArgs({ status: checked ? 'checked' : 'unchecked' });
          args.onChange?.(event, checked);
        }}
      />
    );
  },
  argTypes: {
    labeltext: {
      control: 'text',
      description: 'Label text for the checkbox',
    },
    status: {
      control: 'select',
      options: ['checked', 'unchecked', 'indeterminate'],
      description: 'Status control for the checkbox',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the checkbox is disabled',
    },
    isDisabled: { control: { disable: true }, table: { disable: true } },
    style: {
      control: 'select',
      options: ['square', 'circular'],
      description: 'Visual style variant of the checkbox',
    },
    state: { control: { disable: true }, table: { disable: true } },
    showText: {
      control: 'boolean',
      description: 'Whether to show the label text',
    },
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'default'],
      description: 'Color of the checkbox',
    },
    size: {
      control: 'select',
      options: ['small', 'medium'],
      description: 'Size of the checkbox',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    labeltext: 'Default Checkbox',
    disabled: false,
  },
};

export const Checked: Story = {
  args: {
    labeltext: 'Checked Checkbox',
    status: 'checked',
  },
};

export const Disabled: Story = {
  args: {
    labeltext: 'Disabled Checkbox',
    disabled: true,
  },
};

export const DisabledChecked: Story = {
  args: {
    labeltext: 'Disabled Checked',
    status: 'checked',
    disabled: true,
  },
};

export const Indeterminate: Story = {
  args: {
    labeltext: 'Indeterminate Checkbox',
    status: 'indeterminate',
  },
};

export const Primary: Story = {
  args: {
    labeltext: 'Primary Color',
    color: 'primary',
    status: 'checked',
  },
};

export const Secondary: Story = {
  args: {
    labeltext: 'Secondary Color',
    color: 'secondary',
    status: 'checked',
  },
};

export const Small: Story = {
  args: {
    labeltext: 'Small Checkbox',
    size: 'small',
  },
};

export const Unchecked: Story = {
  args: {
    labeltext: 'Unchecked Checkbox',
    status: 'unchecked',
  },
};

export const WithoutLabel: Story = {
  args: {
    status: 'checked',
  },
};