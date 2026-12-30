
import { expect, within } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';
import RdsTable from './rds-table';
import DeleteIcon from '@mui/icons-material/Delete';
import RdsProgress from '../rds-progress/rds-progress';
import RdsAvatar from '../rds-avatar/rds-avatar';
import RdsBadge from '../rds-badge/rds-badge';
import RdsIconButton from '../rds-icon-button/rds-icon-button';
import RdsButton from '../rds-button/rds-button';

const meta: Meta<typeof RdsTable> = {
  title: 'Elements/Table',
  component: RdsTable,
  parameters: {
        status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: ['rows', 'columns','onRowAction','onPageChange','onPageSizeChange','selected','onSelectionChange','selectedRows','onRowSelect','className','component'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    size: {
      control: { type: 'select' },
      options: ['small', 'medium'],
    },
    sortDirection: { control: 
      { type: 'select' }, 
      options: ['asc', 'desc'] 
    },
     defaultSortDirection: { 
      control: 
      { type: 'select' }, 
      options: ['asc', 'desc'] 
    },
    stickyHeader: {
      control: { type: 'boolean' },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const defaultTableData = Array.from({ length: 16 }, (_, index) => {
  const id = (index + 1).toString();
  return {
    id,
    text1: 'Text',
    badge1: 'Badge',
    radio1: 'radio',
    checkbox1: 'checkbox',
    text2: 'Text',
    menuIcon: '⋮',
    textColumn: 'Text\nText',
    user: {
      name: 'Jane Doe',
      subtitle: 'Designation',
      src: `/path/to/avatar${id}.jpg`,
    },
    sampleText: 'This is a sample text',
    linkText: 'Text',
    progressBar1: 'progress',
    textNew1: 'Text',
    badge6: 'Badge',
    badge7: 'Badge',
    progressText: 'Text',
    text3: 'Text',
    badge2: 'Badge',
    badge3: 'Badge',
    textNew2: 'Text',
    badge4: 'Badge',
    badge5: 'Badge',
    text5: 'Text',
    text6: 'Text',
    deleteAction: 'delete',
  };
});

const sampleUsers = [
  { name: 'John Doe', email: 'john@example.com' },
  { name: 'Jane Smith', email: 'jane@example.com' },
  { name: 'Bob Johnson', email: 'bob@example.com' },
  { name: 'Alice Williams', email: 'alice@example.com' },
  { name: 'Charlie Brown', email: 'charlie@example.com' },
  { name: 'Diana Prince', email: 'diana@example.com' },
  { name: 'Ethan Hunt', email: 'ethan@example.com' },
  { name: 'Fiona Gallagher', email: 'fiona@example.com' },
  { name: 'George Miller', email: 'george@example.com' },
  { name: 'Hannah Lee', email: 'hannah@example.com' },
  { name: 'Ian Curtis', email: 'ian@example.com' },
  { name: 'Julia Roberts', email: 'julia@example.com' },
  { name: 'Kevin Morgan', email: 'kevin@example.com' },
  { name: 'Laura Cox', email: 'laura@example.com' },
  { name: 'Michael Scott', email: 'michael@example.com' },
  { name: 'Nina Patel', email: 'nina@example.com' },
];

const sampleRoles = ['Admin', 'User', 'Moderator'] as const;
const sampleStatuses = ['Active', 'Inactive'] as const;
const sampleBadges = ['Badge', 'Image'] as const;

const sampleData = sampleUsers.map((user, index) => {
  const id = (index + 1).toString();
  return {
    id,
    name: user.name,
    email: user.email,
    role: sampleRoles[index % sampleRoles.length],
    user: {
      name: user.name,
      subtitle: 'Designation',
      src: `/path/to/avatar${id}.jpg`,
    },
    badge: sampleBadges[index % sampleBadges.length],
    status: sampleStatuses[index % sampleStatuses.length],
  };
});

const defaultColumns = [
  { 
    id: 'menuIcon', 
    label: 'Text', 
    minWidth: 60,
    type: 'text' as const,
    sortable: true,
    align: 'center' as const
  },
  { 
    id: 'text1', 
    label: 'Text', 
    minWidth: 80,
    type: 'text' as const,
    sortable: true
  },
  { 
    id: 'badge1', 
    label: 'Text', 
    minWidth: 60,
    type: 'text' as const,
    sortable: true,
    format: () => (
        <RdsBadge 
          badgeContent="Badge" 
          color="secondary" 
          size="small" 
          shape="rectangle"
        />
    )
  },
  { 
    id: 'radio1', 
    label: 'Text', 
    type: 'radio' as const,
    minWidth: 80,
    align: 'center' as const
  },
  { 
    id: 'checkbox1', 
    label: 'Text', 
    type: 'checkbox' as const,
    minWidth: 80,
    align: 'center' as const
  },
  { 
    id: 'text2', 
    label: 'Text', 
    minWidth: 80,
    type: 'text' as const,
    sortable: true
  },
  { 
    id: 'textColumn', 
    label: 'Text', 
    minWidth: 80,
    type: 'text' as const,
    sortable: true,
    format: (value: string) => {
      const lines = value.split('\n');
      return (
        <div className="rds-table__multiline-text">
          <div className="rds-table__multiline-text-primary">{lines[0]}</div>
          {lines[1] && <div className="rds-table__multiline-text-secondary">{lines[1]}</div>}
        </div>
      );
    }
  },
  { 
    id: 'user', 
    label: 'Text', 
    type: 'text' as const,
    minWidth: 250,
    sortable: true,
    format: () => (
      <RdsAvatar
        alt="User Avatar"
        description="Developer"
        displayStyle="with-name"
        name="Wai Technologies"
        showDesignation
        showName
        size="small"
      />
    )
  },
  { 
    id: 'sampleText', 
    label: 'Text', 
    minWidth: 165,
    type: 'text' as const,
    sortable: true
  },
  { 
    id: 'linkText', 
    label: 'Text', 
    minWidth: 80,
    type: 'text' as const,
    sortable: true,
    format: (value: string) => (
      <span className="rds-table__link-text">
        {value}
      </span>
    )
  },
  { 
    id: 'progressBar1', 
    label: 'Text', 
    minWidth: 120,
    type: 'text' as const,
    sortable: true,
    format: () => (
      <div className="rds-table__progress-container">
        <RdsProgress
          color="primary"
          stepperType="circle"
          steps={4}
          shape="line"
          mode="determinate"
        />
        <span className="rds-table__progress-text">Text</span>
      </div>
    )
  },
  { 
    id: 'text5', 
    label: 'Text', 
    minWidth: 180,
    type: 'text' as const,
    sortable: true,
    format: (value: string) => (
      <div className="rds-table__content-row">
        <span>{value}</span>
        <div className="rds-table__badge-group">
          <RdsBadge 
            badgeContent="Active" 
            color="secondary" 
            size="small" 
            shape="rectangle"
          />
          <RdsBadge 
            badgeContent="Pending" 
            color="secondary" 
            size="small" 
            shape="rectangle"
          />
        </div>
      </div>
    )
  },
  { 
    id: 'deleteAction', 
    label: 'Text', 
    minWidth: 80,
    type: 'text' as const,
    align: 'center' as const,
    sortable: true,
    format: () => (
      <RdsIconButton color="error" aria-label="Delete row">
        <DeleteIcon />
      </RdsIconButton>
    )
  },
  { 
    id: 'text6', 
    label: 'Text', 
    minWidth: 180,
    type: 'text' as const,
    sortable: true,
    format: (value: string) => (
      <div className="rds-table__content-row">
        <div className="rds-table__badge-group">
          <RdsBadge 
            badgeContent="Active" 
            color="secondary" 
            size="small" 
            shape="rectangle"
          />
          <RdsBadge 
            badgeContent="Pending" 
            color="secondary" 
            size="small" 
            shape="rectangle"
          />
        </div>
        <span>{value}</span>
      </div>
    )
  }
];

const columns = [
  { id: 'id', label: 'ID', minWidth: 70, sortable: true },
  { id: 'name', label: 'Name', minWidth: 150, sortable: true },
  { id: 'email', label: 'Email', minWidth: 200, sortable: true },
  { id: 'role', label: 'Role', minWidth: 120, sortable: true },
];

export const Default: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <RdsTable
        {...args}
        selected={selected}
        onSelectionChange={(ids) => setSelected(ids)}
        defaultSortBy="id"
        defaultSortDirection="asc"
      />
    );
  },
  args: {
    rows: defaultTableData,
    columns: defaultColumns,
    selectable: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole('table');
    await expect(table).toBeVisible();
  },
};

export const SmallSize: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <RdsTable
        {...args}
        selected={selected}
        onSelectionChange={(ids) => setSelected(ids)}
        defaultSortBy="id"
        defaultSortDirection="asc"
      />
    );
  },
  args: {
    rows: sampleData,
    columns: columns,
    size: 'small',
    selectable: false,
  },
};

