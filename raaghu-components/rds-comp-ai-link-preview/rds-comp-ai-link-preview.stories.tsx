import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import RdsCompAiLinkPreview from './rds-comp-ai-link-preview';

const meta: Meta<typeof RdsCompAiLinkPreview> = {
  title: 'Components/AI Assistant/Link Preview',
  component: RdsCompAiLinkPreview,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    url: 'https://react.dev/blog/2024/12/05/react-19',
    title: 'React 19 is now stable',
    description: 'React 19 adds Actions, new hooks for forms and optimistic updates, and lets you pass ref as a normal prop.',
    image: '/assets/ThreadHero.png',
    siteName: 'React',
    loading: false,
    orientation: 'vertical',
  },
  argTypes: {
    url: { control: 'text', description: 'Address of the page. Unsafe addresses show as plain text that cannot be clicked.' },
    title: { control: 'text', description: 'Page title. When empty, the website name is used.' },
    description: { control: 'text', description: 'Short summary of the page, cut to two lines.' },
    image: { control: 'text', description: 'Preview image address. The image area is hidden if it does not load.' },
    imageAlt: {
      control: 'text',
      description: 'Alternative text for the image. Leave empty when the image is decorative.',
      table: { defaultValue: { summary: "''" } },
    },
    siteName: { control: 'text', description: 'Website name. When empty, the address host name is used.' },
    loading: {
      control: 'boolean',
      description: 'Shows placeholders while the preview is loading.',
      table: { defaultValue: { summary: 'false' } },
    },
    orientation: {
      control: 'select',
      options: ['vertical', 'horizontal'],
      description: 'Image above the text, or beside it.',
      table: { defaultValue: { summary: 'vertical' } },
    },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiLinkPreview>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: /React 19 is now stable/ });
    await expect(link).toHaveAttribute('target', '_blank');
  },
};

export const Horizontal: Story = {
  args: { orientation: 'horizontal' },
};

export const WithoutImage: Story = {
  args: { image: undefined },
};

export const OnlyLink: Story = {
  args: { url: 'https://developer.mozilla.org/en-US/docs/Web/HTML', title: undefined, description: undefined, image: undefined, siteName: undefined },
};

export const Loading: Story = {
  args: { loading: true },
};

export const BrokenImage: Story = {
  args: { image: '/assets/missing-image.png' },
};

export const LongText: Story = {
  args: {
    url: 'https://www.example.com/articles/a-very-long-path/that-keeps-going/and-going/to-test-wrapping-on-small-screens',
    title:
      'A very long page title that keeps going well past the width of the card so that it has to be cut after two lines of text',
    description:
      'A long description that explains in a great deal of detail what the page is about, so that it also needs to be cut short after two lines on every screen size, including phones.',
    siteName: 'An unusually long website name for testing',
  },
};

export const UnsafeLink: Story = {
  args: { url: 'javascript:alert(1)', title: 'Suspicious link', image: undefined, siteName: undefined },
};
