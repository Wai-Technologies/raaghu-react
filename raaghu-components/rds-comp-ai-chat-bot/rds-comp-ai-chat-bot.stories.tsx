import React, { useState } from "react";
import RdsCompAiChatBot from "./rds-comp-ai-chat-bot";
import { Message } from "./rds-comp-ai-chat-bot";
import { StoryObj, Meta } from "@storybook/react-vite";
import { expect, fn } from 'storybook/test';

const meta: Meta = {
  title: "Components/AI ChatBox/AI Chat Bot",
  component: RdsCompAiChatBot,
  parameters: {
        status: { type: 'stable' },
    docs:{
    }
  },
  tags: ["autodocs", 'stable'],
  argTypes: {
    title: { control: "text", description: "Title shown in the chat header." },
    className: { control: "text", description: "CSS class applied to the chat container.", table: { disable: true } },
    sx: { control: "object", description: "MUI system styles applied to the chat container.", table: { disable: true } },
    ref: { control: false, description: "React ref to the chat container; assign it in code." },
    slotProps: { control: "object", description: "Props passed to inner slots; `typingSection` reaches the prompt input.", table: { disable: true } },
  },
} satisfies Meta<typeof RdsCompAiChatBot>;

export default meta;

type Story = StoryObj<typeof RdsCompAiChatBot>;

export const Default: Story = {
  render: (args) => {
    const [messages, setMessages] = useState<Message[]>([]);
    return (
      <RdsCompAiChatBot
        {...args}
        messages={messages}
        onSend={(message) => setMessages((prev) => [...prev, message])}
      />
    );
  },
  args: {
    assistantAvatar: "https://raaghustorageaccount.blob.core.windows.net/raaghu-blob/raaghu_icon.png",
    userAvatar: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSJxA5cTf-5dh5Eusm0puHbvAhOrCRPtckzjA&usqp=CAU",
    placeholder: "Ask a followup",
    slotProps: {
      typingSection: {
        onNewProjectClick: fn(),
        onImportFromFigmaClick: fn(),
        autocompleteOptions: [{ label: "Raaghu", value: 1 }],
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.firstChild).toBeTruthy();
  },
} satisfies Story;