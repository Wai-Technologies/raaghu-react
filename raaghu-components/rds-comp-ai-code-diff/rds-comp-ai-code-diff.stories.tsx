import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiCodeDiff, { type RdsAiDiffLine } from './rds-comp-ai-code-diff';

const LINES: RdsAiDiffLine[] = [
  { type: 'unchanged', content: 'export function Composer() {' },
  { type: 'unchanged', content: '  const threadId = useThreadId();' },
  { type: 'unchanged', content: '  const composer = useComposer();' },
  { type: 'removed', content: '  const [draft, setDraft] = useState("");' },
  { type: 'added', content: '  const draft = useDraft(threadId);' },
  { type: 'added', content: '  useEffect(() => hydrate(draft), [threadId]);' },
  { type: 'unchanged', content: '' },
  { type: 'unchanged', content: '  return (' },
  { type: 'unchanged', content: '    <form onSubmit={composer.send}>' },
];

const only = (type: 'added' | 'removed') => LINES.map((line) => ({ ...line, type }));

const meta: Meta<typeof RdsCompAiCodeDiff> = {
  title: 'Components/AI Assistant/Code Diff',
  component: RdsCompAiCodeDiff,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { fileName: 'composer.tsx', lines: LINES },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiCodeDiff>;

export const Default: Story = {};

export const OnlyAddedLines: Story = {
  args: { lines: only('added') },
};

export const OnlyRemovedLines: Story = {
  args: { lines: only('removed') },
};

export const WithLineNumbers: Story = {
  args: { showLineNumbers: true, startLine: 12 },
};

export const LongLines: Story = {
  args: {
    lines: [
      ...LINES.slice(0, 3),
      {
        type: 'added',
        content: '  const attachments = useAttachments(threadId, { accept: "image/*,.pdf,.txt", maxSize: 10 * 1024 * 1024, multiple: true, onError: report });',
      },
    ],
  },
};

export const NoChanges: Story = {
  args: { lines: [] },
};
