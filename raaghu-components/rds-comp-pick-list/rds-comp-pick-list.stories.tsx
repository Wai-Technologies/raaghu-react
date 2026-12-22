import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import RdsCompPickList from './rds-comp-pick-list';
import RdsAvatar from '../../raaghu-elements/rds-avatar/rds-avatar';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import { ArgTypes, Description, Primary, Stories, Subtitle, Title } from '@storybook/addon-docs/blocks';

interface Country {
  id: string;
  label: string;
}

const countries: Country[] = [
  { id: 'in', label: 'India' },
  { id: 'us', label: 'United States' },
  { id: 'gb', label: 'United Kingdom' },
  { id: 'de', label: 'Germany' },
  { id: 'fr', label: 'France' },
  { id: 'jp', label: 'Japan' },
  { id: 'au', label: 'Australia' },
  { id: 'br', label: 'Brazil' },
  { id: 'ca', label: 'Canada' },
  { id: 'sg', label: 'Singapore' },
];

interface Member {
  id: number;
  name: string;
  role: string;
}

const members: Member[] = [
  { id: 1, name: 'Asha Patel', role: 'Product designer' },
  { id: 2, name: 'Daniel Kim', role: 'Frontend engineer' },
  { id: 3, name: 'Maria Garcia', role: 'QA engineer' },
  { id: 4, name: 'Liam Smith', role: 'Backend engineer' },
  { id: 5, name: 'Noor Hassan', role: 'Engineering manager' },
  { id: 6, name: 'Kenji Sato', role: 'Data analyst' },
];

// Props table comes from the meta, so hiding a control on a story keeps its docs row.
const PropsDocsPage = () => (
  <>
    <Title />
    <Subtitle />
    <Description />
    <Primary />
    <ArgTypes />
    <Stories />
  </>
);

// Set per story: a meta-level filter would also drop rows from the docs table.
const storyParameters = {
  controls: {
    include: [
      'sourceHeader',
      'targetHeader',
      'filter',
      'selectionMode',
      'showReorderControls',
      'dragDrop',
      'disabled',
      'size',
    ],
  },
};

const meta = {
  title: 'Components/Pick List',
  component: RdsCompPickList,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    docs: {
      page: PropsDocsPage,
      description: {
        component:
          'Two lists side by side. Select items and move them with the centre buttons, by drag and drop, by double-click or with Enter; reorder each list with the buttons beside it or by dragging. Dragging a selected item moves all selected items. ' +
          'Keyboard: Tab to a list, Arrow keys to move, Space to select, Shift+Arrow to extend the selection, Ctrl/Cmd+A to select all, Enter to move, Alt+Arrow Up/Down to reorder.',
      },
    },
  },
  tags: ['autodocs', 'stable'],
  args: {
    onChange: fn(),
  },
  argTypes: {
    value: { control: false, description: 'Source and target lists (controlled).' },
    defaultValue: { control: 'object', description: 'Initial source and target lists (uncontrolled).' },
    onChange: { control: false, description: 'Called with `{ source, target }` and `{ action, items, list }` after a move or reorder.' },
    itemTemplate: { control: false, description: 'Custom rendering of an item.' },
    sourceHeader: { control: 'text', description: 'Header of the source list.' },
    targetHeader: { control: 'text', description: 'Header of the target list.' },
    filter: { control: 'boolean', description: 'Shows a filter box above each list.', table: { defaultValue: { summary: 'false' } } },
    selectionMode: {
      control: 'select',
      options: ['single', 'multiple'],
      description: 'Single or multiple selection.',
      table: { defaultValue: { summary: 'multiple' } },
    },
    showReorderControls: {
      control: 'boolean',
      description: 'Shows the move up / down / top / bottom buttons.',
      table: { defaultValue: { summary: 'true' } },
    },
    dragDrop: {
      control: 'boolean',
      description: 'Lets users drag items between the lists (and within a list when reorder controls are on). Items show a grab cursor.',
      table: { defaultValue: { summary: 'false' } },
    },
    disabled: { control: 'boolean', description: 'Disables the pick list.', table: { defaultValue: { summary: 'false' } } },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      description: 'Size of the buttons and the list height.',
      table: { defaultValue: { summary: 'medium' } },
    },
    className: { control: 'text', description: 'CSS class applied to the root.' },
    sx: { control: 'object', description: 'System styles applied to the root.' },
    ref: { control: false, description: 'Ref to the root element; assign it in code.' },
  },
} satisfies Meta<typeof RdsCompPickList<Country>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: storyParameters,
  args: {
    defaultValue: { source: countries.slice(0, 7), target: countries.slice(7) },
    sourceHeader: 'Available countries',
    targetHeader: 'Selected countries',
    selectionMode: 'multiple',
    showReorderControls: true,
    dragDrop: false,
    filter: false,
    disabled: false,
    size: 'medium',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('option', { name: 'India' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Move selected to target' }));
    const target = canvas.getByRole('listbox', { name: 'Selected countries' });
    await expect(within(target).getByRole('option', { name: 'India' })).toBeInTheDocument();
    await expect(args.onChange).toHaveBeenCalled();
  },
};

export const WithFilter: Story = {
  parameters: storyParameters,
  args: {
    ...Default.args,
    filter: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await fireEvent.input(canvas.getByRole('textbox', { name: 'Filter available items' }), { target: { value: 'an' } });
    const source = canvas.getByRole('listbox', { name: 'Available countries' });
    await waitFor(() => expect(within(source).queryByRole('option', { name: 'India' })).not.toBeInTheDocument());
    await expect(within(source).getByRole('option', { name: 'Germany' })).toBeInTheDocument();
  },
};

export const CustomItemTemplate: Story = {
  parameters: storyParameters,
  args: {
    defaultValue: { source: members.slice(0, 4), target: members.slice(4) },
    sourceHeader: 'Team members',
    targetHeader: 'Project members',
    itemTemplate: (item) => {
      const member = item as unknown as Member;
      return (
        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--rds-spacing-sm)' }}>
          <RdsAvatar name={member.name} size="small" showName={false} aria-hidden="true" />
          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <RdsTypography component="span" variant="body2" sx={{ fontWeight: 'var(--rds-font-weight-medium)' }}>
              {member.name}
            </RdsTypography>
            <RdsTypography component="span" variant="caption" sx={{ color: 'var(--rds-color-text-secondary)' }}>
              {member.role}
            </RdsTypography>
          </span>
        </span>
      );
    },
  } as Story['args'],
};

export const DragAndDrop: Story = {
  parameters: storyParameters,
  args: {
    ...Default.args,
    dragDrop: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('option', { name: 'India' })).toHaveAttribute('draggable', 'true');
  },
};

export const WithoutReorderControls: Story = {
  parameters: storyParameters,
  args: {
    ...Default.args,
    showReorderControls: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: 'Move up' })).not.toBeInTheDocument();
  },
};

export const Disabled: Story = {
  parameters: storyParameters,
  args: {
    ...Default.args,
    disabled: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const button of canvas.getAllByRole('button')) {
      await expect(button).toBeDisabled();
    }
  },
};
