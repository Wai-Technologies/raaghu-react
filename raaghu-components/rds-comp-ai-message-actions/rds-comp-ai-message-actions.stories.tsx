import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import RdsCompAiMessageActions from './rds-comp-ai-message-actions';

const MENU_ITEMS = [
  { id: 'share', label: 'Share' },
  { id: 'export', label: 'Export as Markdown' },
  { id: 'report', label: 'Report', color: 'error' },
];

const meta: Meta<typeof RdsCompAiMessageActions> = {
  title: 'Components/AI Assistant/Message Actions',
  component: RdsCompAiMessageActions,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { menuItems: MENU_ITEMS },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiMessageActions>;

export const Default: Story = {};

export const Copied: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Copy' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Copied');
  },
};

export const Liked: Story = {
  args: { defaultReaction: 'like' },
};

export const Disliked: Story = {
  args: { defaultReaction: 'dislike' },
};

export const Regenerating: Story = {
  args: { regenerating: true },
};

export const WithMoreMenu: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More' }));
    await expect(within(document.body).getByRole('menu')).toBeInTheDocument();
  },
};

export const OnlySelectedActions: Story = {
  args: { actions: ['copy', 'regenerate'] },
};
