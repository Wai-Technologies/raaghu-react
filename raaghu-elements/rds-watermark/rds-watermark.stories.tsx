import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { watermarkTokens } from "../../raaghu-react-themes/tokens/watermark-tokens";
import RdsWatermark from "./rds-watermark";
import RdsBox from "../rds-box/rds-box";
import RdsCard from "../rds-card/rds-card";
import RdsTable from "../rds-table/rds-table";
import RdsStack from "../rds-stack/rds-stack";
import { RAAGHU_LOGO_LIGHT_URL } from "../shared/constants/raaghu-logo";
import { useRaaghuLogoSrc } from "../shared/hooks/useRaaghuLogoSrc";

const DEFAULT_CONTENT = "Raaghu Design System";
const MULTI_LINE_CONTENT = `${DEFAULT_CONTENT}\nInternal Only`;
const tokenNum = (value: string): number => Number.parseFloat(value);
const DEFAULT_ROTATE = tokenNum(watermarkTokens.rotate);
const DEFAULT_FONT_SIZE = tokenNum(watermarkTokens.fontSize);
const DEFAULT_OPACITY = tokenNum(watermarkTokens.opacity);
const DEFAULT_GAP = tokenNum(watermarkTokens.gap);

const SampleSurface = () => (
  <RdsBox
    sx={{
      minHeight: "var(--rds-spacing-250)",
      height: "var(--rds-spacing-250)",
      width: "100%",
      borderRadius: "var(--rds-border-radius-md)",
      border: "var(--rds-border-width-thin) solid var(--rds-border-default)",
      backgroundColor: "var(--rds-background-surface)",
    }}
  />
);

const sampleColumns = [
  { id: "id", label: "ID", minWidth: 60 },
  { id: "document", label: "Document", minWidth: 180 },
  { id: "owner", label: "Owner", minWidth: 140 },
];

const sampleRows = [
  { id: "1", document: "Q4 Financial Forecast", owner: "A. Sharma" },
  { id: "2", document: "Enterprise Pricing Matrix", owner: "M. Chen" },
  { id: "3", document: "Security Audit Findings", owner: "J. Patel" },
  { id: "4", document: "Platform Roadmap 2027", owner: "L. Rivera" },
];

const meta: Meta<typeof RdsWatermark> = {
  title: "Elements/Watermark",
  component: RdsWatermark,
  parameters: {
    status: { type: "stable" },
    layout: "padded",
    controls: {
      include: ["content", "rotate", "fontSize", "opacity", "gap", "offset"],
    },
  },
  tags: ["autodocs", "stable"],
  args: {
    gap: [DEFAULT_GAP, DEFAULT_GAP],
    offset: [DEFAULT_GAP / 2, DEFAULT_GAP / 2],
  },
  argTypes: {
    content: {
      control: "text",
      description: "Watermark text (string or multi-line).",
    },
    image: {
      control: "text",
      description: "Image URL for the watermark mark.",
    },
    rotate: {
      control: { type: "number", min: -180, max: 180, step: 1 },
      description: "Rotation in degrees.",
    },
    gap: {
      control: "object",
      description: "Horizontal and vertical gap `[x, y]` in px.",
    },
    offset: {
      control: "object",
      description: "Offset of the first mark `[x, y]` in px.",
    },
    fontSize: {
      control: { type: "number", min: 10, max: 48, step: 1 },
      description: "Text mark font size in px.",
    },
    opacity: {
      control: { type: "number", min: 0.05, max: 1, step: 0.05 },
      description: "Overlay opacity (0–1).",
    },
    className: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    ref: { control: false, table: { disable: true } },
    font: { control: false, table: { disable: true } },
    onRemove: { control: false, table: { disable: true } },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {
  args: {
    content: DEFAULT_CONTENT,
    rotate: DEFAULT_ROTATE,
    fontSize: DEFAULT_FONT_SIZE,
    opacity: DEFAULT_OPACITY,
    gap: [90, 50],
    offset: [50, 50],
  },
  render: (args) => (
    <RdsWatermark {...args} content={args.content ?? DEFAULT_CONTENT}>
      <SampleSurface />
    </RdsWatermark>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".rds-watermark")).toBeTruthy();
    await waitFor(() => {
      expect(
        canvasElement.querySelector(".rds-watermark__overlay"),
      ).toBeTruthy();
    });
  },
};