export const StickyHeader: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <RdsTable
        {...args}
        selected={selected}
        onSelectionChange={(ids) => setSelected(ids)}
        defaultSortBy="id"
        defaultSortDirection="asc"
      />
    );
  },
  args: {
    rows: sampleData,
    columns: columns,
    stickyHeader: true,
    selectable: false,
  },
};

export const LargeDataset: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <RdsTable
        {...args}
        selected={selected}
        onSelectionChange={(ids) => setSelected(ids)}
        defaultSortBy="id"
        defaultSortDirection="asc"
      />
    );
  },
  args: {
    rows: Array.from({ length: 20 }, (_, index) => ({
      id: (index + 1).toString(),
      name: `User ${index + 1}`,
      email: `user${index + 1}@example.com`,
      role: index % 3 === 0 ? 'Admin' : index % 2 === 0 ? 'Moderator' : 'User',
    })),
    columns: columns,
    stickyHeader: true,
    selectable: false,
  },
};

export const WithActions: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <RdsTable
        {...args}
        selected={selected}
        onSelectionChange={(ids) => setSelected(ids)}
        defaultSortBy="id"
        defaultSortDirection="asc"
      />
    );
  },
  args: {
    rows: sampleData,
    columns: [
      ...columns,
      {
        id: 'actions',
        label: 'Actions',
        minWidth: 150,
        sortable: false,
        format: () => (
          <div className="rds-table__actions">
            <RdsButton variant="transparent" color="primary" size="small" textCase="unset">
              Edit
            </RdsButton>
            <RdsButton variant="transparent" color="error" size="small" textCase="unset">
              Delete
            </RdsButton>
          </div>
        ),
      },
    ],
    selectable: false,
  },
};

export const Empty: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <RdsTable
        {...args}
        selected={selected}
        onSelectionChange={(ids) => setSelected(ids)}
        defaultSortBy="id"
        defaultSortDirection="asc"
      />
    );
  },
  args: {
    rows: [],
    columns: columns,
    selectable: false,
  },
};
