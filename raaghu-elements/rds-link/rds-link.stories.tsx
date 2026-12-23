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
type LinkArgs = ComponentProps<typeof RdsLink>;
type WithIconsArgs = Omit<LinkArgs, 'startIcon' | 'endIcon'> & {
  startIcon?: boolean;
  endIcon?: boolean;
};

const linkControls = ['size', 'color', 'underline', 'disabled', 'external'] as const;

const controlProps = (args: object) => {
  const { color, underline, size, disabled, external } = args as LinkArgs;
  return { color, underline, size, disabled, external };
};

const controlsWithout = (...hidden: Array<(typeof linkControls)[number]>) => ({
  controls: { include: linkControls.filter(name => !hidden.includes(name)) },
});

export const Default: Story = {
  args: { href: '#link', children: 'View details' },
  parameters: { controls: { exclude: ['startIcon', 'endIcon', 'externalLabel'] } },
};

export const Underline: Story = {
  render: (args) => (
    <RdsBox sx={row}>
      <RdsLink href="#always" {...controlProps(args)} underline="always">Always</RdsLink>
      <RdsLink href="#hover" {...controlProps(args)} underline="hover">On hover</RdsLink>
      <RdsLink href="#none" {...controlProps(args)} underline="none">None</RdsLink>
    </RdsBox>
  ),
  parameters: controlsWithout('underline'),
};

export const Colors: Story = {
  render: (args) => (
    <RdsBox sx={row}>
      {(['primary', 'secondary', 'error', 'info', 'success', 'warning', 'inherit'] as const).map(color => (
        <RdsLink key={color} href={`#${color}`} {...controlProps(args)} color={color}>{color}</RdsLink>
      ))}
    </RdsBox>
  ),
  parameters: controlsWithout('color'),
};

export const Sizes: Story = {
  render: (args) => (
    <RdsBox sx={row}>
      <RdsLink href="#small" {...controlProps(args)} size="small">Small</RdsLink>
      <RdsLink href="#medium" {...controlProps(args)} size="medium">Medium</RdsLink>
      <RdsLink href="#large" {...controlProps(args)} size="large">Large</RdsLink>
    </RdsBox>
  ),
  parameters: controlsWithout('size'),
};

export const WithIcons: StoryObj<WithIconsArgs> = {
  args: {
    startIcon: true,
    endIcon: true,
  },
  argTypes: {
    startIcon: { control: 'boolean' },
    endIcon: { control: 'boolean' },
  },
  render: (args) => (
    <RdsBox sx={row}>
      <RdsLink
        href="#back"
        {...controlProps(args)}
        startIcon={args.external !== false && args.startIcon ? <ArrowBack /> : undefined}
        endIcon={null}
      >
        Back to list
      </RdsLink>
      <RdsLink
        href="#report"
        {...controlProps(args)}
        endIcon={args.external !== false && args.endIcon ? <Download /> : null}
      >
        Download report
      </RdsLink>
    </RdsBox>
  ),
  parameters: { controls: { include: [...linkControls, 'startIcon', 'endIcon'] } },
};

export const External: Story = {
  args: { href: 'https://mui.com/material-ui/react-link/', external: true, children: 'MUI Link docs' },
  render: (args) => (
    <RdsLink href={args.href} {...controlProps(args)}>
      {args.children}
    </RdsLink>
  ),
  parameters: { controls: { include: [...linkControls] } },
};

export const Disabled: Story = {
  args: { href: '#disabled', disabled: true, children: 'Unavailable' },
  render: (args) => (
    <RdsLink href={args.href} {...controlProps(args)} disabled={args.disabled ?? true}>
      {args.children}
    </RdsLink>
  ),
  parameters: { controls: { include: [...linkControls] } },
};

export const InText: Story = {
  render: (args) => (
    <RdsTypography sx={{ maxWidth: '24rem' }}>
      A link inherits the size of the text around it, so it sits naturally in a sentence. Read the{' '}
      <RdsLink href="#guide" {...controlProps(args)}>getting started guide, which wraps across lines when it is long</RdsLink>{' '}
      before you continue.
    </RdsTypography>
  ),
  parameters: { controls: { include: [...linkControls] } },
};

const DemoRouterLink = ({ to, children, ...props }: ComponentProps<'a'> & { to: string }) => (
  <a {...props} href={`#${to}`}>{children}</a>
);

export const RouterLink: Story = {
  render: (args) => <RdsLink component={DemoRouterLink} to="/users" {...controlProps(args)}>Users</RdsLink>,
  parameters: { controls: { include: [...linkControls] } },
};
