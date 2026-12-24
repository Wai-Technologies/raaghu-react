import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Download from '@mui/icons-material/Download';
import RdsBox from '../rds-box/rds-box';
import RdsTypography from '../rds-typography/rds-typography';
import RdsLink, { type RdsLinkProps } from './rds-link';

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--rds-spacing-lg)', alignItems: 'center' };

const iconArgType = {
  control: 'select' as const,
  options: ['none', 'arrowBack', 'download'],
  mapping: { none: undefined, arrowBack: <ArrowBack />, download: <Download /> },
};

const linkRow = (args: object, links: RdsLinkProps[]) => (
  <RdsBox sx={row}>
    {links.map((link) => <RdsLink {...args} {...link} key={link.href} />)}
  </RdsBox>
);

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
    startIcon: iconArgType,
    endIcon: iconArgType,
    external: { control: 'boolean' },
    externalLabel: { control: 'text' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof RdsLink>;

export const Default: Story = {
  args: { href: '#link', children: 'View details' },
};

export const Underline: Story = {
  parameters: { controls: { exclude: ['underline'] } },
  render: (args) => linkRow(args, [
    { href: '#always', children: 'Always' },
    { href: '#hover', underline: 'hover', children: 'On hover' },
    { href: '#none', underline: 'none', children: 'None' },
  ]),
};

export const Colors: Story = {
  parameters: { controls: { exclude: ['color'] } },
  render: (args) => linkRow(
    args,
    (['primary', 'secondary', 'error', 'info', 'success', 'warning', 'inherit'] as const)
      .map(color => ({ href: `#${color}`, color, children: color })),
  ),
};

export const Sizes: Story = {
  parameters: { controls: { exclude: ['size'] } },
  render: (args) => linkRow(args, [
    { href: '#small', size: 'small', children: 'Small' },
    { href: '#medium', size: 'medium', children: 'Medium' },
    { href: '#large', size: 'large', children: 'Large' },
  ]),
};

export const WithIcons: Story = {
  render: (args) => linkRow(args, [
    { href: '#back', startIcon: args.startIcon ?? <ArrowBack />, children: 'Back to list' },
    { href: '#report', endIcon: args.endIcon ?? <Download />, children: 'Download report' },
  ]),
};

export const External: Story = {
  args: { href: 'https://mui.com/material-ui/react-link/', external: true, children: 'MUI Link docs' },
};

export const Disabled: Story = {
  args: { href: '#disabled', disabled: true, children: 'Unavailable' },
};

export const InText: Story = {
  render: (args) => (
    <RdsTypography sx={{ maxWidth: '24rem' }}>
      A link inherits the size of the text around it, so it sits naturally in a sentence. Read the{' '}
      <RdsLink {...(args as object)} href="#guide">getting started guide, which wraps across lines when it is long</RdsLink>{' '}
      before you continue.
    </RdsTypography>
  ),
};

const DemoRouterLink = ({ to, children, ...props }: ComponentProps<'a'> & { to: string }) => (
  <a {...props} href={`#${to}`}>{children}</a>
);

export const RouterLink: Story = {
  render: (args) => <RdsLink {...(args as object)} component={DemoRouterLink} to="/users">Users</RdsLink>,
};
