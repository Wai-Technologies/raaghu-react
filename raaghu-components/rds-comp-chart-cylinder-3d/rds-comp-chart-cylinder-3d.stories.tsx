import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ChartOptions } from "chart.js";
import RdsBox from "../../raaghu-elements/rds-box/rds-box";
import RdsCompCylinder3dChart from "./rds-comp-chart-cylinder-3d";
import "./rds-comp-chart-cylinder-3d.scss";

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

const COVID_CASES = [
  95321, 169339, 121105, 136046, 106800, 58041, 26766, 14291, 7065, 3283,
] as const;

/** Highcharts default `colorByPoint` palette (via RDS cylinder tokens). */
const CYLINDER_COLORS = [
  "var(--rds-comp-chart-cylinder-3d-color-1)",
  "var(--rds-comp-chart-cylinder-3d-color-2)",
  "var(--rds-comp-chart-cylinder-3d-color-3)",
  "var(--rds-comp-chart-cylinder-3d-color-4)",
  "var(--rds-comp-chart-cylinder-3d-color-5)",
  "var(--rds-comp-chart-cylinder-3d-color-6)",
  "var(--rds-comp-chart-cylinder-3d-color-7)",
  "var(--rds-comp-chart-cylinder-3d-color-8)",
  "var(--rds-comp-chart-cylinder-3d-color-9)",
  "var(--rds-comp-chart-cylinder-3d-color-10)",
];

/** Built outside story `args` so CSF indexing stays serializable. */
const covidCylinderOptions: ChartOptions<"bar"> = {
  responsive: true,
  maintainAspectRatio: false,
  layout: {
    // Equal L/R + balanced T/B so the 3D scene sits centered in the plot.
    padding: { top: 20, right: 44, bottom: 44, left: 44 },
  },
  plugins: {
    legend: { display: false },
    title: {
      display: true,
      align: "center",
      text: "Number of confirmed COVID-19",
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
          return `Cases: ${value.toLocaleString()}`;
        },
      },
    },
  },
  // Prefer nearest point so remapped cylinder hit-boxes work with the plugin.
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

const meta = {
  title: "Components/Charts/3D Cylinder Chart",
  component: RdsCompCylinder3dChart,
  parameters: {
    status: { type: "stable" },
    // Center in the canvas (L/R + up/down) without forcing a fixed px width.
    layout: "centered",
    docs: {
      description: {
        component:
          "3D cylinder column chart matching the [Highcharts 3D cylinder demo](https://www.highcharts.com/demo/highcharts/cylinder) (`options3d`: alpha 15, beta 15, depth 50, viewDistance 25). White surface, colorByPoint columns, perspective floor/walls. Import from `@waiin/raaghu-react/charts`.",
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
      description: "Highcharts-compatible 3D view (alpha, beta, depth, viewDistance).",
    },
    height: {
      control: "text",
      description: "Plot height (CSS length or number of px).",
    },
    ariaLabel: {
      control: "text",
      description: "Accessible label for the chart.",
    },
    description: {
      control: "text",
      description: "Optional visible summary below the chart.",
    },
    width: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    plugins: { control: false, table: { disable: true } },
    ref: { control: false, table: { disable: true } },
    labels: { control: false, table: { disable: true } },
    dataSets: { control: false, table: { disable: true } },
    chartLabel: { control: false, table: { disable: true } },
  },
} satisfies Meta<typeof RdsCompCylinder3dChart>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Highcharts cylinder demo (COVID by age) — sidebar label is Default only. */
export const Default: Story = {
  render: (args) => (
    <RdsBox
      className="rds-comp-chart-cylinder-3d-story"
      display="flex"
      flexDirection="column"
      alignItems="stretch"
      justifyContent="center"
      minWidth={0}
      // Never wider than the viewport (fixes mobile clip) — still capped at 800.
      sx={{
        width: "min(calc(100vw - var(--rds-spacing-xl-px)), var(--rds-breakpoint-800))",
        maxWidth: "100%",
        marginInline: "auto",
        boxSizing: "border-box",
      }}
    >
      <RdsCompCylinder3dChart {...args} options={covidCylinderOptions} />
    </RdsBox>
  ),
  args: {
    id: "cylinder-3d-default",
    ariaLabel: "Number of confirmed COVID-19 cases by age group",
    height: "var(--rds-comp-chart-cylinder-3d-height)",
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
          label: "Cases",
          data: [...COVID_CASES],
          backgroundColor: CYLINDER_COLORS,
          borderWidth: 0,
          barPercentage: 0.38,
          categoryPercentage: 0.62,
          maxBarThickness: 24,
        },
      ],
    },
  },
};
