import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompAiGuardrailNotice from './rds-comp-ai-guardrail-notice';

const ALTERNATIVES = [
  { id: 'secure', title: 'How to protect an account', prompt: 'How do I protect an account from being broken into?' },
  { id: 'recover', title: 'Recover my own account', prompt: 'How do I recover my own account?' },
];

const meta: Meta<typeof RdsCompAiGuardrailNotice> = {
  title: 'Components/AI Assistant/Guardrail Notice',
  component: RdsCompAiGuardrailNotice,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: { onAlternativeClick: { action: 'alternative clicked' } },
  args: {
    title: 'I can’t help with that',
    description: 'This request asks for a way into someone else’s account, which the usage policy does not allow.',
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiGuardrailNotice>;

export const Default: Story = {};

export const WithPolicyTag: Story = {
  args: { policy: 'Account security' },
};

export const WithAlternatives: Story = {
  args: { policy: 'Account security', alternatives: ALTERNATIVES },
};

export const WithoutAlternatives: Story = {
  args: { policy: 'Account security', alternatives: [] },
};

export const LongText: Story = {
  args: {
    title: 'I can’t help with that request because it falls under a rule about other people’s accounts',
    description: 'The request asks for a way to get into an account that belongs to someone else. '.repeat(5),
    policy: 'Account security and protection of other people’s personal information',
    alternatives: ALTERNATIVES,
  },
};
