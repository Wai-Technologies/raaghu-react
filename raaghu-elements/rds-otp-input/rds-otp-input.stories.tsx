import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsOtpInput from './rds-otp-input';
import RdsButton from '../rds-button/rds-button';
import RdsBox from '../rds-box/rds-box';

const meta: Meta<typeof RdsOtpInput> = {
  title: 'Elements/Otp Input',
  component: RdsOtpInput,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    length: { control: { type: 'number', min: 1, max: 10 }, description: 'Number of boxes' },
    type: { control: 'select', options: ['numeric', 'alphanumeric'], description: 'Which characters are allowed' },
    mask: { control: 'boolean', description: 'Shows dots instead of the characters' },
    disabled: { control: 'boolean' },
    error: { control: 'boolean', description: 'Red borders' },
    helperText: { control: 'text', description: 'Message below the boxes' },
    label: { control: 'text', description: 'Text above the boxes; names the group' },
    autoFocus: { control: 'boolean', description: 'Focuses the first box on mount' },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    value: { control: false, table: { disable: true } },
    defaultValue: { control: false, table: { disable: true } },
    onChange: { control: false, table: { disable: true } },
    onComplete: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    ref: { control: false, table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { label: 'Verification code' },
};

export const FourDigits: Story = {
  args: { label: 'PIN', length: 4 },
};

export const Alphanumeric: Story = {
  args: { label: 'Access code', type: 'alphanumeric', length: 6 },
};

export const Masked: Story = {
  args: { label: 'Secure PIN', length: 4, mask: true },
};

export const WithError: Story = {
  args: {
    label: 'Verification code',
    error: true,
    defaultValue: '123',
    helperText: 'The code you entered is incorrect.',
  },
};

export const Disabled: Story = {
  args: { label: 'Verification code', disabled: true, defaultValue: '4829' },
};

export const Controlled: Story = {
  render: (args) => {
    const [code, setCode] = useState('');
    return (
      <RdsBox sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--rds-spacing-md)' }}>
        <RdsOtpInput
          {...args}
          label="Verification code"
          value={code}
          onChange={setCode}
          helperText={`Current value: ${code || '(empty)'}`}
        />
        <RdsButton variant="outlined" onClick={() => setCode('')}>
          Reset
        </RdsButton>
      </RdsBox>
    );
  },
};

export const Sizes: Story = {
  render: (args) => (
    <RdsBox sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--rds-spacing-lg)' }}>
      <RdsOtpInput {...args} size="small" label="Small" />
      <RdsOtpInput {...args} size="medium" label="Medium" />
      <RdsOtpInput {...args} size="large" label="Large" />
    </RdsBox>
  ),
};
