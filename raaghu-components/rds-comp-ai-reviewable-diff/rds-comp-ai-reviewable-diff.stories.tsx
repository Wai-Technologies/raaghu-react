import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiReviewableDiff, { type RdsAiDiffBlock } from './rds-comp-ai-reviewable-diff';

const BLOCKS: RdsAiDiffBlock[] = [
  {
    id: 'draft',
    lines: [
      { type: 'unchanged', content: '  const composer = useComposer();' },
      { type: 'removed', content: '  const [draft, setDraft] = useState("");' },
      { type: 'added', content: '  const draft = useDraft(threadId);' },
    ],
  },
  {
    id: 'guard',
    lines: [
      { type: 'unchanged', content: '  useEffect(() => {' },
      { type: 'added', content: '    if (!threadId) return;' },
      { type: 'unchanged', content: '    hydrate(draft);' },
    ],
  },
  {
    id: 'send',
    lines: [
      { type: 'removed', content: '  composer.send(draft);' },
      { type: 'added', content: '  composer.send(draft.text);' },
    ],
  },
];

const meta: Meta<typeof RdsCompAiReviewableDiff> = {
  title: 'Components/AI Assistant/Reviewable Diff',
  component: RdsCompAiReviewableDiff,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { fileName: 'composer.tsx', blocks: BLOCKS, onKeep: fn(), onDiscard: fn(), onApply: fn() },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiReviewableDiff>;

export const Default: Story = {};

export const SomeDecided: Story = {
  args: { defaultValue: { draft: 'kept', guard: 'discarded' } },
};

export const AllReviewed: Story = {
  args: { defaultValue: { draft: 'kept', guard: 'kept', send: 'discarded' } },
};

export const AllDiscarded: Story = {
  args: { defaultValue: { draft: 'discarded', guard: 'discarded', send: 'discarded' } },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: { draft: 'kept' } },
};
