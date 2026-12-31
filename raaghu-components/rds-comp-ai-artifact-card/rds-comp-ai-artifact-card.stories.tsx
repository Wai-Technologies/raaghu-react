import type { Meta, StoryObj } from '@storybook/react-vite';
import type React from 'react';
import { fn } from 'storybook/test';
import { useEffect, useState } from 'react';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiArtifactCard from './rds-comp-ai-artifact-card';

const withCardWidth = (Story: React.ComponentType) => (
  <RdsBox sx={{ width: 'min(100%, 320px)', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
    <Story />
  </RdsBox>
);

const meta: Meta<typeof RdsCompAiArtifactCard> = {
  title: 'Components/AI Assistant/Artifact Card',
  component: RdsCompAiArtifactCard,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  decorators: [withCardWidth],
  args: {
    title: 'Draft persistence RFC',
    meta: 'Document · v3 · just now',
    generating: false,
    words: 0,
    fileType: 'document',
  },
  argTypes: {
    onClick: { control: false, table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiArtifactCard>;

export const Writing: Story = {
  args: {
    title: 'Draft persistence RFC',
    generating: true,
    words: 64,
  },
};

export const Finished: Story = {};

export const Clickable: Story = {
  args: {
    title: 'Draft persistence RFC',
    generating: false,
    meta: 'Markdown · v2 · 2m ago',
    fileType: 'markdown',
    onClick: fn(),
  },
};

export const LongTitle: Story = {
  args: {
    generating: false,
    title: 'Migrating the thread list from localStorage to the server-backed thread archive',
    meta: 'Document · v14 · edited yesterday at 18:42 by Ana Ruiz',
    onClick: fn(),
  },
};

const fileTypeClick = fn();
const liveClick = fn();

export const FileTypes: Story = {
  render: () => (
    <RdsBox sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--rds-spacing-xs)', width: '100%' }}>
      <RdsCompAiArtifactCard
        title="README.md"
        meta="Markdown · v1"
        fileType="markdown"
        onClick={fileTypeClick}
      />
      <RdsCompAiArtifactCard
        title="auth-handler.ts"
        meta="TypeScript · v4"
        fileType="code"
        onClick={fileTypeClick}
      />
      <RdsCompAiArtifactCard
        title="Q3 metrics"
        meta="Sheet · v2"
        fileType="spreadsheet"
        onClick={fileTypeClick}
      />
      <RdsCompAiArtifactCard
        title="Hero mockup"
        meta="Image · v1"
        fileType="image"
        onClick={fileTypeClick}
      />
    </RdsBox>
  ),
  parameters: {
    controls: { disable: true },
  },
};

export const LiveWordCount: Story = {
  render: () => {
    const [generating, setGenerating] = useState(true);
    const [words, setWords] = useState(12);

    useEffect(() => {
      if (!generating) return undefined;
      const id = window.setInterval(() => setWords((value) => value + 4), 120);
      return () => window.clearInterval(id);
    }, [generating]);

    useEffect(() => {
      const done = window.setTimeout(() => setGenerating(false), 4000);
      return () => window.clearTimeout(done);
    }, []);

    return (
      <RdsCompAiArtifactCard
        title="Draft persistence RFC"
        meta="Document · v3 · just now"
        generating={generating}
        words={words}
        onClick={liveClick}
      />
    );
  },
  parameters: {
    controls: { disable: true },
  },
};