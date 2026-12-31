import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiDictation from './rds-comp-ai-dictation';

const storyCanvasSx = { maxWidth: 'var(--rds-breakpoint-576)' };

const StoryCanvas = ({ children }: { children: ReactNode }) => (
  <RdsBox sx={storyCanvasSx}>{children}</RdsBox>
);

const LiveSeconds = ({
  status,
  recordingSeconds = 0,
  ...props
}: ComponentProps<typeof RdsCompAiDictation>) => {
  const [seconds, setSeconds] = useState(recordingSeconds);
  useEffect(() => {
    if (status !== 'recording') return;
    setSeconds(recordingSeconds);
    const id = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [recordingSeconds, status]);
  return <RdsCompAiDictation {...props} status={status} recordingSeconds={seconds} />;
};

const meta: Meta<typeof RdsCompAiDictation> = {
  title: 'Components/AI Assistant/Dictation',
  component: RdsCompAiDictation,
  parameters: {
    layout: 'padded',
    status: { type: 'beta' },
    controls: {
      include: ['status', 'disabled', 'rows', 'recordingSeconds'],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    status: {
      control: 'select',
      options: ['ready', 'recording', 'transcribing', 'error', 'blocked', 'not-supported'],
    },
    disabled: { control: 'boolean' },
    rows: { control: { type: 'number', min: 1, max: 12, step: 1 } },
    recordingSeconds: { control: { type: 'number', min: 0, step: 1 } },
    placeholder: { control: false, table: { disable: true } },
    defaultValue: { control: false, table: { disable: true } },
    errorMessage: { control: false, table: { disable: true } },
    value: { control: false, table: { disable: true } },
    onChange: { control: false, table: { disable: true } },
    onAttach: { control: false, table: { disable: true } },
    onSend: { control: false, table: { disable: true } },
    onStartRecording: { control: false, table: { disable: true } },
    onStopRecording: { control: false, table: { disable: true } },
    labels: { control: false, table: { disable: true } },
    ref: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
  },
  args: {
    status: 'ready',
    rows: 3,
    recordingSeconds: 0,
    onAttach: fn(),
    onSend: fn(),
    onStartRecording: fn(),
    onStopRecording: fn(),
  },
  render: (args) => (
    <StoryCanvas>
      <RdsCompAiDictation {...args} />
    </StoryCanvas>
  ),
};

export default meta;
type Story = StoryObj<typeof RdsCompAiDictation>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('textbox', { name: 'Type or dictate your message' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Start voice input' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Send message' })).toBeDisabled();
  },
};

export const Recording: Story = {
  args: {
    status: 'recording',
    recordingSeconds: 12,
  },
  render: (args) => (
    <StoryCanvas>
      <LiveSeconds {...args} />
    </StoryCanvas>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status', { name: /Recording/ })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Stop voice input' }));
    await expect(args.onStopRecording).toHaveBeenCalled();
  },
};

export const Transcribing: Story = {
  args: {
    status: 'transcribing',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status', { name: 'Transcribing' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Add attachment' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Send message' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Stop voice input' }));
    await expect(args.onStopRecording).toHaveBeenCalled();
  },
};

export const Error: Story = {
  args: {
    status: 'error',
    errorMessage: 'We could not reach the speech service. Try again in a moment.',
  },
};

export const MicrophoneBlocked: Story = {
  name: 'Microphone blocked',
  args: {
    status: 'blocked',
  },
};

export const NotSupported: Story = {
  name: 'Not supported',
  args: {
    status: 'not-supported',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent(
      'Voice dictation is not supported in this browser.',
    );
  },
};