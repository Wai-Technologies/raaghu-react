import { expect } from 'storybook/test';
import { StoryObj, Meta } from "@storybook/react-vite";
import { ArgTypes, Description, Primary, Stories, Title } from "@storybook/addon-docs/blocks";
import RdsCompEmojiGenerator, { EmojiCategory, EmojiGeneratorType } from "./rds-comp-emoji-generator";

// Excluded per story, not on meta, so the Docs props table still lists them.
const HIDDEN_CONTROLS = [
    'onChange', 'onEmojiSelect', 'onCategoryChange', 'onMoodChange', 'onMoreClick',
    'flagBaseUrl', 'localeText', 'sx', 'className', 'id', 'aria-label', 'style', 'ref', 'variant',
];

const meta: Meta = {
    title: 'Components/Emoji Generator',
    component: RdsCompEmojiGenerator,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs: {
            // ArgTypes reads meta, which no story's `exclude` filters.
            page: () => (
                <>
                    <Title />
                    <Description />
                    <Primary />
                    <ArgTypes of={meta} />
                    <Stories />
                </>
            ),
            description: {
                component: 'A comprehensive emoji generator component with category tabs, search functionality, skin tone selector, and emoji grid. Perfect for chat applications, forms, and any interface requiring emoji selection.'
            }
        }
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        className: { control: 'text', description: 'CSS class applied to the emoji generator root.' },
        sx: { control: 'object', description: 'MUI system styles applied to the emoji generator root.' },
        ref: { control: false, description: 'React ref to the emoji generator root; assign it in code.' },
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
        flagBaseUrl: {
            control: { type: "text" },
            description: "Base URL (folder of 72x72 PNGs named by codepoints) for flag images. Defaults to a pinned Twemoji 14.0.2 CDN URL.",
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
        controls: { exclude: [...HIDDEN_CONTROLS, 'quickReactions'] },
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
            exclude: [...HIDDEN_CONTROLS, 'category', 'showSkinTone', 'showFooter', 'skinTonePickerOpen', 'maxEmojis'],
        },
        docs: {
            description: {
                story: 'A simplified emoji generator for quick reactions. Shows only the category tabs and emoji grid without search or footer text. Perfect for chat applications or quick emoji picking scenarios.',
            },
        },
    },
};
