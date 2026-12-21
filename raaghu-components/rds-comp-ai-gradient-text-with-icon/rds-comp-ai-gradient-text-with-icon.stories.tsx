import React from "react";
import { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from 'storybook/test';
import RdsCompAiGradientTextWithIcon from "./rds-comp-ai-gradient-text-with-icon";
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import PsychologyIcon from '@mui/icons-material/Psychology';
 
const meta: Meta = {
    title: "Components/AI ChatBox/Gradient Text With Icon",
    component: RdsCompAiGradientTextWithIcon,
    argTypes: {
        className: { control: "text", description: "CSS class applied to the component container.", table: { disable: true } },
        sx: { control: "object", description: "MUI system styles applied to the component container.", table: { disable: true } },
        icon: {
            control: { type: "select" },
            options: ["Logo and sparkle", "Logo", "Sparkle", "Psychology", "None"],
            mapping: {
                "Logo and sparkle": (
                    <>
                        <img src="https://raaghustorageaccount.blob.core.windows.net/raaghu-blob/raaghu_icon.png" className="rds-gradient-text-with-icon__logo" alt="" />
                        <AutoAwesomeIcon className="pundit-icon" />
                    </>
                ),
                Logo: <img src="https://raaghustorageaccount.blob.core.windows.net/raaghu-blob/raaghu_icon.png" className="rds-gradient-text-with-icon__logo" alt="" />,
                Sparkle: <AutoAwesomeIcon className="pundit-icon" />,
                Psychology: <PsychologyIcon className="pundit-icon" />,
                None: null,
            },
            description: "Icon rendered before the title.",
        },
        ref: { control: false, description: "React ref to the component container; assign it in code." },
    },
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
    },
    tags: ['autodocs', 'stable'],
} satisfies Meta<typeof RdsCompAiGradientTextWithIcon>;


export default meta;
type Story = StoryObj<typeof RdsCompAiGradientTextWithIcon>;

export const Default: Story = {
    args: {
        icon: "Logo and sparkle",
        title: "AI Pundit is creating some magic for you",
    },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.firstChild).toBeTruthy();
    },
}