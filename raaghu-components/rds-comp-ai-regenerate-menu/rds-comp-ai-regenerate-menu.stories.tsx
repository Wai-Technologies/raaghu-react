import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';
import RdsCompAiRegenerateMenu from './rds-comp-ai-regenerate-menu';

const MODELS = [
  { id: 'large', name: 'Atlas Large', detail: 'Best quality' },
  { id: 'medium', name: 'Atlas Medium', detail: 'Balanced' },
  { id: 'small', name: 'Atlas Small', detail: 'Fast' },
];

const openMenu = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Regenerate with' }));
};

const meta: Meta<typeof RdsCompAiRegenerateMenu> = {
  title: 'Components/AI Assistant/Regenerate With',
  component: RdsCompAiRegenerateMenu,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: { models: MODELS, onModelSelect: fn(), onOpenChange: fn() },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiRegenerateMenu>;

export const Default: Story = {};

export const Open: Story = {
  play: openMenu,
};

export const CurrentModelMarked: Story = {
  args: { currentModelId: 'medium' },
  play: openMenu,
};

export const DisabledModel: Story = {
  args: { currentModelId: 'medium', models: [{ ...MODELS[0], disabled: true }, ...MODELS.slice(1)] },
  play: openMenu,
};

export const ManyModels: Story = {
  args: {
    currentModelId: 'model-2',
    models: Array.from({ length: 20 }, (_, index) => ({
      id: `model-${index + 1}`,
      name: `Atlas ${index + 1}`,
      detail: index % 2 ? 'Fast' : 'Best quality',
    })),
  },
  play: openMenu,
};
