import { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from 'storybook/test';
import RdsCompTimePicker from "./rds-comp-time-picker";

const meta: Meta = {
  title: "Components/Time Picker",
  component: RdsCompTimePicker,
  parameters: {
        status: { type: 'stable' },
    layout: "padded",
    controls: {
    exclude: ['onChange', 'value', 'defaultOpen'],
    },
  },
  tags: ["autodocs", 'stable'],
  argTypes: {
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
    onOpen: { table: { disable: true } },
    onClose: { table: { disable: true } },
    color: {
      options: [
        "primary",
        "secondary",
        "success",
        "error",
        "warning"
      ],
      control: { type: "select" },
      defaultValue: "primary",
      description: "Color variant of the time picker",
    },
    variant: {
      options: ["default", "compact"],
      control: { type: "select" },
      defaultValue: "default",
      description: "Layout variant of the time picker",
    },
    open: {
      control: { type: "boolean" },
      description: "Controls whether the time picker popup is open",
    },
    selected: {
      control: { type: "boolean" },
      description: "Applies the selected appearance to the input",
    },
  },
} satisfies Meta<typeof RdsCompTimePicker>;

export default meta;
type Story = StoryObj<typeof RdsCompTimePicker>;

export const Default: Story = {
  args: {
    color: "primary",
    variant: "default",
    selected: false,
  },
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('input');
    expect(el).toBeInTheDocument();
  },
};