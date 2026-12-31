import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiContextBreakdown, {
  type RdsCompAiContextBreakdownSegment,
  type RdsCompAiContextBreakdownSegmentColor,
} from './rds-comp-ai-context-breakdown';

const MODEL_LIMIT = 128_000;

const defaultSegments: RdsCompAiContextBreakdownSegment[] = [
  { label: 'System prompt', tokens: 810, color: 'neutral' },
  { label: 'Tools', tokens: 1_890, color: 'neutral-muted' },
  { label: 'Attached files', tokens: 17_325, color: 'primary-muted' },
  { label: 'Conversation', tokens: 30_780, color: 'primary' },
];

const nearLimitSegments: RdsCompAiContextBreakdownSegment[] = [
  { label: 'System prompt', tokens: 1_800, color: 'neutral' },
  { label: 'Tools', tokens: 4_200, color: 'neutral-muted' },
  { label: 'Attached files', tokens: 38_500, color: 'primary-muted' },
  { label: 'Conversation', tokens: 68_400, color: 'primary' },
];

const canvasSx = {
  maxWidth: 'var(--rds-breakpoint-576)',
  width: '100%',
  minWidth: 0,
};

const narrowSx = {
  width: 'var(--rds-breakpoint-mobile-sm)',
  maxWidth: '100%',
  minWidth: 0,
};

const segmentColorOptions: RdsCompAiContextBreakdownSegmentColor[] = [
  'neutral',
  'neutral-muted',
  'primary-muted',
  'primary',
  'secondary',
  'tertiary',
  'info',
];

const meta: Meta<typeof RdsCompAiContextBreakdown> = {
  title: 'Components/AI Assistant/Context breakdown',
  component: RdsCompAiContextBreakdown,
  parameters: {
    layout: 'padded',
    status: { type: 'beta' },
    controls: {
      include: ['limit', 'warningThreshold', 'segments', 'labels'],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    limit: {
      control: { type: 'number', min: 1_000, step: 1_000 },
      description: 'Model context window size in tokens.',
    },
    warningThreshold: {
      control: { type: 'number', min: 0, max: 1, step: 0.05 },
      description: 'Fraction of the limit at which warning styling applies.',
      table: { defaultValue: { summary: '0.85' } },
    },
    segments: {
      control: 'object',
      description: `Ordered segments (label, tokens, optional color: ${segmentColorOptions.join(', ')}).`,
    },
    labels: {
      control: 'object',
      description: 'Header title and headroom row label.',
    },
    ref: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
  },
  args: {
    limit: MODEL_LIMIT,
    warningThreshold: 0.85,
    segments: defaultSegments,
  },
  render: (args) => (
    <RdsBox sx={canvasSx}>
      <RdsCompAiContextBreakdown {...args} />
    </RdsBox>
  ),
};

export default meta;
type Story = StoryObj<typeof RdsCompAiContextBreakdown>;

const expectLegendRows = async (
  canvasElement: HTMLElement,
  labels: string[],
) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('group')).toBeInTheDocument();
  for (const label of labels) {
    await expect(canvas.getByText(label)).toBeInTheDocument();
  }
  await expect(canvas.getByText('Headroom')).toBeInTheDocument();
};

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expectLegendRows(canvasElement, [
      'System prompt',
      'Tools',
      'Attached files',
      'Conversation',
    ]);
    await expect(
      canvasElement.querySelector('.rds-comp-ai-context-breakdown--near-limit'),
    ).toBeFalsy();
    await expect(
      canvasElement.querySelector('.rds-comp-ai-context-breakdown--over-limit'),
    ).toBeFalsy();
  },
};

export const NearTheLimit: Story = {
  name: 'Near the limit',
  args: {
    segments: nearLimitSegments,
    limit: MODEL_LIMIT,
    warningThreshold: 0.85,
  },
  play: async ({ canvasElement }) => {
    await expectLegendRows(canvasElement, ['System prompt', 'Tools', 'Attached files', 'Conversation']);
    await expect(
      canvasElement.querySelector('.rds-comp-ai-context-breakdown--near-limit'),
    ).toBeTruthy();
  },
};

export const OverTheLimit: Story = {
  name: 'Over the limit',
  args: {
    segments: [
      { label: 'System prompt', tokens: 6_000, color: 'neutral' },
      { label: 'Tools', tokens: 20_000, color: 'neutral-muted' },
      { label: 'Attached files', tokens: 30_000, color: 'primary-muted' },
      { label: 'Conversation', tokens: 85_000, color: 'primary' },
    ],
    limit: MODEL_LIMIT,
  },
  play: async ({ canvasElement }) => {
    await expectLegendRows(canvasElement, ['System prompt', 'Tools', 'Attached files', 'Conversation']);
    await expect(
      canvasElement.querySelector('.rds-comp-ai-context-breakdown--over-limit'),
    ).toBeTruthy();
  },
};

export const OnePart: Story = {
  name: 'One part',
  args: {
    segments: [{ label: 'Conversation', tokens: 24_000, color: 'primary' }],
    limit: MODEL_LIMIT,
  },
  play: async ({ canvasElement }) => {
    await expectLegendRows(canvasElement, ['Conversation']);
  },
};

export const ManyParts: Story = {
  name: 'Many parts',
  args: {
    segments: [
      { label: 'System prompt', tokens: 1_200, color: 'neutral' },
      { label: 'Tools', tokens: 2_800, color: 'neutral-muted' },
      { label: 'Attached files', tokens: 5_500, color: 'primary-muted' },
      { label: 'Retrieved docs', tokens: 14_000, color: 'info' },
      { label: 'Conversation', tokens: 38_000, color: 'primary' },
    ],
    limit: MODEL_LIMIT,
  },
  play: async ({ canvasElement }) => {
    await expectLegendRows(canvasElement, [
      'System prompt',
      'Tools',
      'Attached files',
      'Retrieved docs',
      'Conversation',
    ]);
  },
};

export const SmallScreen: Story = {
  name: 'Small screen',
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
  decorators: [
    (Story) => (
      <RdsBox sx={narrowSx}>
        <Story />
      </RdsBox>
    ),
  ],
  args: {
    segments: defaultSegments,
    limit: MODEL_LIMIT,
  },
  play: async ({ canvasElement }) => {
    await expectLegendRows(canvasElement, ['System prompt', 'Tools', 'Attached files', 'Conversation']);
  },
};