export const MultiLineText: Story = {
  args: {
    content: MULTI_LINE_CONTENT,
    rotate: DEFAULT_ROTATE,
    fontSize: DEFAULT_FONT_SIZE,
    opacity: DEFAULT_OPACITY,
    gap: [100, 100],
    offset: [50, 50],
  },
  render: (args) => (
    <RdsWatermark {...args} content={args.content ?? MULTI_LINE_CONTENT}>
      <SampleSurface />
    </RdsWatermark>
  ),
};

export const Image: Story = {
  parameters: {
    controls: {
      include: ["image", "rotate", "gap", "opacity", "offset"],
    },
  },
  args: {
    image: RAAGHU_LOGO_LIGHT_URL,
    rotate: DEFAULT_ROTATE,
    gap: [200, 48],
    opacity: 0.4,
    offset: [100, 24],
  },
  render: (args) => {
    const themeLogoSrc = useRaaghuLogoSrc();
    const resolvedImage =
      args.image && args.image !== RAAGHU_LOGO_LIGHT_URL
        ? args.image
        : themeLogoSrc;
    return (
      <RdsWatermark
        {...args}
        image={resolvedImage || args.image}
        width={100}
        height={30}
      >
        <SampleSurface />
      </RdsWatermark>
    );
  },
};

export const CustomRotationAndGap: Story = {
  parameters: {
    controls: {
      include: ["content", "rotate", "gap", "offset", "fontSize", "opacity"],
    },
  },
  args: {
    content: DEFAULT_CONTENT,
    rotate: -35,
    gap: [40, 40],
    offset: [30, 30],
    fontSize: 18,
    opacity: 0.2,
  },
  render: (args) => (
    <RdsWatermark {...args} content={args.content ?? DEFAULT_CONTENT}>
      <SampleSurface />
    </RdsWatermark>
  ),
};

export const OverCardOrTable: Story = {
  parameters: {
    controls: {
      include: ["content", "rotate", "gap", "fontSize", "opacity", "offset"],
    },
  },
  args: {
    content: DEFAULT_CONTENT,
    rotate: DEFAULT_ROTATE,
    gap: [100, 40],
    fontSize: 15,
    opacity: DEFAULT_OPACITY,
    offset: [50, 20],
  },
  render: (args) => {
    const watermarkContent = args.content ?? DEFAULT_CONTENT;
    return (
      <RdsStack spacing={0}>
        <RdsWatermark {...args} content={watermarkContent}>
          <RdsCard
            variant="outlined"
            showTitle
            title="Executive Brief"
            sx={{
              minHeight: 120,
              "&&:hover:not(.rds-card--disabled):not(.rds-card--selected)": {
                backgroundColor: "var(--rds-background-paper)",
                boxShadow: "none",
              },
            }}
          />
        </RdsWatermark>

        <RdsWatermark {...args} content={watermarkContent}>
          <RdsBox
            sx={{
              border:
                "var(--rds-border-width-thin) solid var(--rds-border-default)",
              borderRadius: "var(--rds-border-radius-md)",
              overflow: "hidden",
            }}
          >
            <RdsTable
              rows={sampleRows}
              columns={sampleColumns}
              selectable={false}
              sx={{
                borderLeft:
                  "var(--rds-border-width-thin) solid var(--rds-border-default)",
                borderRight:
                  "var(--rds-border-width-thin) solid var(--rds-border-default)",
                "& .MuiTableCell-root": {
                  borderRight:
                    "var(--rds-border-width-thin) solid var(--rds-border-default)",
                },
                "& .MuiTableCell-root:first-of-type": {
                  borderLeft:
                    "var(--rds-border-width-thin) solid var(--rds-border-default)",
                },
                "& .rds-table__row:hover, & .MuiTableRow-root:hover": {
                  backgroundColor: "transparent",
                },
              }}
            />
          </RdsBox>
        </RdsWatermark>
      </RdsStack>
    );
  },
};
