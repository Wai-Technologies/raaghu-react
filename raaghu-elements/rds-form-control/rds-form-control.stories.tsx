import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import { expect } from 'storybook/test';
import RdsCheckbox from '../rds-checkbox/rds-checkbox';
import RdsSelect from '../rds-select/rds-select';
import RdsTextField from '../rds-text-field/rds-text-field';
import RdsFormControl, { type RdsFormControlProps } from './rds-form-control';

const renderControl = (field: (args: RdsFormControlProps) => ReactElement) => (args: RdsFormControlProps) => (
  <RdsFormControl {...args}>
    {args.group
      ? ['Reading', 'Music', 'Cricket'].map((option) => (
          <RdsCheckbox key={option} label={option} size={args.size} disabled={args.disabled} />
        ))
      : field(args)}
  </RdsFormControl>
);

const textField = (placeholder: string) =>
  renderControl(({ error, variant, size, fullWidth, disabled }) => (
    <RdsTextField {...{ placeholder, error, variant, size, fullWidth, disabled }} />
  ));

const countries = [
  { value: 'us', label: 'United States' },
  { value: 'ca', label: 'Canada' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'de', label: 'Germany' },
  { value: 'gb', label: 'United Kingdom of Great Britain and Northern Ireland' },
];

const meta: Meta<typeof RdsFormControl> = {
  title: 'Elements/Form Control',
  component: RdsFormControl,
  parameters: {
    status: { type: 'stable' },
    layout: 'centered',
    controls: {
      include: [
        'label',
        'helperText',
        'variant',
        'size',
        'error',
        'required',
        'disabled',
        'fullWidth',
        'group',
      ],
    },
  },
  tags: ['autodocs', 'stable'],
  render: textField('Enter your email'),
  args: {
    label: 'Email Address',
    helperText: "We'll never share your email.",
    error: false,
    required: false,
    disabled: false,
    fullWidth: false,
    group: false,
    variant: 'outlined',
    size: 'medium',
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Label text displayed above the form control',
    },
    helperText: {
      control: 'text',
      description: 'Helper text displayed below the form control',
    },
    variant: {
      control: { type: 'select' },
      options: ['standard', 'outlined', 'filled'],
    },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium'],
    },
    disabled: {
      control: { type: 'boolean' },
    },
    error: {
      control: { type: 'boolean' },
    },
    required: {
      control: { type: 'boolean' },
    },
    fullWidth: {
      control: { type: 'boolean' },
    },
    group: {
      control: { type: 'boolean' },
      description: 'Wrap children in a FormGroup (e.g. checkbox/radio groups)',
    },
    children: {
      control: { disable: true },
      table: { disable: true },
    },
    className: {
      control: { disable: true },
      table: { disable: true },
    },
    sx: {
      control: { disable: true },
      table: { disable: true },
    },
    classes: {
      control: { disable: true },
      table: { disable: true },
    },
    component: {
      control: { disable: true },
      table: { disable: true },
    },
    ref: {
      control: { disable: true },
      table: { disable: true },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el =
      canvasElement.querySelector('input, select, textarea') ||
      canvasElement.firstElementChild;
    expect(el).toBeTruthy();
  },
};

export const WithTextField: Story = { ...Default };

export const CheckboxGroup: Story = {
  args: {
    label: 'Which hobbies do you have?',
    helperText: 'Choose one or more.',
    group: true,
  },
};

export const WithSelect: Story = {
  args: {
    label: 'Country',
    helperText: 'Select your country',
  },
  render: renderControl(({ error, variant, size, fullWidth, disabled }) => (
    <RdsSelect options={countries} defaultValue="uk" {...{ error, variant, size, fullWidth, disabled }} />
  )),
};

export const Error: Story = {
  args: {
    label: 'Email Address',
    helperText: 'This field is required.',
    error: true,
  },
};

export const Required: Story = {
  args: {
    label: 'Email Address',
    helperText: 'This field is required.',
    required: true,
    error: false,
  },
};

export const Disabled: Story = {
  args: {
    label: 'Email Address',
    helperText: 'This field is disabled.',
    disabled: true,
    error: false,
  },
};

export const FullWidth: Story = {
  args: {
    label: 'Full Width Field',
    helperText: 'This form control spans the full width.',
    fullWidth: true,
    error: false,
  },
  render: textField('This field takes full width'),
};

export const Small: Story = {
  args: {
    label: 'Small Size',
    helperText: 'This is a small sized field.',
    size: 'small',
    error: false,
  },
  render: textField('Small sized field'),
};
