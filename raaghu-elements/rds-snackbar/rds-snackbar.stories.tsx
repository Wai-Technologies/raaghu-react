import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsSnackbar from './rds-snackbar';
import { useState, useEffect } from 'react';
import RdsButton from '../rds-button/rds-button';

const meta: Meta<typeof RdsSnackbar> = {
  title: 'Elements/Snackbar',
  component: RdsSnackbar,
  parameters: {
        status: { type: 'stable' },
    layout: 'padded',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    onClose: {
      action: 'onClose',
      control: { disable: true },
      table: { disable: true },
    },
    message: {
      control: 'text',
      description: 'Message to display',
    },
    color: {
      control: 'select',
      options: ['error', 'warning', 'info', 'success'],
      description: 'Type of snackbar',
    },
    open: {
      control: 'boolean',
      description: 'Whether snackbar is open',
    },
    autoHideDuration: {
      control: 'number',
      description: 'Duration before auto-hide (ms)',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const SnackbarTemplate = (args: any) => {
  const [open, setOpen] = useState<boolean>(!!args.open);

  useEffect(() => {
    setOpen(!!args.open);
  }, [args.open]);

  return (
    <>
      <RdsButton
        color="primary"
        layout="text-only"
        shape="rectangle"
        size="medium"
        variant="filled"
        textCase="unset"
        onClick={() => setOpen(true)}
      >
        Show Snackbar
      </RdsButton>
      <RdsSnackbar
        {...args}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
};

export const Default = {
  render: SnackbarTemplate,
  args: {
    message: 'Operation completed successfully!',
    color: 'success' as const,
  },
};

export const Success: Story = { ...Default };

export const Error = {
  render: SnackbarTemplate,
  args: {
    message: 'An error occurred. Please try again.',
    color: 'error',
  },
};

export const Warning = {
  render: SnackbarTemplate,
  args: {
    message: 'This action cannot be undone.',
    color: 'warning',
  },
};

export const Info = {
  render: SnackbarTemplate,
  args: {
    message: 'Your changes have been saved.',
    color: 'info',
  },
};

export const AutoHide = {
  render: SnackbarTemplate,
  args: {
    message: 'This will disappear in 2 seconds',
    color: 'info',
    autoHideDuration: 2000,
  },
};

