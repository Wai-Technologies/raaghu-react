import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import RdsCompAiStreamingText, { type RdsCompAiStreamingTextProps } from './rds-comp-ai-streaming-text';

const ANSWER =
  'Here is what changed in the latest release: the composer now restores drafts per thread, tool calls show their progress and long answers keep your scroll position.';

const WITH_CODE =
  'Wrap the app once in `RaaghuThemeProvider`, then import `@waiin/raaghu-react/styles.css` so the `--rds-*` tokens are available.';

const LONG = Array.from({ length: 6 }, () => ANSWER).join('\n\n');

const Streamed = (args: RdsCompAiStreamingTextProps) => {
  const words = args.children.split(/(?<=\s)/);
  const [count, setCount] = useState(0);
  const done = count >= words.length;
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setCount((value) => value + 1), 120);
    return () => clearTimeout(timer);
  }, [count, done]);
  return (
    <RdsCompAiStreamingText {...args} streaming={!done}>
      {words.slice(0, count).join('')}
    </RdsCompAiStreamingText>
  );
};

const meta: Meta<typeof RdsCompAiStreamingText> = {
  title: 'Components/AI Assistant/Streaming Text',
  component: RdsCompAiStreamingText,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof RdsCompAiStreamingText>;

export const Default: Story = {
  args: { children: ANSWER },
  render: (args) => <Streamed {...args} />,
};

export const Completed: Story = {
  args: { children: ANSWER },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('composer')).toBeVisible();
  },
};

export const WithInlineCode: Story = {
  args: { children: WITH_CODE },
  render: (args) => <Streamed {...args} />,
};

export const LongText: Story = {
  args: { children: LONG },
  render: (args) => <Streamed {...args} />,
};

export const ReducedMotion: Story = {
  args: { children: ANSWER },
  render: (args) => <Streamed {...args} />,
  parameters: {
    docs: {
      description: {
        story: 'Turn on "reduce motion" in your system settings: words appear without the fade and the caret stops blinking.',
      },
    },
  },
};
