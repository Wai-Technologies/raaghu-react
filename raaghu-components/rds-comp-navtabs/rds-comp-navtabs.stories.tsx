import RdsCompNavtabs from "./rds-comp-navtabs";
import { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from 'storybook/test';


const meta: Meta = {
    title: 'Components/Navtabs',
    component: RdsCompNavtabs,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs:{
            description: {
  component: `The **Navtabs** component offers a versatile and accessible tab navigation system for your application. The \`items\` prop accepts an array of tab objects, each containing properties such as \`label\` (the visible tab text), \`tablink\` (the target anchor link), \`ariacontrols\` (for accessibility support), and \`id\` (a unique identifier). Additional optional properties include \`icon\` (to display an icon alongside the label), \`subText\` (supplementary descriptive text), \`disabled\` (to disable individual tabs), \`count\` (for badges or numeric indicators), and \`colorVariant\` (to customize badge colors). This component supports multiple layouts and styles, allowing you to create horizontal or vertical tab sets with customizable appearance, making it suitable for rich, user-friendly navigation interfaces.`
}

        }
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        className: { control: 'text', description: 'CSS class applied to the navigation tabs root.' },
        sx: { control: 'object', description: 'MUI system styles applied to the navigation tabs root.' },
        ref: { control: false, description: 'React ref to the navigation tabs root; assign it in code.' },
        layout: {
            options: [
                "Horizontal",
                "Vertical"  
            ],
            control: { type: "select" },
        },
        variant: {
            options: [
                "Bottom Select",
                "Top Select",
                "Bottom Select Alt",
                "Top Select Alt",
                "Background Filled",
                "Pill",
                "Select Tabs",
                "Vertical -Alt Right Line",
                "Vertical -Alt Left Line",
                "Vertical -Left Line",
                "Vertical -Right Line",
                "Vertical -Left Filled",
                "Vertical -Pointer", 
                "Vertical -Flap" 
            ],
            control: { type: "select" },
        },

    },
} satisfies Meta<typeof RdsCompNavtabs>;

export default meta;
type Story = StoryObj<typeof RdsCompNavtabs>;



export const Default: Story = {
    args: {
        items: [
            { label: "Active", tablink: "#nav-home", ariacontrols: "nav-home", subText: "Active subtext", id: "active", panel: "Home panel content" },
            { label: "Link", tablink: "#nav-profile", ariacontrols: "nav-profile", id: "home", panel: "Profile panel content" },
            { label: "Link", tablink: "#nav-contact", ariacontrols: "nav-contact", subText: "Home subtext", id: "about", panel: "Contact panel content" },
            { label: "Disabled", tablink: "#nav-deabled", disabled: true, subText: "Disble subtext", id: "disabled" },
        ],
        defaultValue: "active",
        variant: "Bottom Select",
        justified: false,
        layout: "Horizontal"
    },
    play: async ({ canvas }) => {
        const tab = await canvas.findByText('Active');
        await expect(tab).toBeInTheDocument();
    },
} satisfies Story;
Default.parameters = { controls: { include: ['items', 'justified', 'variant', 'className', 'sx', 'ref'] } };

