import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiWebPreview from './rds-comp-ai-web-preview';

const PAGE = `<!doctype html><html><body>
<h1>Pricing</h1>
<p>Simple plans for teams of every size.</p>
<ul><li>Starter: free</li><li>Team: $12 per user</li><li>Enterprise: contact us</li></ul>
</body></html>`;

const Frame = () => <iframe title="Pricing page preview" srcDoc={PAGE} sandbox="" />;

const meta: Meta<typeof RdsCompAiWebPreview> = {
  title: 'Components/AI Assistant/Web Preview',
  component: RdsCompAiWebPreview,
  parameters: {
    layout: 'padded',
    status: { type: 'beta' },
    docs: {
      description: {
        component:
          'Shows a web page preview in a frame with an address bar. The component does not make content safe: show unknown or AI-generated HTML only inside an `<iframe sandbox>` passed as children, never with `dangerouslySetInnerHTML`.',
      },
    },
  },
  tags: ['autodocs'],
  args: {
    url: 'https://example.com/pricing',
    title: 'Pricing page preview',
    status: 'complete',
    onReload: fn(),
    children: <Frame />,
    labels: {
      reload: 'Reload preview',
      open: 'Open in a new tab',
      loading: 'Loading preview',
      error: 'The page could not be loaded',
      address: 'Page address',
    },
  },
  argTypes: {
    url: { control: 'text', description: 'Address shown in the bar. Only http(s) and relative links get the open button.' },
    title: { control: 'text', description: 'Name of the preview frame for screen readers.' },
    status: { control: 'select', options: ['running', 'complete', 'error'], description: 'Loading, loaded or failed.' },
    errorText: { control: 'text', description: 'Message shown in the error state.' },
    height: { control: 'text', description: 'Height of the preview area, for example `400px` or `50vh`.' },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    children: { table: { disable: true } },
    onReload: { table: { disable: true } },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiWebPreview>;

export const Default: Story = {};

export const Loading: Story = {
  args: { status: 'running' },
};

export const ErrorState: Story = {
  name: 'Error',
  args: { status: 'error', errorText: 'The page took too long to respond. Try reloading.' },
};

export const LongUrl: Story = {
  args: {
    url: 'https://docs.example.com/guides/getting-started/installation/configuring-your-workspace-for-the-first-time?utm_source=assistant&ref=preview',
  },
};

export const SmallScreen: Story = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  globals: { viewport: { value: 'mobile1' } },
  args: { height: '240px' },
};
