import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsAccordion, { type RdsAccordionProps } from './rds-accordion';
import RdsTypography from '../rds-typography/rds-typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import AddIcon from '@mui/icons-material/Add';
import { useEffect, useState } from 'react';

const meta: Meta<typeof RdsAccordion> = {
  title: 'Elements/Accordion',
  component: RdsAccordion,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: [
        'disableGutters', 'expanded', 'TransitionComponent', 'TransitionProps', 'slots', 'slotProps',
        'component', 'children', 'classes', 'onChange', 'sx', 'expandIcon', 'startIcon',
        'icon', 'accordionStyle',
      ],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    title: {
      control: 'text',
      description: 'The title displayed in the accordion header',
    },
    defaultExpanded: {
      control: 'boolean',
      description: 'Whether the accordion is expanded by default',
    },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
      description: 'Accordion size',
    },
    variant: {
      control: { type: 'select' },
      options: ['outlined', 'underline', 'plain'],
      description: 'outlined: full border, underline: bottom border only, plain: no borders',
    },
    selected: {
      control: 'boolean',
      description: 'Highlights the accordion as selected. Hover styling comes from CSS `:hover`.',
    },
    showLeftIcon: {
      control: 'boolean',
      description: 'Show or hide the leading icon.',
    },
    changeLeftIcon: {
      control: 'select',
      options: ['Default', 'Add', 'ExpandMore', 'ArrowDropDown', 'None'],
      mapping: {
        Default: undefined,
        Add: <AddIcon />,
        ExpandMore: <ExpandMoreIcon />,
        ArrowDropDown: <ArrowDropDownIcon />,
        None: null,
      },
      description: 'Choose the leading icon. `Default` uses the default add icon.',
    },
    children: {
      control: false,
      description: 'The content to display inside the accordion',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const content = (
  <RdsTypography color="text.secondary">
    Replace with your content component
  </RdsTypography>
);

const ControlledAccordion = ({ defaultExpanded = false, ...args }: RdsAccordionProps) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  useEffect(() => setExpanded(defaultExpanded), [defaultExpanded]);
  return (
    <RdsAccordion {...args} expanded={expanded} onChange={(_, isExpanded) => setExpanded(isExpanded)} />
  );
};

const baseArgs = {
  size: 'medium',
  variant: 'outlined',
  selected: false,
  defaultExpanded: false,
  showLeftIcon: true,
  children: content,
} satisfies Partial<RdsAccordionProps>;

export const Default: Story = {
  args: { ...baseArgs, title: 'Accordion Title', variant: 'underline' },
  render: (args) => (
    <>
      <ControlledAccordion {...args} />
      <ControlledAccordion {...args} />
      <ControlledAccordion {...args} />
    </>
  ),
};

export const CustomIcon: Story = {
  args: { ...baseArgs, title: 'Custom Icon Accordion', variant: 'underline', changeLeftIcon: 'ArrowDropDown' },
  render: (args) => <ControlledAccordion {...args} />,
};

export const Disabled: Story = {
  args: { ...baseArgs, title: 'Disabled Accordion', disabled: true },
  render: (args) => <ControlledAccordion {...args} />,
};

export const Expanded: Story = {
  args: { ...baseArgs, title: 'Expanded Accordion', defaultExpanded: true },
  render: (args) => <ControlledAccordion {...args} />,
};

const longAccordionContent = (
  <>
    <RdsTypography variant="body1" component="p" gutterBottom>
      This accordion demonstrates longer body content so you can see how the panel expands and wraps
      multiple lines of text in a real layout, not just a single short placeholder string.
    </RdsTypography>
    <RdsTypography variant="body2" color="text.secondary" component="p" gutterBottom>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et
      dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip
      ex ea commodo consequat.
    </RdsTypography>
    <RdsTypography variant="body2" color="text.secondary" component="p">
      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.
      Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est
      laborum.
    </RdsTypography>
  </>
);

export const LongContent: Story = {
  args: {
    ...baseArgs,
    title: 'Accordion with Long Content',
    defaultExpanded: true,
    children: longAccordionContent,
  },
  render: (args) => <ControlledAccordion {...args} />,
};
