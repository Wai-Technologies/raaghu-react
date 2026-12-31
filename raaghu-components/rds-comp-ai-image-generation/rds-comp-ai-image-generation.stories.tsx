import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import type { RdsAiToolStatus } from '../ai-shared/types';
import RdsCompAiImageGeneration, { type RdsCompAiImageGenerationProps } from './rds-comp-ai-image-generation';

const PROMPT = 'Two colleagues reviewing a report together in a bright modern office';

const meta: Meta<typeof RdsCompAiImageGeneration> = {
  title: 'Components/AI Assistant/Image Generation',
  component: RdsCompAiImageGeneration,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    status: 'complete',
    src: '/assets/ThreadHero.png',
    alt: 'Two colleagues smiling while reading a printed report at a desk',
    prompt: PROMPT,
    aspectRatio: '16 / 9',
  },
  argTypes: {
    status: {
      control: 'select',
      options: ['running', 'complete', 'error'],
      description: '`running` shows the animated placeholder, `complete` the image and `error` the error state.',
      table: { defaultValue: { summary: 'running' } },
    },
    src: { control: 'text', description: 'Address of the finished image, passed in by the app.' },
    alt: { control: 'text', description: 'Alternative text for the finished image. Falls back to `prompt`.' },
    prompt: { control: 'text', description: 'Prompt used to create the image, shown under it.' },
    aspectRatio: {
      control: 'select',
      options: ['1 / 1', '4 / 3', '16 / 9', '3 / 4', '9 / 16'],
      description: 'Shape of the image area. The placeholder and the image use the same space.',
      table: { defaultValue: { summary: '1 / 1' } },
    },
    errorText: {
      control: 'text',
      description: 'Message shown in the error state. Falls back to `labels.error`.',
    },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    onRegenerate: { table: { disable: true } },
    onRetry: { table: { disable: true } },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiImageGeneration>;

const Regenerating = (args: RdsCompAiImageGenerationProps) => {
  const [status, setStatus] = useState<RdsAiToolStatus>('complete');

  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setTimeout(() => setStatus('complete'), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  return <RdsCompAiImageGeneration {...args} status={status} onRegenerate={() => setStatus('running')} />;
};

export const Default: Story = {};

export const Generating: Story = {
  args: { status: 'running', src: undefined },
};

export const Finished: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('img')).toHaveAccessibleName(/Two colleagues/);
    await expect(canvas.getByRole('status')).toHaveTextContent('Image ready');
  },
};

export const MissingImage: Story = {
  args: { src: '/assets/missing-image.png' },
};

export const Failed: Story = {
  args: { status: 'error', src: undefined, onRetry: fn() },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Try again' })).toBeVisible();
  },
};

export const WithRegenerate: Story = {
  render: (args) => <Regenerating {...args} />,
};

export const DifferentAspectRatios: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--rds-spacing-md)', alignItems: 'flex-start' }}>
      {['1 / 1', '4 / 3', '3 / 4'].map((ratio) => (
        <div key={ratio} style={{ width: 'min(100%, 14rem)' }}>
          <RdsCompAiImageGeneration {...args} aspectRatio={ratio} prompt={`Aspect ratio ${ratio}`} />
        </div>
      ))}
      <div style={{ width: 'min(100%, 14rem)' }}>
        <RdsCompAiImageGeneration {...args} status="running" aspectRatio="16 / 9" prompt="Aspect ratio 16 / 9, generating" />
      </div>
    </div>
  ),
};
