import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArgTypes, Description, Primary, Stories, Subtitle, Title } from '@storybook/addon-docs/blocks';
import { expect, userEvent } from 'storybook/test';
import { Box } from '@mui/material';
import RdsCollapse from './rds-collapse';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';

const meta: Meta<typeof RdsCollapse> = {
  title: 'Elements/Collapse',
  component: RdsCollapse,
  parameters: {
        status: { type: 'stable' },
    layout: 'centered',
    // All stories: hide from Controls panel only. `expanded` would override `defaultExpanded`,
    // and `children` is JSX that can't be edited as an object.
    controls: { exclude: ['timeout', 'onToggle', 'data-testid', 'expanded', 'children'] },
    // Docs uses ArgTypes so onToggle still appears in Docs (no table.disable).
    docs: {
      page: () => (
        <>
          <Title />
          <Subtitle />
          <Description />
          <Primary />
          <ArgTypes />
          <Stories />
        </>
      ),
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    expanded: {
      control: 'boolean',
    },
    defaultExpanded: {
      control: 'boolean',
      description: 'Initial expanded state when `expanded` is not given. Defaults to `false`.',
    },
    hideToggle: {
      control: 'boolean',
    },
    // Leave title as on development (follow-up separately); do not change in this PR.
    title: { control: { disable: true }, table: { disable: true } },
    // Docs Show (ArgTypes); Controls Hide (exclude above).
    onToggle: {
      control: false,
      description: 'Called when the collapse open state changes.',
    },
    // Not a declared public prop — hide from Docs + Controls.
    'data-testid': { control: false, table: { disable: true } },
    slots: { control: { disable: true }, table: { disable: true } },
    slotProps: { control: { disable: true }, table: { disable: true } },
    ref: { control: { disable: true }, table: { disable: true } },
  },
  args: {
    defaultExpanded: false,
    hideToggle: false,
  },
  // `defaultExpanded` is only read on mount, so remount when the control changes.
  render: (args) => <RdsCollapse key={String(args.defaultExpanded)} {...args} />,
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: 'Collapsible Section',
    defaultExpanded: false,
    children: (
      <Box className="rds-collapse__story-box">
        <RdsTypography variant="body1" component="div" paragraph>
          This is the content that can be collapsed and expanded.
        </RdsTypography>
        <RdsTypography variant="body2" component="div" color="text.secondary">
          You can put any content here including text, images, forms, or other components.
        </RdsTypography>
      </Box>
    ),
  },
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button');
    await expect(button).toBeInTheDocument();
    await userEvent.click(button);
    await expect(await canvas.findByText('This is the content that can be collapsed and expanded.')).toBeInTheDocument();
  },
};

export const Expanded: Story = {
  args: {
    title: 'Initially Expanded',
    defaultExpanded: true,
    children: (
      <Box className="rds-collapse__story-box rds-collapse__story-box--primary">
        <RdsTypography variant="body1" component="div" paragraph>
          This collapse component starts in an expanded state.
        </RdsTypography>
        <RdsTypography variant="body2" component="div">
          Click the arrow button to collapse this content.
        </RdsTypography>
      </Box>
    ),
  },
};

export const NoTitle: Story = {
  args: {
    defaultExpanded: false,
    hideToggle: false,
    children: (
      <Box className="rds-collapse__story-box rds-collapse__story-box--secondary">
        <RdsTypography variant="h6" component="div" gutterBottom>
          Content without title
        </RdsTypography>
        <RdsTypography variant="body2" component="div">
          This collapse component has no title, just a toggle button.
        </RdsTypography>
      </Box>
    ),
  },
};

export const NoToggleButton: Story = {
  args: {
    title: 'No Toggle Button',
    defaultExpanded: true,
    hideToggle: true,
    children: (
      <Box className="rds-collapse__story-box rds-collapse__story-box--success">
        <RdsTypography variant="body1" component="div">
          This collapse component has no toggle button and is controlled externally.
        </RdsTypography>
      </Box>
    ),
  },
};

export const LongContent: Story = {
  args: {
    title: 'Long Content Example',
    defaultExpanded: false,
    children: (
      <Box className="rds-collapse__story-box rds-collapse__story-box--warning">
        <RdsTypography variant="h6" component="div" gutterBottom>
          Lorem Ipsum
        </RdsTypography>
        <RdsTypography variant="body2" component="div" paragraph>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
        </RdsTypography>
        <RdsTypography variant="body2" component="div" paragraph>
          Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
        </RdsTypography>
        <RdsTypography variant="body2" component="div">
          Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.
        </RdsTypography>
      </Box>
    ),
  },
};
