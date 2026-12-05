import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import AttachMoney from '@mui/icons-material/AttachMoney';
import People from '@mui/icons-material/People';
import ShoppingCart from '@mui/icons-material/ShoppingCart';
import Visibility from '@mui/icons-material/Visibility';
import RdsCompStatCard from './rds-comp-stat-card';

const meta = {
  title: 'Components/Stat Card',
  component: RdsCompStatCard,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    label: {
      control: 'text',
      description: 'Text displayed above the main number',
    },
    value: {
      control: 'text',
      description: 'Main statistic value, already formatted by the app',
    },
    trend: {
      control: 'select',
      options: [undefined, 'up', 'down', 'neutral'],
      description: 'Trend direction; controls arrow and colour',
    },
    trendValue: {
      control: 'text',
      description: 'Percentage or value next to the trend arrow',
    },
    caption: {
      control: 'text',
      description: 'Supporting text after the trend',
    },
    icon: {
      control: false,
      description: 'Optional icon at the top right',
    },
    loading: {
      control: 'boolean',
      description: 'Shows skeleton placeholders when true',
    },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      description: 'Font size of the value',
    },
    className: {
      control: 'text',
      description: 'Extra class name applied to the root',
    },
    sx: {
      control: 'object',
      description: 'MUI system styles applied to the root',
    },
    ref: {
      control: false,
      description: 'Ref forwarded to the root card element',
    },
  },
} satisfies Meta<typeof RdsCompStatCard>;

export default meta;
type Story = StoryObj<typeof RdsCompStatCard>;

export const Default: Story = {
  args: {
    label: 'Total revenue',
    value: '$48,250',
    trend: 'up',
    trendValue: '12.5%',
    caption: 'vs last month',
    size: 'medium',
  },
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('.rds-comp-stat-card');
    expect(el).toBeTruthy();
  },
};
Default.parameters = {
  controls: { include: ['label', 'value', 'trend', 'trendValue', 'caption', 'loading', 'size', 'className', 'sx', 'ref'] },
};

export const TrendUp: Story = {
  args: {
    label: 'Total revenue',
    value: '$48,250',
    trend: 'up',
    trendValue: '12.5%',
    caption: 'vs last month',
  },
};
TrendUp.parameters = { controls: { include: ['label', 'value', 'trend', 'trendValue', 'caption', 'size'] } };

export const TrendDown: Story = {
  args: {
    label: 'Bounce rate',
    value: '3.2%',
    trend: 'down',
    trendValue: '0.8%',
    caption: 'vs last week',
  },
};
TrendDown.parameters = { controls: { include: ['label', 'value', 'trend', 'trendValue', 'caption', 'size'] } };

export const Neutral: Story = {
  args: {
    label: 'Active sessions',
    value: '1,284',
    trend: 'neutral',
    trendValue: '0%',
    caption: 'vs yesterday',
  },
};
Neutral.parameters = { controls: { include: ['label', 'value', 'trend', 'trendValue', 'caption', 'size'] } };

export const WithIcon: Story = {
  args: {
    label: 'Total revenue',
    value: '$48,250',
    trend: 'up',
    trendValue: '12.5%',
    caption: 'vs last month',
    icon: <AttachMoney />,
  },
};
WithIcon.parameters = { controls: { include: ['label', 'value', 'trend', 'trendValue', 'caption', 'icon', 'size'] } };

export const Loading: Story = {
  args: {
    label: 'Total revenue',
    value: '$48,250',
    trend: 'up',
    trendValue: '12.5%',
    caption: 'vs last month',
    loading: true,
    icon: <AttachMoney />,
  },
};
Loading.parameters = { controls: { include: ['loading', 'label', 'value', 'icon', 'size'] } };

export const Small: Story = {
  args: {
    label: 'Total revenue',
    value: '$48,250',
    trend: 'up',
    trendValue: '12.5%',
    caption: 'vs last month',
    size: 'small',
  },
};
Small.parameters = { controls: { include: ['size', 'label', 'value', 'trend', 'trendValue', 'caption'] } };

export const Medium: Story = {
  args: {
    label: 'Total revenue',
    value: '$48,250',
    trend: 'up',
    trendValue: '12.5%',
    caption: 'vs last month',
    size: 'medium',
  },
};
Medium.parameters = { controls: { include: ['size', 'label', 'value', 'trend', 'trendValue', 'caption'] } };

export const Large: Story = {
  args: {
    label: 'Total revenue',
    value: '$48,250',
    trend: 'up',
    trendValue: '12.5%',
    caption: 'vs last month',
    size: 'large',
  },
};
Large.parameters = { controls: { include: ['size', 'label', 'value', 'trend', 'trendValue', 'caption'] } };

export const DashboardGrid: Story = {
  render: () => (
    <div
      className="rds-comp-stat-card-story-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, var(--rds-breakpoint-280)), 1fr))',
        gap: 'var(--rds-spacing-md)',
        width: '100%',
      }}
    >
      <RdsCompStatCard
        label="Total revenue"
        value="$48,250"
        trend="up"
        trendValue="12.5%"
        caption="vs last month"
        icon={<AttachMoney />}
      />
      <RdsCompStatCard
        label="New customers"
        value="1,240"
        trend="up"
        trendValue="8.1%"
        caption="vs last month"
        icon={<People />}
      />
      <RdsCompStatCard
        label="Orders"
        value="856"
        trend="down"
        trendValue="3%"
        caption="vs last week"
        icon={<ShoppingCart />}
      />
      <RdsCompStatCard
        label="Page views"
        value="92.4k"
        trend="neutral"
        trendValue="0%"
        caption="vs yesterday"
        icon={<Visibility />}
      />
    </div>
  ),
};
DashboardGrid.parameters = { controls: { include: [] } };
