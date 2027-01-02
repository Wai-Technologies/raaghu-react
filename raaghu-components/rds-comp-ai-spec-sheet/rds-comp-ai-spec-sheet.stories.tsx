import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiSpecSheet, { type RdsAiSpecRow, type RdsCompAiSpecSheetProps } from './rds-comp-ai-spec-sheet';

const ROWS: RdsAiSpecRow[] = [
  { label: 'Model', value: 'Trail 500' },
  { label: 'Motor', value: '250 W mid-drive' },
  { label: 'Battery', value: '625 Wh' },
  { label: 'Range', value: 'Up to 120 km' },
  { label: 'Weight', value: '23.4 kg' },
  { label: 'Frame sizes', value: 'S, M, L, XL' },
];

const LABELS = { loading: 'Loading details' };

const meta: Meta<typeof RdsCompAiSpecSheet> = {
  title: 'Components/AI Assistant/Spec Sheet',
  component: RdsCompAiSpecSheet,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    title: 'Trail 500 e-bike',
    rows: ROWS,
    loading: false,
    skeletonCount: 4,
    labels: LABELS,
  },
  argTypes: {
    title: { control: 'text', description: 'Name of the item; also names the list for screen readers.' },
    subtitle: { control: 'text', description: 'Optional line under the title.' },
    rows: { control: 'object', description: 'Rows: `label`, `value`, optional `emphasis` (true makes the value stand out) and `id`.' },
    loading: { control: 'boolean', description: 'Shows placeholder rows: several when there are no rows yet, one after the rows while more arrive.', table: { defaultValue: { summary: 'false' } } },
    skeletonCount: { control: { type: 'number', min: 1, max: 10 }, description: 'Number of placeholder rows while loading with no rows.', table: { defaultValue: { summary: '4' } } },
    labels: { control: 'object', description: 'Replaces the built-in text, for translation.' },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiSpecSheet>;

export const Default: Story = {};

export const WithSubtitle: Story = {
  args: { subtitle: 'Electric mountain bike, 2027 model' },
};

export const EmphasisedValues: Story = {
  args: {
    subtitle: 'Electric mountain bike, 2027 model',
    rows: [
      { label: 'Price', value: '€3,499', emphasis: true },
      { label: 'Availability', value: 'In stock', emphasis: true },
      ...ROWS.slice(1),
    ],
  },
};

export const LongValues: Story = {
  args: {
    rows: [
      { label: 'Model', value: 'Trail 500' },
      {
        label: 'Included accessories',
        value: 'Front and rear lights, kickstand, mudguards, rear rack for up to 25 kg, bell, charger with a two-metre cable and a quick-start guide in six languages',
      },
      { label: 'Warranty', value: 'Five years on the frame, two years on the motor and battery, and one year on all other parts' },
      { label: 'Serial number', value: 'TRL500-2027-EU-0004815162342-XLBLK' },
    ],
  },
};

export const Loading: Story = {
  args: { rows: [], loading: true },
};

const ArrivingSheet = (args: RdsCompAiSpecSheetProps) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (count >= ROWS.length) return undefined;
    const timer = window.setTimeout(() => setCount((value) => value + 1), 800);
    return () => window.clearTimeout(timer);
  }, [count]);
  return <RdsCompAiSpecSheet {...args} rows={ROWS.slice(0, count)} loading={count < ROWS.length} />;
};

export const RowsArriving: Story = {
  render: (args) => <ArrivingSheet {...args} />,
};
