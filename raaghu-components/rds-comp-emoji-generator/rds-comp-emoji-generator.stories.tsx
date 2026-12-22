import { expect } from 'storybook/test';
import { StoryObj, Meta } from "@storybook/react-vite";
import RdsCompEmojiGenerator, { EmojiCategory, EmojiGeneratorType } from "./rds-comp-emoji-generator";

const meta: Meta = {
    title: 'Components/Emoji Generator',
    component: RdsCompEmojiGenerator,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
    controls: {
    exclude: [
      'onChange',
      'onEmojiSelect',
      'onCategoryChange',
      'onMoodChange',
      'onMoreClick',
      'flagBaseUrl',
      'localeText',
      'sx',
      'className',
      'id',
      'aria-label',
      'style',
      'ref',
      'variant',
    ],
    },
        docs: {
            description: {
                component: 'A comprehensive emoji generator component with category tabs, search functionality, skin tone selector, and emoji grid. Perfect for chat applications, forms, and any interface requiring emoji selection.'
            }
        }
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        className: { control: false, table: { disable: true } },
        sx: { control: false, table: { disable: true } },
        ref: { control: false, table: { disable: true } },
        id: { control: false, table: { disable: true } },
        'aria-label': { control: false, table: { disable: true } },
        style: { control: false, table: { disable: true } },
        onCategoryChange: { control: false, table: { disable: true } },
        onMoodChange: { control: false, table: { disable: true } },
        onMoreClick: { control: false, table: { disable: true } },
        onEmojiSelect: { control: false, table: { disable: true } },
        flagBaseUrl: { control: false, table: { disable: true } },
        localeText: { control: false, table: { disable: true } },
        type: {
            options: Object.values(EmojiGeneratorType),
            control: { type: "select" },
            description: "Type of emoji generator - Default shows full interface, Quick Reactions shows simplified version",
        },
        category: {
            options: Object.values(EmojiCategory),
            control: { type: "select" },
            description: "Category of emojis to display",
        },
        skinTonePickerOpen: {
            control: { type: "boolean" },
            description: "Keeps the skin tone picker open inline",
        },
        showSkinTone: {
            control: { type: "boolean" },
            description: "Show skin tone selector toggle",
        },
        showFooter: {
            control: { type: "boolean" },
            description: "Show 'What's your mood?' footer section",
        },
        maxEmojis: {
            control: { type: "number", min: 10, max: 200, step: 10 },
            description: "Maximum number of emojis to display in grid",
        },
        quickReactions: {
            control: { type: "object" },
            description: "Emojis shown in quick reactions mode, as an array of strings. Defaults to the built-in set.",
        },
        variant: { table: { disable: true } },
        onChange: {
            action: 'emoji-selected',
            description: "Callback when emoji is clicked",
        },
    },
} satisfies Meta<typeof RdsCompEmojiGenerator>;

export default meta;
type Story = StoryObj<typeof RdsCompEmojiGenerator>;

export const Default: Story = {
    play: async ({ canvasElement }) => {
        const btn = canvasElement.querySelector('button');
        expect(btn).toBeTruthy();
    },
    args: {
        type: EmojiGeneratorType.Default,
        category: EmojiCategory.SmileysAndPeople,
        showSkinTone: true,
        showFooter: true,
        skinTonePickerOpen: false,
        maxEmojis: 80,
    },
    parameters: {
        controls: {
            exclude: [
              'onChange',
              'onEmojiSelect',
              'onCategoryChange',
              'onMoodChange',
              'onMoreClick',
              'quickReactions',
              'flagBaseUrl',
              'localeText',
              'sx',
              'className',
              'id',
              'aria-label',
              'style',
              'ref',
              'variant',
            ],
        },
        docs: {
            description: {
                story: 'The default emoji generator with clean interface including search functionality, category tabs, emoji grid, and footer text. This matches the main design shown in your image with a clean, simple layout.',
            },
        },
    },
};

export const QuickReactions: Story = {
    args: {
        type: EmojiGeneratorType.QuickReactions,
        quickReactions: ["👍", "😊", "😞", "💯", "😎"],
        category: EmojiCategory.SmileysAndPeople,
        showSkinTone: false,
        showFooter: false,
        skinTonePickerOpen: false,
        maxEmojis: 32,
    },
    parameters: {
        controls: {
            exclude: [
              'onChange',
              'onEmojiSelect',
              'onCategoryChange',
              'onMoodChange',
              'onMoreClick',
              'category',
              'showSkinTone',
              'showFooter',
              'skinTonePickerOpen',
              'maxEmojis',
              'flagBaseUrl',
              'localeText',
              'sx',
              'className',
              'id',
              'aria-label',
              'style',
              'ref',
              'variant',
            ],
        },
        docs: {
            description: {
                story: 'A simplified emoji generator for quick reactions. Shows only the category tabs and emoji grid without search or footer text. Perfect for chat applications or quick emoji picking scenarios.',
            },
        },
    },
};
