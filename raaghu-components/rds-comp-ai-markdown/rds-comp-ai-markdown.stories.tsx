import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import RdsCompAiMarkdown, { type RdsCompAiMarkdownProps } from './rds-comp-ai-markdown';

const ALL_FORMATS = `# Release summary

This answer shows **bold**, *italic*, ~~removed~~ text and \`inline code\`, with a [link to Raaghu](https://react.raaghu.ai/).

## What changed

- New thread list
- Markdown text
  - Nested item

1. Install the package
2. Import the styles

> Block quotes keep a quiet left border.

---

### Status

| Component | State | Tests |
| :-- | :-: | --: |
| Thread list | Done | 18 |
| Markdown | In review | 20 |

- [x] Write the parser
- [ ] Review with the team

\`\`\`ts
const theme = 'dark';
\`\`\`
`;

const CODE = `Wrap the app once:

\`\`\`tsx
import { RaaghuThemeProvider } from '@waiin/raaghu-react';

export const App = () => <RaaghuThemeProvider defaultMode="light">Hello, this is a deliberately long line that has to scroll on small screens</RaaghuThemeProvider>;
\`\`\``;

const TABLE = `| Component | Package path | Peer dependency | Status | Owner of the styles |
| --- | --- | --- | --- | --- |
| RdsCompAiMarkdown | @waiin/raaghu-react/ai | none | In review | rds-comp-ai-markdown.scss |
| RdsCompAiThreadList | @waiin/raaghu-react/ai | none | Done | rds-comp-ai-thread-list.scss |`;

const TASKS = `- [x] Headings and lists
- [x] Tables
- [ ] Syntax colours`;

const IMAGE = `Images from other websites wait for a click.

![Architecture diagram](https://raaghustorageaccount.blob.core.windows.net/raaghu-blob/raaghu_icon.png)`;

const Streamed = (args: RdsCompAiMarkdownProps) => {
  const [length, setLength] = useState(0);
  const done = length >= args.children.length;
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setLength((value) => value + 3), 30);
    return () => clearTimeout(timer);
  }, [length, done]);
  return (
    <RdsCompAiMarkdown {...args} streaming={!done}>
      {args.children.slice(0, length)}
    </RdsCompAiMarkdown>
  );
};

const meta: Meta<typeof RdsCompAiMarkdown> = {
  title: 'Components/AI Assistant/Markdown Text',
  component: RdsCompAiMarkdown,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof RdsCompAiMarkdown>;

export const Default: Story = {
  args: { children: ALL_FORMATS },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { level: 1 })).toHaveTextContent('Release summary');
  },
};

export const CodeBlockWithCopy: Story = {
  args: { children: CODE },
};

export const Table: Story = {
  args: { children: TABLE },
};

export const TaskList: Story = {
  args: { children: TASKS },
};

export const Streaming: Story = {
  args: { children: ALL_FORMATS },
  render: (args) => <Streamed {...args} />,
};

export const BlockedExternalImage: Story = {
  args: { children: IMAGE },
};
