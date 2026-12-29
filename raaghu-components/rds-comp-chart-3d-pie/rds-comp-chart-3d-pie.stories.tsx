import type { ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import RdsComp3DPieChart from "./rds-comp-chart-3d-pie";

/** Story args: the component props, with the 3D settings as separate controls instead of one `options` object. */
type PieStoryArgs = ComponentProps<typeof RdsComp3DPieChart> & {
  /** Thickness of the pie, in scene units. */
  depth?: number;
  /** Tilt of the pie, in degrees. */
  alpha?: number;
  /** Index of the slice to pull out. -1 for none. */
  slicedIndex?: number;
  /** What names the pie shows: a colour list above it, or labels on the slices. */
  labelMode?: "list" | "chart";
};

const meta = {
  title: "Components/Charts/3D Pie Chart",
  component: RdsComp3DPieChart,
  parameters: {
    layout: "padded",
    docs: {
      story: {
        height: "var(--rds-comp-chart-3d-pie-docs-frame-height)",
      },
      extractArgTypes: () => ({
        id: { type: { name: "string", required: true } },
        title: { type: { name: "string" } },
        depth: { type: { name: "number" } },
        alpha: { type: { name: "number" } },
        slicedIndex: { type: { name: "number" } },
        labelMode: { type: { name: "enum", value: ["list", "chart"] } },
        size: { type: { name: "enum", value: ["small", "medium", "large"] } },
      }),
      description: {
        component:
          "The **3D Pie Chart** draws proportional slices as an extruded, tilted pie using **Three.js** (through React Three Fiber). It takes the same `data`, `ariaLabel` and `description` props as the 2D charts, and the 3D look is set with the Thickness, Viewing angle, Pulled-out slice and Size controls (Size is Small, Medium or Large; thickness, viewing angle and the pulled-out slice are passed to `options`). The Labels control chooses a colour list above the chart or names on the slices (`legend` and `sliceLabels`). Slice colours come from the `--rds-chart-series-*` tokens, so the chart follows light and dark mode. The pie spins in on mount (skipped when the user prefers reduced motion). The chart data is also exposed to screen readers as a hidden table. Import it from `@waiin/raaghu-react/charts-3d`, which needs `three` and `@react-three/fiber` installed.",
      },
    },
  },
  tags: ["autodocs"],
  args: {
    depth: 0.3,
    alpha: 45,
    slicedIndex: -1,
    labelMode: "list",
    size: "medium",
  },
  render: ({ depth, alpha, slicedIndex, labelMode, ...props }) => (
    <RdsComp3DPieChart
      {...props}
      legend={labelMode !== "chart"}
      sliceLabels={labelMode === "chart"}
      options={{
        depth,
        alpha,
        sliced: slicedIndex !== undefined && slicedIndex >= 0 ? [slicedIndex] : [],
      }}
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
    depth: {
      name: "thickness",
      control: { type: "number", min: 0, max: 1, step: 0.05 },
      description: "How thick the pie is. 0 is flat. Default 0.3.",
      table: { defaultValue: { summary: "0.3" } },
    },
    alpha: {
      name: "viewing angle",
      control: { type: "number", min: 0, max: 90, step: 1 },
      description: "How far the pie tilts, in degrees. 0 is flat and 90 is edge-on. Default 45.",
      table: { defaultValue: { summary: "45" } },
    },
    slicedIndex: {
      name: "pulled-out slice",
      control: { type: "number", min: -1, step: 1 },
      description: "Which slice sits slightly outside the pie. 0 is the first slice. -1 keeps every slice in the pie.",
      table: { defaultValue: { summary: "-1" } },
    },
    labelMode: {
      name: "labels",
      options: ["list", "chart"],
      control: {
        type: "select",
        labels: { list: "Colour list", chart: "Labels on chart" },
      },
      description:
        "Names for the slices: a colour list above the chart, or labels on the slices. Default colour list.",
      table: { defaultValue: { summary: "list" } },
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
} satisfies Meta<PieStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Slice values labelled by the colour of each series token:
 * series-1 Red, series-2 Blue, series-3 Yellow, series-4 Green, series-5 Orange, series-6 Purple.
 */
const colorData = {
  labels: ["Red", "Blue", "Yellow", "Green", "Orange", "Purple"],
  datasets: [
    {
      label: "Share",
      data: [23, 18, 12, 9, 8, 30],
      backgroundColor: [
        "var(--rds-chart-series-1)",
        "var(--rds-chart-series-2)",
        "var(--rds-chart-series-3)",
        "var(--rds-chart-series-4)",
        "var(--rds-chart-series-5)",
        "var(--rds-chart-series-6)",
      ],
    },
  ],
};

/** Title, colour legend and the Yellow slice pulled out. First story, so the docs page opens on it. */
export const Default: Story = {
  args: {
    id: "chart-3d-pie",
    data: colorData,
    title: "3D Pie Chart",
    ariaLabel: "3D Pie Chart",
    depth: 0.25,
    alpha: 45,
    slicedIndex: 2,
  },
  play: async ({ canvasElement }) => {
    const chart = canvasElement.querySelector('[role="img"]');
    await expect(chart).toHaveAttribute("aria-label", "3D Pie Chart");
  },
};

export const Thick: Story = {
  args: {
    id: "chart-3d-pie-thick",
    data: colorData,
    title: "3D Pie Chart",
    depth: 0.6,
    alpha: 55,
  },
};

export const Flat: Story = {
  args: {
    id: "chart-3d-pie-flat",
    data: colorData,
    title: "3D Pie Chart",
    depth: 0.1,
    alpha: 20,
  },
};

export const Small: Story = {
  args: {
    id: "chart-3d-pie-small",
    data: colorData,
    title: "3D Pie Chart",
    size: "small",
  },
};

export const Medium: Story = {
  args: {
    id: "chart-3d-pie-medium",
    data: colorData,
    title: "3D Pie Chart",
    size: "medium",
  },
};

export const Large: Story = {
  args: {
    id: "chart-3d-pie-large",
    data: colorData,
    title: "3D Pie Chart",
    size: "large",
  },
};

/**
 * Each slice's name is drawn on the chart, on a leader line from the slice, instead of the colour list.
 * The play function checks that all six names are rendered, in slice order.
 */
export const LabelsOnChart: Story = {
  args: {
    id: "chart-3d-pie-labels",
    data: colorData,
    title: "3D Pie Chart",
    labelMode: "chart",
  },
  parameters: { viewport: { defaultViewport: "mobile1" } },
  play: async ({ canvasElement }) => {
    const labels = canvasElement.querySelectorAll(".rds-comp-chart-3d-pie__slice-label");
    await expect(labels.length).toBe(colorData.labels.length);
    await expect(labels[0]?.textContent).toBe("Red: 23.0%");
    await expect(labels[5]?.textContent).toContain("Purple");
  },
};

/** Labels on the chart at the Small size, where the names use the smaller phone text. */
export const LabelsOnChartSmall: Story = {
  args: {
    id: "chart-3d-pie-labels-small",
    data: colorData,
    title: "3D Pie Chart",
    labelMode: "chart",
    size: "small",
  },
  parameters: { viewport: { defaultViewport: "mobile1" } },
  play: async ({ canvasElement }) => {
    const labels = canvasElement.querySelectorAll(".rds-comp-chart-3d-pie__slice-label");
    await expect(labels.length).toBe(colorData.labels.length);
    await expect(labels[0]?.textContent).toMatch(/^[^:]+:\s*\d+\.\d%$/);
  },
};

/** Labels on the chart at the Large size, with the Yellow slice pulled out so its label follows it. */
export const LabelsOnChartLarge: Story = {
  args: {
    id: "chart-3d-pie-labels-large",
    data: colorData,
    title: "3D Pie Chart",
    labelMode: "chart",
    size: "large",
    slicedIndex: 2,
  },
  parameters: { viewport: { defaultViewport: "mobile1" } },
  play: async ({ canvasElement }) => {
    const labels = [
      ...canvasElement.querySelectorAll<HTMLElement>(".rds-comp-chart-3d-pie__slice-label"),
    ];
    await expect(labels.length).toBe(colorData.labels.length);
    const right = labels.filter((node) => node.style.transform.includes("translate(0, -50%)"));
    const left = labels.filter((node) => node.style.transform.includes("translate(-100%, -50%)"));
    const expectSideGaps = async (group: HTMLElement[]) => {
      const sorted = [...group].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      for (let i = 1; i < sorted.length; i += 1) {
        const prev = sorted[i - 1].getBoundingClientRect();
        const next = sorted[i].getBoundingClientRect();
        await expect(next.top - prev.bottom).toBeGreaterThanOrEqual(17);
      }
    };
    await expectSideGaps(right);
    await expectSideGaps(left);
  },
};

export const EmptyData: Story = {
  args: {
    id: "chart-3d-pie-empty",
    data: { labels: [], datasets: [{ label: "Share", data: [] }] },
    title: "3D Pie Chart",
    ariaLabel: "3D pie chart with no data",
  },
};
