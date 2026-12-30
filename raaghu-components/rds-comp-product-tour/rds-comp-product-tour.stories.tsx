import { useState, type ComponentProps } from "react";
import RdsCompProductTour from "./rds-comp-product-tour";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from 'storybook/test';
import { ArgTypes, Description, Primary, Stories, Subtitle, Title } from '@storybook/addon-docs/blocks';

// Props table comes from the meta, so hiding a control on a story keeps its docs row.
const PropsDocsPage = () => (
  <>
    <Title />
    <Subtitle />
    <Description />
    <Primary />
    <ArgTypes />
    <Stories />
  </>
);

const meta: Meta = {
    title: "Components/Product Tour",
    component: RdsCompProductTour,
    parameters: {
            status: { type: 'stable' },
        layout: "padded",
        docs: { page: PropsDocsPage },
    },
    tags: ["autodocs", 'stable'],
    argTypes: {
        className: { control: 'text', description: 'CSS class applied to the product tour root.' },
        sx: { control: 'object', description: 'MUI system styles applied to the product tour root.' },
        ref: { control: false, description: 'React ref to the product tour root; assign it in code.' },
        badge: {
            control: 'text',
            description: 'Badge shown next to the heading in the Form variant.',
        },
        imageSrc: {
            control: 'text',
            description: 'Image or GIF shown in the GIF variant.',
        },
        subtitle: {
            control: 'text',
            description: 'Subtitle shown in the Form variant.',
        },
        items: {
            control: 'object',
            description: 'Tab titles shown in the Form variant.',
        },
        controls: {
            control: false,
            description: 'Per-control visibility; overrides the Show toggles. Pass it in code.',
        },
        open: { control: false },
        defaultOpen: { control: false },
        variant: {
            options: ["Image", "Carousel", "Form", "GIF"],
            control: { type: "select" },
        },
        anchorCorner: {
            options: ["top-left", "top-right", "bottom-left", "bottom-right", "top", "bottom", "all"],
            control: { type: "select" },
            description: "Corner dots: one corner, `top` (both top), `bottom` (both bottom), or `all` (four dots).",
        },
        showDismiss: {
            name: "Show Dismiss",
            control: { type: "boolean" },
        },
        showPrimaryButton: {
            name: "Show Primary Button",
            control: { type: "boolean" },
        },
        showSecondaryButton: {
            name: "Show Secondary Button",
            control: { type: "boolean" },
        },
        showTertiaryButton: {
            name: "Show Tertiary Button",
            control: { type: "boolean" },
        },
        showVisualPlaceholder: {
            name: "Show Visual Placeholder Button",
            control: { type: "boolean" },
            if: { arg: 'variant', neq: 'Form' },
        },
    },
} satisfies Meta<typeof RdsCompProductTour>;

export default meta;
type Story = StoryObj<typeof RdsCompProductTour>;

const ProductTourStory = (args: ComponentProps<typeof RdsCompProductTour>) => {
    const [open, setOpen] = useState(true);

    return (
        <>
            {!open && (
                <RdsButton variant="filled" size="medium" onClick={() => setOpen(true)}>
                    Start tour
                </RdsButton>
            )}
            {open && (
                <RdsCompProductTour
                    {...args}
                    open
                    onClose={() => {
                        args.onClose?.();
                        setOpen(false);
                    }}
                />
            )}
        </>
    );
};

export const Default: Story = {
    // Controls panel only: meta-level filters or `if` would also drop rows from the docs table.
    parameters: {
        controls: {
            exclude: ['className', 'sx', 'controls', 'open', 'defaultOpen', 'onNext', 'onBack', 'onSkip', 'onClose'],
        },
    },
    render: (args) => <ProductTourStory {...args} />,
    argTypes: {
        badge: { if: { arg: 'variant', eq: 'Form' } },
        imageSrc: { if: { arg: 'variant', eq: 'GIF' } },
        subtitle: { if: { arg: 'variant', eq: 'Form' } },
        items: { if: { arg: 'variant', eq: 'Form' } },
    },
    play: async ({ canvasElement }) => {
        const el = canvasElement.firstElementChild;
        expect(el).toBeTruthy();
    },
    args: {
        variant: "Image",
        anchorCorner: "top-left",
        showDismiss: true,
        showPrimaryButton: true,
        showSecondaryButton: true,
        showTertiaryButton: true,
        showVisualPlaceholder: true,
        badge: "Badge",
        imageSrc: "/assets/animation.gif",
        onNext: fn(),
        onBack: fn(),
        onSkip: fn(),
        onClose: fn(),
        subtitle:" Getting Started Tour",
        title: "Tour Title",
        description: "In a laoreet purus.Integer turpis quam, laoreet id orci nec, ultrices lacinia nunc.Aliquam erat vo.In a laoreet purus.Integer turpis quam, laoreet id orci nec, ultrices lacinia nunc.Aliquam erat vo.In a laoreet purus.",
        steps: 3,
        activeStep: 1,
        items: ["Designers", "Developers", "Managers"],
        slides: [
            { id: 1, imgUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"},
            { id: 2, imgUrl: "https://images.unsplash.com/photo-1465101046530-73398c7f28ca?auto=format&fit=crop&w=800&q=80"},
            { id: 3, imgUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"},
            { id: 4, imgUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"},
            { id: 5, imgUrl: "https://images.unsplash.com/photo-1465101046530-73398c7f28ca?auto=format&fit=crop&w=800&q=80"},
            { id: 6, imgUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"},
            { id: 7, imgUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"},
            { id: 8, imgUrl: "https://images.unsplash.com/photo-1465101046530-73398c7f28ca?auto=format&fit=crop&w=800&q=80"},
            { id: 9, imgUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"},
            { id: 10, imgUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"},
        ],
    },
};
