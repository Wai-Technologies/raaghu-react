import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiTerminalBlock from './rds-comp-ai-terminal-block';

const ESC = String.fromCharCode(27);
const color = (code: number, text: string) => `${ESC}[${code}m${text}${ESC}[0m`;

const meta: Meta<typeof RdsCompAiTerminalBlock> = {
  title: 'Components/AI Assistant/Terminal Block',
  component: RdsCompAiTerminalBlock,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    command: 'npm test composer',
    path: '~/apps/docs',
    status: 'complete',
    duration: '1.2s',
    output: [
      'RUN v4.0.5 /apps/docs',
      '✓ composer restores draft on switch (12ms)',
      '✓ composer clears draft after send (9ms)',
      '✓ composer keeps attachments per thread (11ms)',
      'Tests 3 passed (3)',
    ].join('\n'),
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiTerminalBlock>;

export const Running: Story = {
  args: { status: 'running', duration: undefined, output: 'RUN v4.0.5 /apps/docs\n✓ composer restores draft on switch (12ms)' },
};

export const Done: Story = {};

export const Failed: Story = {
  args: {
    status: 'error',
    output: 'RUN v4.0.5 /apps/docs',
    errorOutput: 'AssertionError: expected "" to be "hello"\n    at composer.test.tsx:42\nTests 1 failed | 2 passed (3)',
  },
};

export const LongOutput: Story = {
  args: { output: Array.from({ length: 40 }, (_, index) => `✓ test case ${index + 1} passed`).join('\n') },
};

export const ColouredOutput: Story = {
  args: {
    output: [
      color(1, 'RUN v4.0.5'),
      `${color(32, '✓ passed')} composer restores draft`,
      `${color(33, '! warning')} slow test (812ms)`,
      `${color(31, '✗ failed')} composer clears draft`,
      `${color(34, 'info')} ${color(35, 'magenta')} ${color(36, 'cyan')}`,
    ].join('\n'),
  },
};

export const DarkSurface: Story = {
  args: { ...ColouredOutput.args, variant: 'dark' },
};
