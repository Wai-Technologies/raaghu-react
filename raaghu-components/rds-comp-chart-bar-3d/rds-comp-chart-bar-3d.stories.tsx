import type { Meta, StoryObj } from "@storybook/react-vite";
import { HistoricWorldPopulation, historicPlugins } from "../rds-comp-chart-bar/rds-comp-chart-bar.stories";
import RdsCompBar3dChart, { type RdsCompBar3dChartProps } from "./rds-comp-chart-bar-3d";

type StoryArgs = RdsCompBar3dChartProps & { showLegend?: boolean };

const meta: Meta<StoryArgs> = {
  title: "Components/Charts/3D Bar Chart",
  component: RdsCompBar3dChart,
  parameters: {
    status: { type: "stable" },
    layout: "padded",
    docs: {
      description: {
        component:
          "3D version of the Bar Chart. It takes the same `data` and `options` and draws each bar with depth. Configure the look with `options3d` (`enabled`, `depth`, `alpha`) and the spacing with `options.datasets.bar.categoryPercentage` and `barPercentage`. Import from `@waiin/raaghu-react/charts`.",
      },
    },
  },
  tags: ["autodocs", "stable"],
  argTypes: {
    data: { control: "object", description: "Chart data containing labels and datasets." },
    options: { control: "object", description: "Chart.js configuration options." },
    options3d: { control: "object", description: "3D look of the bars (enabled, depth, alpha)." },
    showLegend: {
      control: "boolean",
      description: "Story-only control that toggles `options.plugins.legend.display`.",
    },
    description: { control: "text", description: "Optional visible summary below the chart." },
    labels: { control: false, table: { disable: true } },
    dataSets: { control: false, table: { disable: true } },
    chartLabel: { control: false, table: { disable: true } },
    plugins: { control: false, table: { disable: true } },
    layout: { control: false, table: { disable: true } },
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: HistoricWorldPopulation.parameters,
  play: HistoricWorldPopulation.play,
  render: ({ showLegend = true, options, ...args }) => (
    <RdsCompBar3dChart
      {...args}
      options={{
        ...options,
        plugins: {
          ...options.plugins,
          legend: {
            ...options.plugins?.legend,
            display: showLegend && options.plugins?.legend?.display !== false,
          },
        },
      }}
      plugins={historicPlugins}
    />
  ),
  args: {
    ...(HistoricWorldPopulation.args as RdsCompBar3dChartProps),
    id: "bar-3d-default",
    showLegend: true,
    ariaLabel: "Historic World Population by Region",
    options3d: { enabled: true, depth: 8, alpha: 45 },
  },
};
