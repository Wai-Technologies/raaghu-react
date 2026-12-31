import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiNumberTicker, { type RdsCompAiNumberTickerProps } from './rds-comp-ai-number-ticker';

const LiveTicker = ({ value, ...args }: RdsCompAiNumberTickerProps) => {
  const [current, setCurrent] = useState(value);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrent((previous) => Math.max(0, previous + Math.round((Math.random() - 0.4) * 250)));
    }, 1500);
    return () => window.clearInterval(timer);
  }, []);
  return <RdsCompAiNumberTicker {...args} value={current} />;
};

const meta: Meta<typeof RdsCompAiNumberTicker> = {
  title: 'Components/AI Assistant/Number Ticker',
  component: RdsCompAiNumberTicker,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { value: 12480, label: 'Tokens used', size: 'medium', animation: true },
  argTypes: {
    value: { control: 'number', description: 'Number to show. Digits roll to the new value when it changes.' },
    label: { control: 'text', description: 'Text shown above the number.' },
    locale: { control: 'text', description: 'Language used to format the number, for example `en-IN` or `de-DE`. Defaults to the browser language.' },
    decimals: { control: 'number', description: 'Number of decimal places.' },
    prefix: { control: 'text', description: 'Text added before the number.' },
    suffix: { control: 'text', description: 'Text added after the number.' },
    formatOptions: { control: 'object', description: 'Extra `Intl.NumberFormat` options, for example `{ style: "currency", currency: "USD" }`.' },
    size: { control: 'select', options: ['small', 'medium', 'large'], description: 'Text size of the number.' },
    animation: { control: 'boolean', description: 'Rolls the digits. Turn off to change the number without motion; it is also off when the system asks for reduced motion.' },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiNumberTicker>;

export const Default: Story = {};

export const LiveUpdates: Story = {
  args: { label: 'Active users', value: 1840 },
  render: (args) => <LiveTicker key={args.value} {...args} />,
};

export const Currency: Story = {
  args: { label: 'Monthly cost', value: 1249.5, formatOptions: { style: 'currency', currency: 'USD' } },
};

export const Percent: Story = {
  args: { label: 'Accuracy', value: 94.6, decimals: 1, suffix: '%' },
};

export const NegativeNumber: Story = {
  args: { label: 'Change since last week', value: -1250, size: 'small' },
};

export const ReducedMotion: Story = {
  args: { label: 'Active users', value: 1840, animation: false },
  render: (args) => <LiveTicker key={args.value} {...args} />,
};
