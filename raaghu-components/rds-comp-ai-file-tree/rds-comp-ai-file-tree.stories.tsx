import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiFileTree, { type RdsAiChangedFile } from './rds-comp-ai-file-tree';

const FILES: RdsAiChangedFile[] = [
  { path: 'packages/core/src/convertMessages.ts', added: 24, removed: 6 },
  { path: 'packages/core/src/convertMessages.test.ts', added: 41 },
  { path: 'packages/ui/src/composer.tsx', added: 8, removed: 3 },
  { path: '.changeset/tidy-pans-shave.md', added: 5 },
];

const meta: Meta<typeof RdsCompAiFileTree> = {
  title: 'Components/AI Assistant/File Tree',
  component: RdsCompAiFileTree,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { files: FILES },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiFileTree>;

export const Default: Story = {};

export const NestedFolders: Story = {
  args: {
    files: [
      { path: 'src/components/chat/thread/message.tsx', added: 12, removed: 4 },
      { path: 'src/components/chat/thread/composer.tsx', added: 3 },
      { path: 'src/components/chat/index.ts', added: 1 },
      { path: 'src/hooks/useThread.ts', removed: 18 },
      { path: 'src/index.ts', added: 2, removed: 2 },
    ],
  },
};

export const SingleFile: Story = {
  args: { files: [{ path: 'README.md', added: 1 }] },
};

export const ClickableFiles: Story = {
  args: { onFileClick: fn() },
};

export const LongFileNames: Story = {
  args: {
    files: [
      {
        path: 'src/features/conversation/useSynchronizedThreadMessageAttachmentsWithOptimisticUpdates.ts',
        added: 128,
        removed: 37,
      },
      {
        path: 'src/features/conversation/ThreadMessageAttachmentPreviewDialogWithKeyboardNavigation.test.tsx',
        added: 64,
      },
    ],
  },
};

export const ManyFiles: Story = {
  args: {
    files: Array.from({ length: 30 }, (_, index) => ({
      path: `src/module-${Math.floor(index / 10) + 1}/file-${index + 1}.ts`,
      added: index + 1,
      removed: index % 3,
    })),
  },
};
