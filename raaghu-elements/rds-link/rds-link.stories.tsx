import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Download from '@mui/icons-material/Download';
import RdsBox from '../rds-box/rds-box';
import RdsTypography from '../rds-typography/rds-typography';
import RdsLink from './rds-link';

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--rds-spacing-lg)', alignItems: 'center' };

const meta: Meta<typeof RdsLink> = {
  title: 'Elements/Link',
  component: RdsLink,
  parameters: {
    status: { type: 'stable' },
    layout: 'centered',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'error', 'info', 'success', 'warning', 'inherit'],
    },
    underline: { control: 'select', options: ['always', 'hover', 'none'] },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    external: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof RdsLink>;

export const Default: Story = {
  args: { href: '#link', children: 'View details' },
};

export const Underline: Story = {
  render: () => (
    <RdsBox sx={row}>
      <RdsLink href="#always">Always</RdsLink>
      <RdsLink href="#hover" underline="hover">On hover</RdsLink>
      <RdsLink href="#none" underline="none">None</RdsLink>
    </RdsBox>
  ),
};

export const Colors: Story = {
  render: () => (
    <RdsBox sx={row}>
      {(['primary', 'secondary', 'error', 'info', 'success', 'warning', 'inherit'] as const).map(color => (
        <RdsLink key={color} href={`#${color}`} color={color}>{color}</RdsLink>
      ))}
    </RdsBox>
  ),
};

export const Sizes: Story = {
  render: () => (
    <RdsBox sx={row}>
      <RdsLink href="#small" size="small">Small</RdsLink>
      <RdsLink href="#medium" size="medium">Medium</RdsLink>
      <RdsLink href="#large" size="large">Large</RdsLink>
    </RdsBox>
  ),
};

export const WithIcons: Story = {
  render: () => (
    <RdsBox sx={row}>
      <RdsLink href="#back" startIcon={<ArrowBack />}>Back to list</RdsLink>
      <RdsLink href="#report" endIcon={<Download />}>Download report</RdsLink>
    </RdsBox>
  ),
};

export const External: Story = {
  args: { href: 'https://mui.com/material-ui/react-link/', external: true, children: 'MUI Link docs' },
};

export const Disabled: Story = {
  args: { href: '#disabled', disabled: true, children: 'Unavailable' },
};

export const InText: Story = {
  render: () => (
    <RdsTypography sx={{ maxWidth: '24rem' }}>
      A link inherits the size of the text around it, so it sits naturally in a sentence. Read the{' '}
      <RdsLink href="#guide">getting started guide, which wraps across lines when it is long</RdsLink>{' '}
      before you continue.
    </RdsTypography>
  ),
};

const DemoRouterLink = ({ to, children, ...props }: ComponentProps<'a'> & { to: string }) => (
  <a {...props} href={`#${to}`}>{children}</a>
);

export const RouterLink: Story = {
  render: () => <RdsLink component={DemoRouterLink} to="/users">Users</RdsLink>,
};
