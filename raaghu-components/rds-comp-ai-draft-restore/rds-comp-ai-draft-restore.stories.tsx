import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiDictation from '../rds-comp-ai-dictation/rds-comp-ai-dictation';
import RdsCompAiDraftRestore from './rds-comp-ai-draft-restore';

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

const composerSx = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--rds-spacing-sm)',
  p: 'var(--rds-spacing-sm)',
  border: 'var(--rds-border-width-thin) solid var(--rds-color-border)',
  borderRadius: 'var(--rds-border-radius-xl)',
  backgroundColor: 'var(--rds-color-surface)',
  '& .rds-comp-ai-dictation__surface': {
    border: 'var(--rds-border-width-none)',
    boxShadow: 'var(--rds-elevation-0)',
    p: 'var(--rds-spacing-none)',
  },
};

const StoryCanvas = ({ children }: { children: ReactNode }) => <RdsBox sx={canvasSx}>{children}</RdsBox>;

const InsideMessageBoxComposer = (args: ComponentProps<typeof RdsCompAiDraftRestore>) => {
  const composerRef = useRef<HTMLDivElement>(null);
  const draftText = args.draft?.trim() ?? '';
  const [dismissed, setDismissed] = useState(false);
  const [message, setMessage] = useState('');

  const dismiss = () => {
    setDismissed(true);
    queueMicrotask(() => composerRef.current?.querySelector('textarea')?.focus());
  };

  return (
    <RdsBox ref={composerRef} sx={composerSx}>
      {!dismissed && (
        <RdsCompAiDraftRestore
          {...args}
          placement="embedded"
          onRestore={() => {
            setMessage(draftText);
            dismiss();
            args.onRestore?.();
          }}
          onDiscard={() => {
            dismiss();
            args.onDiscard?.();
          }}
        />
      )}
      <RdsCompAiDictation
        status="ready"
        value={message}
        onChange={setMessage}
        onSend={fn()}
        onStartRecording={fn()}
        onStopRecording={fn()}
      />
    </RdsBox>
  );
};

const meta: Meta<typeof RdsCompAiDraftRestore> = {
  title: 'Components/AI Assistant/Draft restore',
  component: RdsCompAiDraftRestore,
  parameters: {
    layout: 'padded',
    status: { type: 'beta' },
    controls: {
      include: ['draft', 'savedAt'],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    draft: { control: 'text' },
    savedAt: { control: 'text' },
    labels: { control: false, table: { disable: true } },
    onRestore: { control: false, table: { disable: true } },
    onDiscard: { control: false, table: { disable: true } },
    ref: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
    placement: { control: false, table: { disable: true } },
  },
  args: {
    draft: 'Add a regression test for draft restore',
    savedAt: '2 minutes ago',
    onRestore: fn(),
    onDiscard: fn(),
  },
  render: (args) => (
    <StoryCanvas>
      <RdsCompAiDraftRestore {...args} />
    </StoryCanvas>
  ),
};

export default meta;
type Story = StoryObj<typeof RdsCompAiDraftRestore>;

export const Default: Story = {};

export const LongDraft: Story = {
  name: 'Long draft',
  args: {
    draft:
      'This is a very long unsent message that should stay on a single line in the banner and truncate with an ellipsis instead of wrapping to multiple lines in the layout.',
    savedAt: 'yesterday at 4:30 PM',
  },
};

export const InsideAMessageBox: Story = {
  name: 'Inside a message box',
  render: (args) => (
    <StoryCanvas>
      <InsideMessageBoxComposer {...args} />
    </StoryCanvas>
  ),
  args: {
    draft: 'Pick up where you left off on the migration checklist.',
    savedAt: '5 minutes ago',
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
    draft: 'Short draft on a narrow viewport',
    savedAt: 'just now',
  },
};