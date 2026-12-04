import type { ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import RdsComp3DPyramidChart from "./rds-comp-chart-3d-pyramid";

/** Story args: the component props, with the 3D settings as separate controls instead of one `options` object. */
type PyramidStoryArgs = ComponentProps<typeof RdsComp3DPyramidChart> & {
  /** Tilt of the pyramid, in degrees. */
  alpha?: number;
  /** What names the pyramid shows: a list above it, or labels on the slices. */
  labelMode?: "list" | "chart";
};

const meta = {
  title: "Components/Charts/3D Pyramid Chart",
  component: RdsComp3DPyramidChart,
  parameters: {
    layout: "padded",
    docs: {
      story: {
        height: "var(--rds-comp-chart-3d-pyramid-docs-frame-height)",
      },
      extractArgTypes: () => ({
        id: { type: { name: "string", required: true } },
        title: { type: { name: "string" } },
        alpha: { type: { name: "number" } },
        labelMode: { type: { name: "enum", value: ["list", "chart"] } },
        size: { type: { name: "enum", value: ["small", "medium", "large"] } },
      }),
      description: {
        component:
          "The **3D Pyramid Chart** stacks proportional slices into a tilted pyramid using **Three.js** (through React Three Fiber), like the Highcharts `pyramid3d` chart. The first value is the bottom slice, and each slice is as tall as its share of the total. It takes the same `data`, `ariaLabel` and `description` props as the 2D charts, and the 3D look is set with the Viewing angle and Size controls (the viewing angle is passed to `options`). The Labels control chooses a list of names above the chart or names and values on the slices (`legend` and `sliceLabels`), and `formatValue` formats the numbers. Slice colours come from the `--rds-chart-series-*` tokens, so the chart follows light and dark mode. The pyramid grows in on mount (skipped when the user prefers reduced motion), and hovering a slice shows a tooltip beside it. The chart data is also exposed to screen readers as a hidden table. Import it from `@waiin/raaghu-react/charts-3d`, which needs `three` and `@react-three/fiber` installed.",
      },
    },
  },
  tags: ["autodocs"],
  args: {
    alpha: 10,
    size: "medium",
  },
  render: ({ alpha, labelMode, ...props }) => (
    <RdsComp3DPyramidChart
      {...props}
      legend={labelMode === "list"}
      sliceLabels={labelMode === "chart"}
      options={{ alpha }}
    />
  ),
  argTypes: {
    id: {
      name: "id",
      control: "text",
      description: "Id of the chart. Required.",
    },
    title: {
      name: "title",
      control: "text",
      description: "Title shown above the chart.",
    },
    alpha: {
      name: "viewing angle",
      control: { type: "number", min: 0, max: 90, step: 1 },
      description: "How far the pyramid tilts towards you, in degrees. 0 is side-on and 90 is from above. Default 10.",
      table: { defaultValue: { summary: "10" } },
    },
    labelMode: {
      name: "labels",
      options: ["list", "chart"],
      control: {
        type: "select",
        labels: { list: "Labels in list", chart: "Labels on chart" },
      },
      description:
        "Names for the slices: a list above the chart, or names and values on the slices. Nothing is chosen by default, so only the title and the pyramid show until you pick an option.",
    },
    size: {
      name: "size",
      options: ["small", "medium", "large"],
      control: {
        type: "select",
        labels: { small: "Small", medium: "Medium", large: "Large" },
      },
      description: "Chart height: Small, Medium or Large. Each uses its height design token. Default Medium.",
      table: { defaultValue: { summary: "medium" } },
    },
    data: {
      control: false,
      table: { disable: true },
    },
    options: {
      control: false,
      table: { disable: true },
    },
    formatValue: {
      control: false,
      table: { disable: true },
    },
    height: {
      control: false,
      table: { disable: true },
    },
    width: {
      control: false,
      table: { disable: true },
    },
    ariaLabel: {
      control: false,
      table: { disable: true },
    },
    description: {
      control: false,
      table: { disable: true },
    },
    subtitle: {
      control: false,
      table: { disable: true },
    },
    legend: {
      control: false,
      table: { disable: true },
    },
    sliceLabels: {
      control: false,
      table: { disable: true },
    },
    className: {
      control: false,
      table: { disable: true },
    },
    sx: {
      control: false,
      table: { disable: true },
    },
    ref: {
      control: false,
      description: "React ref to the root element; assign it in code.",
    },
  },
} satisfies Meta<PyramidStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A sales funnel, first stage at the bottom. The same data as the Highcharts `pyramid3d` demo. */
const funnelData = {
  labels: ["Website visits", "Downloads", "Requested price list", "Invoice sent", "Finalized"],
  datasets: [
    {
      label: "Unique users",
      data: [15654, 4064, 1987, 976, 846],
      backgroundColor: [
        "var(--rds-chart-series-2)",
        "var(--rds-chart-series-6)",
        "var(--rds-chart-series-4)",
        "var(--rds-chart-series-5)",
        "var(--rds-chart-series-1)",
      ],
    },
  ],
};

/** Title and pyramid only: the Labels control starts unset, so no names show until an option is chosen. First story, so the docs page opens on it. */
export const Default: Story = {
  args: {
    id: "chart-3d-pyramid",
    data: funnelData,
    title: "3D Pyramid Chart",
    ariaLabel: "3D Pyramid Chart",
  },
  play: async ({ canvasElement }) => {
    const chart = canvasElement.querySelector('[role="img"]');
    await expect(chart).toHaveAttribute("aria-label", "3D Pyramid Chart");
    await expect(canvasElement.querySelectorAll(".rds-comp-chart-3d-pyramid__slice-label").length).toBe(0);
    await expect(canvasElement.querySelectorAll(".rds-comp-chart-3d-pyramid__legend-item").length).toBe(0);
  },
};

/** A list of names above the chart instead of labels on the slices. */
export const LabelsInList: Story = {
  args: {
    id: "chart-3d-pyramid-legend",
    data: funnelData,
    title: "3D Pyramid Chart",
    labelMode: "list",
  },
  play: async ({ canvasElement }) => {
    const items = canvasElement.querySelectorAll(".rds-comp-chart-3d-pyramid__legend-item");
    await expect(items.length).toBe(funnelData.labels.length);
    await expect(items[0]?.textContent).toBe("Website visits");
  },
};

/** Looking down on the pyramid more, so the base ellipse opens up. */
export const Tilted: Story = {
  args: {
    id: "chart-3d-pyramid-tilted",
    data: funnelData,
    title: "3D Pyramid Chart",
    labelMode: "chart",
    alpha: 35,
  },
};

/** Looking at the pyramid side-on. */
export const SideOn: Story = {
  args: {
    id: "chart-3d-pyramid-side-on",
    data: funnelData,
    title: "3D Pyramid Chart",
    labelMode: "chart",
    alpha: 0,
  },
};

export const Small: Story = {
  args: {
    id: "chart-3d-pyramid-small",
    data: funnelData,
    title: "3D Pyramid Chart",
    labelMode: "list",
    size: "small",
  },
};

export const Medium: Story = {
  args: {
    id: "chart-3d-pyramid-medium",
    data: funnelData,
    title: "3D Pyramid Chart",
    labelMode: "list",
    size: "medium",
  },
};

export const Large: Story = {
  args: {
    id: "chart-3d-pyramid-large",
    data: funnelData,
    title: "3D Pyramid Chart",
    labelMode: "chart",
    size: "large",
  },
};

/** Labels on the chart at the Small size, where the names use the smaller phone text. */
export const LabelsOnChartSmall: Story = {
  args: {
    id: "chart-3d-pyramid-labels-small",
    data: funnelData,
    title: "3D Pyramid Chart",
    labelMode: "chart",
    size: "small",
  },
};

/** Values shown as currency through `formatValue`. */
export const CustomValueFormat: Story = {
  args: {
    id: "chart-3d-pyramid-format",
    data: {
      labels: ["Leads", "Qualified", "Proposals", "Won"],
      datasets: [{ label: "Pipeline", data: [120000, 64000, 31000, 18000] }],
    },
    title: "Sales pipeline",
    labelMode: "chart",
    formatValue: (value: number) => `$${(value / 1000).toFixed(0)}k`,
  },
  play: async ({ canvasElement }) => {
    const labels = canvasElement.querySelectorAll(".rds-comp-chart-3d-pyramid__slice-label");
    await expect(labels[0]?.textContent).toBe("Leads ($120k)");
  },
};

export const EmptyData: Story = {
  args: {
    id: "chart-3d-pyramid-empty",
    data: { labels: [], datasets: [{ label: "Unique users", data: [] }] },
    title: "3D Pyramid Chart",
    ariaLabel: "3D pyramid chart with no data",
  },
};
