import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ChartOptions } from "chart.js";
import RdsBox from "../../raaghu-elements/rds-box/rds-box";
import { CHART_SERIES_VARS } from "../chart-shared/chart-utils";
import RdsCompCylinder3dChart, { type RdsCompCylinder3dChartProps } from "./rds-comp-chart-cylinder-3d";
import "./rds-comp-chart-cylinder-3d.scss";

type StoryArgs = RdsCompCylinder3dChartProps & { showLegend?: boolean };

const AGE_GROUPS = [
  "0-9",
  "10-19",
  "20-29",
  "30-39",
  "40-49",
  "50-59",
  "60-69",
  "70-79",
  "80-89",
  "90+",
] as const;

const REPORTED_CASES_BY_AGE = [
  93000, 164000, 112000, 124000, 91000, 37000, 22000, 12000, 7000, 3000,
] as const;

const STORY_CHART_HEIGHT = 452;
const STORY_LAYOUT_PADDING = { top: 72, right: 44, bottom: 44, left: 44 } as const;

const reportedCylinderOptions: ChartOptions<"bar"> = {
  responsive: true,
  maintainAspectRatio: false,
  layout: {
    padding: { ...STORY_LAYOUT_PADDING },
  },
  plugins: {
    legend: { display: false },
    title: {
      display: true,
      align: "center",
      text: "Reported cases by age group",
      color: "var(--rds-text-primary)",
      font: {
        size: 18,
        weight: "bold",
        family: "var(--rds-font-family-base)",
      },
      padding: { top: 6, bottom: 4 },
    },
    subtitle: {
      display: true,
      align: "center",
      text: "Sample data for Storybook",
      color: "var(--rds-text-secondary)",
      font: {
        size: 12,
        family: "var(--rds-font-family-base)",
      },
      padding: { top: 0, bottom: 12 },
    },
    tooltip: {
      enabled: true,
      intersect: true,
      mode: "nearest",
      callbacks: {
        title: (items) => {
          const label = items[0]?.label ?? "";
          return label ? `Age: ${label}` : "";
        },
        label: (item) => {
          const value = item.parsed.y;
          if (value == null) return "";
          return `Reported: ${value.toLocaleString()}`;
        },
      },
    },
  },
  interaction: {
    mode: "nearest",
    intersect: true,
    axis: "xy",
  },
  scales: {
    x: {
      title: {
        display: true,
        text: "Age groups",
        color: "var(--rds-text-secondary)",
        padding: { top: 6 },
      },
      ticks: { display: false },
      grid: { display: false },
      border: { display: false },
    },
    y: {
      beginAtZero: true,
      max: 200000,
      title: {
        display: true,
        text: "Reported cases",
        color: "var(--rds-text-secondary)",
      },
      ticks: {
        color: "var(--rds-text-secondary)",
        stepSize: 50000,
        callback: (value) => {
          const n = typeof value === "string" ? Number(value) : value;
          if (!Number.isFinite(n)) return value;
          if (n === 0) return "0";
          if (Math.abs(n) >= 1000) return `${n / 1000}k`;
          return String(n);
        },
      },
      grid: { display: false },
      border: { display: false },
    },
  },
};

const meta: Meta<StoryArgs> = {
  title: "Components/Charts/3D Cylinder Chart",
  component: RdsCompCylinder3dChart,
  parameters: {
    status: { type: "stable" },
    layout: "centered",
    docs: {
      description: {
        component:
          "3D cylinder column chart with perspective floor/walls and shaded cylinders. Configure the view with `options3d` (`alpha`, `beta`, `depth`, `viewDistance`). Import from `@waiin/raaghu-react/charts`.",
      },
    },
  },
  tags: ["autodocs", "stable"],
  argTypes: {
    data: {
      control: "object",
      description: "Chart.js data containing labels and datasets.",
    },
    options: {
      control: false,
      description: "Chart.js configuration options (set in code; may include callbacks).",
    },
    options3d: {
      control: "object",
      description: "3D view (alpha, beta, depth, viewDistance).",
    },
    showLegend: {
      control: "boolean",
      description: "Story-only control that toggles `options.plugins.legend.display`.",
    },
    description: {
      control: "text",
      description: "Optional visible summary below the chart.",
    },
    height: { control: false, table: { disable: true } },
    ariaLabel: { control: false, table: { disable: true } },
    width: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    plugins: { control: false, table: { disable: true } },
    ref: { control: false, table: { disable: true } },
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: ({ showLegend = false, ...args }) => (
    <RdsBox
      className="rds-comp-chart-cylinder-3d-story"
      display="flex"
      flexDirection="column"
      alignItems="stretch"
      justifyContent="center"
      minWidth={0}
    >
      <RdsCompCylinder3dChart
        {...args}
        options={{
          ...reportedCylinderOptions,
          plugins: { ...reportedCylinderOptions.plugins, legend: { display: showLegend } },
        }}
      />
    </RdsBox>
  ),
  args: {
    id: "cylinder-3d-default",
    ariaLabel: "Reported cases by age group",
    height: STORY_CHART_HEIGHT,
    showLegend: false,
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
    options3d: {
      enabled: true,
      alpha: 15,
      beta: 15,
      depth: 50,
      viewDistance: 25,
    },
    data: {
      labels: [...AGE_GROUPS],
      datasets: [
        {
          label: "Reported cases",
          data: [...REPORTED_CASES_BY_AGE],
          backgroundColor: [...CHART_SERIES_VARS.slice(0, AGE_GROUPS.length)],
          borderWidth: 0,
          barPercentage: 0.38,
          categoryPercentage: 0.62,
          maxBarThickness: 24,
        },
      ],
    },
  },
};
