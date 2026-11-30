import type { ArgTypes, Meta, StoryObj } from '@storybook/react-vite';
import { Paper, Typography } from '@mui/material';
import RdsGrid from './rds-grid';

const meta: Meta<typeof RdsGrid> = {
  title: 'Elements/Grid',
  component: RdsGrid,
  parameters: {
        status: { type: 'stable' },
    layout: 'fullscreen',
    controls: {
      include: ['container', 'spacing'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    container: {
      control: { type: 'boolean' },
    },
    spacing: {
      control: { type: 'number' },
    },
    children: {
      control: { disable: true },
      table: { disable: true },
    },
    ref: {
      control: { disable: true },
      table: { disable: true },
    },
    // `component` is not part of RdsGridProps; spread so the hidden-control entries are kept.
    ...({
      component: { control: { disable: true }, table: { disable: true } },
    } satisfies ArgTypes),
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: (
      <div style={{ flex: 1, padding: "15px" }}>
        <Paper sx={{ p: 2, textAlign: 'center' }}>
          <Typography>Grid Content</Typography>
        </Paper>
      </div>
    ),
  },
};

export const Container: Story = {
  args: {
    container: true,
    spacing: 2,
    sx: { p: 2 },
    children: (
      <>
        <div style={{ flex: 1 }}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography>Item 1</Typography>
          </Paper>
        </div>
        <div style={{ flex: 1 }}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography>Item 2</Typography>
          </Paper>
        </div>
      </>
    ),
  },
};
