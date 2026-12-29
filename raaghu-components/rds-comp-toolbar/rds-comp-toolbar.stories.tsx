import { expect, fn } from 'storybook/test';
import { Meta, StoryObj } from "@storybook/react-vite";
import RdsCompToolbar, { ToolbarLayout, ToolbarType } from "./rds-comp-toolbar";

const meta: Meta<typeof RdsCompToolbar> = {
    title: "Components/Toolbar",
    component: RdsCompToolbar,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs: {
            source: {
                transform: (code: string) => {
                    code = code.replace(/layout="(primary|secondary)"/g, 'layout={ToolbarLayout.$1}');
                    code = code.replace(/layout:\s*"(primary|secondary)"/g, 'layout: ToolbarLayout.$1');
                    
                    code = code.replace(/type="(inline-editor|full-featured|more-text|more-paragraph|more-rich-content|misc)"/g, (match, p1) => {
                        const enumMap: Record<string, string> = {
                            'inline-editor': 'InlineEditor',
                            'full-featured': 'FullFeatured',
                            'more-text': 'MoreText',
                            'more-paragraph': 'MoreParagraph',
                            'more-rich-content': 'MoreRichContent',
                            'misc': 'Misc'
                        };
                        return `type={ToolbarType.${enumMap[p1]}}`;
                    });
                    code = code.replace(/type:\s*"(inline-editor|full-featured|more-text|more-paragraph|more-rich-content|misc)"/g, (match, p1) => {
                        const enumMap: Record<string, string> = {
                            'inline-editor': 'InlineEditor',
                            'full-featured': 'FullFeatured',
                            'more-text': 'MoreText',
                            'more-paragraph': 'MoreParagraph',
                            'more-rich-content': 'MoreRichContent',
                            'misc': 'Misc'
                        };
                        return `type: ToolbarType.${enumMap[p1]}`;
                    });
                    
                    return code;
                }
            }
        }
    },
    argTypes: {
        layout: {
            control: {
                type: 'select',
                labels: {
                    [ToolbarLayout.Primary]: 'Primary',
                    [ToolbarLayout.Secondary]: 'Secondary'
                }
            },
            options: Object.values(ToolbarLayout),
            description: 'Layout variant of the toolbar',
            table: {
                type: { summary: 'ToolbarLayout' },
                defaultValue: { summary: 'ToolbarLayout.Primary' },
            },
        },
        variant: { table: { disable: true } },
        preset: { table: { disable: true } },
        items: { table: { disable: true } },
        value: { table: { disable: true } },
        defaultValue: { table: { disable: true } },
        onChange: { table: { disable: true } },
        onAction: { table: { disable: true } },
        onOptionSelect: { table: { disable: true } },
        className: { table: { disable: true } },
        'data-testid': { table: { disable: true } },
        ref: { table: { disable: true } },
        variant: {
            control: false,
            table: { disable: true },
        },
        preset: { control: false, table: { disable: true } },
        isDisabled: { control: false, table: { disable: true } },
        type: {
            control: {
                type: 'select',
                labels: {
                    [ToolbarType.InlineEditor]: 'Inline Editor',
                    [ToolbarType.FullFeatured]: 'Full Featured',
                    [ToolbarType.MoreText]: 'More Text',
                    [ToolbarType.MoreParagraph]: 'More Paragraph',
                    [ToolbarType.MoreRichContent]: 'More Rich Content',
                    [ToolbarType.Misc]: 'Miscellaneous'
                }
            },
            options: Object.values(ToolbarType),
            description: 'Preset of buttons shown in the toolbar',
            description: 'Type/variant of the toolbar (sets the buttons in both layouts)',
            table: {
                type: { summary: 'ToolbarType' },
                defaultValue: { summary: 'ToolbarType.FullFeatured' },
            },
        },
        disabled: {
            control: 'boolean',
            description: 'Disables every toolbar button',
        },
        sx: { table: { disable: true } },
        defaultValue: { control: false, table: { disable: true } },
        items: { control: false, table: { disable: true } },
        value: { control: false, table: { disable: true } },
        onChange: { control: false, table: { disable: true } },
        onAction: { control: false, table: { disable: true } },
        onOptionSelect: { control: false, table: { disable: true } },
        className: { control: false, table: { disable: true } },
        sx: { control: false, table: { disable: true } },
        'data-testid': { control: false, table: { disable: true } },
        ref: { control: false, table: { disable: true } },
        id: { control: false, table: { disable: true } },
        style: { control: false, table: { disable: true } },
    },
    tags: ['autodocs', 'stable'],
} satisfies Meta<typeof RdsCompToolbar>;

export default meta;
type Story = StoryObj<typeof RdsCompToolbar>;

export const Default: Story = {
    args: {
        layout: ToolbarLayout.Primary,
        type: ToolbarType.FullFeatured,
        disabled: false,
        onChange: fn(),
        onAction: fn(),
        onOptionSelect: fn(),
    },
    play: async ({ canvasElement }) => {
        const buttons = canvasElement.querySelectorAll('button');
        expect(buttons.length).toBeGreaterThan(0);
    },
};