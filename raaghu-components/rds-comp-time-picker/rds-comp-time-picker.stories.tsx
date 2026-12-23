import { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from 'storybook/test';
import RdsCompTimePicker from "./rds-comp-time-picker";

const meta: Meta = {
  title: "Components/Time Picker",
  component: RdsCompTimePicker,
  parameters: {
        status: { type: 'stable' },
    layout: "padded",
  },
  tags: ["autodocs", 'stable'],
  argTypes: {
    className: { control: 'text', description: 'CSS class applied to the time picker root.', table: { disable: true } },
    sx: { control: 'object', description: 'MUI system styles applied to the time picker root.', table: { disable: true } },
    ref: { control: false, description: 'React ref to the time picker root; assign it in code.' },
    id: { control: false, table: { disable: true } },
    'aria-label': { control: false, table: { disable: true } },
    value: { control: false, table: { disable: true } },
    defaultOpen: { control: false, table: { disable: true } },
    onChange: { table: { disable: true } },
    onOpen: { table: { disable: true } },
    onClose: { table: { disable: true } },
    color: {
      options: [
        "primary",
        "secondary",
        "success",
        "error",
        "warning",
        "info"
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
      control: false,
      description: "Controls whether the time picker popup is open. Pass it in code.",
      table: { disable: true },
    },
    selected: {
      control: { type: "boolean" },
      description: "Applies the selected appearance to the input",
    },
    disabled: {
      control: { type: "boolean" },
      description: "Disables the time picker",
    },
    localeText: {
      control: "object",
      description: "Overrides for the visible texts (`now`, `cancel`, `clear`, `setTime`, `placeholder`).",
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
    disabled: false,
    localeText: {
      now: "NOW",
      cancel: "Cancel",
      clear: "Clear",
      setTime: "Set Time",
      placeholder: "12:00 AM",
    },
    onChange: fn(),
    onOpen: fn(),
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('input');
    expect(el).toBeInTheDocument();
  },
};