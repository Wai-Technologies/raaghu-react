import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import RdsBox from '../rds-box/rds-box';
import RdsTag from './rds-tag';

const meta: Meta<typeof RdsTag> = {
  title: 'Elements/Tag',
  component: RdsTag,
  parameters: {
        status: { type: 'stable' },
    layout: 'centered',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['filled', 'outlined'],
    },
    color: {
      control: 'select',
      options: ['default', 'primary', 'secondary', 'error', 'info', 'success', 'warning'],
    },
    size: {
      control: 'select',
      options: ['small', 'medium'],
    },
    removable: {
      control: 'boolean',
    },
    ['component' as string]: {
      control: { disable: true },
      table: { disable: true },
    },
    ref: {
      control: { disable: true },
      table: { disable: true },
    },
    avatar: {
      control: { disable: true },
      table: { disable: true },
    },
    deleteIcon: {
      control: { disable: true },
      table: { disable: true },
    },
    icon: {
      control: { disable: true },
      table: { disable: true },
    },
    onDelete: {
      control: { disable: true },
      table: { disable: true },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Default Tag',
  },
   parameters: {
    controls: { exclude: ['removable'] },
  }
};

export const Primary: Story = {
  args: {
    label: 'Primary Tag',
    color: 'primary',
  },
   parameters: {
    controls: { exclude: ['removable'] },
  }
};

export const Secondary: Story = {
  args: {
    label: 'Secondary Tag',
    color: 'secondary',
  },
   parameters: {
    controls: { exclude: ['removable'] },
  }
};

export const Removable: Story = {
  args: {
    label: 'Removable Tag',
    removable: true,
  },
  render: (args) => {
    const [tags, setTags] = useState(['Removable Tag', 'React', 'TypeScript']);
    return (
      <RdsBox sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {tags.map((label) => (
          <RdsTag
            key={label}
            {...args}
            label={label}
            onDelete={() => setTags((prev) => prev.filter((t) => t !== label))}
          />
        ))}
      </RdsBox>
    );
  },
  parameters: {
    controls: { exclude: ['label'] },
  },
};

export const Outlined: Story = {
  args: {
    label: 'Outlined Tag',
    variant: 'outlined',
    color: 'primary',
  },
   parameters: {
    controls: { exclude: ['removable'] },
  }
};

export const Small: Story = {
  args: {
    label: 'Small Tag',
    size: 'small',
    color: 'success',
  },
   parameters: {
    controls: { exclude: ['removable'] },
  }
};

export const Multiple: Story = {
  render: () => (
    <RdsBox sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <RdsTag label="React" color="primary" />
      <RdsTag label="TypeScript" color="secondary" />
      <RdsTag label="Material-UI" color="success" />
      <RdsTag label="Removable Tag"  onDelete={() => {}} removable/>
      <RdsTag label="Vite" color="info" variant="outlined" />
      <RdsTag label="ESLint" color="error" />
    </RdsBox>
  ),
  parameters: {
    controls: { disable: true },
  },
};
