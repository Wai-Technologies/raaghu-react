import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import RdsTimeline, { type RdsTimelineItem, type RdsTimelineProps } from './rds-timeline';
import Fastfood from '@mui/icons-material/Fastfood';
import LaptopMac from '@mui/icons-material/LaptopMac';
import Hotel from '@mui/icons-material/Hotel';

type TimelineStoryArgs = RdsTimelineProps & {
  color?: RdsTimelineItem['color'];
  variant?: RdsTimelineItem['variant'];
};

const meta: Meta<TimelineStoryArgs> = {
  title: 'Elements/Timeline',
  component: RdsTimeline,
  parameters: {
    status: { type: 'stable' },
    layout: 'centered',
    controls: {
      exclude: ['ref', 'component', 'children'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    position: {
      control: { type: 'select' },
      options: ['left', 'right', 'alternate', 'alternate-reverse'],
    },
    showTime: {
      control: 'boolean',
      description: "Shows each item's deprecated `time` as opposite content when `opposite` is not set.",
    },
    items: {
      control: 'object',
      description: 'Timeline entries: `id`, `title`, `description`, `opposite`, `color` and `variant`. The story adds the icons.',
    },
    color: {
      control: { type: 'select' },
      options: ['primary', 'secondary', 'error', 'warning', 'info', 'success', 'grey'],
      description: 'Story control: sets the dot `color` of every item.',
    },
    variant: {
      control: { type: 'select' },
      options: ['filled', 'outlined'],
      description: 'Story control: sets the dot `variant` of every item.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const timelineItems: RdsTimelineItem[] = [
  {
    id: 1,
    title: 'Eat',
    description: 'Because you need strength',
    time: '09:00',
  },
  {
    id: 2,
    title: 'Code',
    description: "Because it's fun",
    time: '10:30',
  },
  {
    id: 3,
    title: 'Sleep',
    description: 'Because you need rest',
    time: '22:00',
  },
];

const storyIcons = [<Fastfood key="eat" />, <LaptopMac key="code" />, <Hotel key="sleep" />];

const renderTimeline =
  (iconIndexes: number[]) =>
  ({ items = [], color, variant, ...args }: TimelineStoryArgs) => (
    <RdsTimeline
      {...args}
      items={items.map((item, index) => ({
        ...item,
        ...(color ? { color } : {}),
        ...(variant ? { variant } : {}),
        ...(iconIndexes.includes(index) ? { icon: storyIcons[index % storyIcons.length] } : {}),
      }))}
    />
  );

const allIcons = [0, 1, 2];

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const items = canvas.getAllByRole('listitem');
    expect(items.length).toBeGreaterThan(0);
  },
  args: {
    position: 'right',
    showTime: false,
    items: timelineItems,
  },
  render: renderTimeline([1]),
};

export const WithIcons: Story = {
  args: {
    position: 'right',
    showTime: false,
    items: timelineItems,
  },
  render: renderTimeline(allIcons),
};

export const Alternate: Story = {
  args: {
    position: 'alternate',
    showTime: false,
    items: timelineItems,
  },
  render: renderTimeline(allIcons),
};

export const Right: Story = {
  args: {
    position: 'right',
    showTime: false,
    items: timelineItems,
  },
  render: renderTimeline(allIcons),
};

export const WithTime: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('09:00')).toBeInTheDocument();
  },
  args: {
    position: 'right',
    showTime: true,
    items: timelineItems,
  },
  render: renderTimeline(allIcons),
};
