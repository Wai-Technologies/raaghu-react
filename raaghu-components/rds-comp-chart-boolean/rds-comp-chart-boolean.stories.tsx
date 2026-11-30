import RdsCompBooleanChart, { type RdsCompBooleanChartProps } from "./rds-comp-chart-boolean";
import "./rds-comp-chart-boolean.scss";
import { Meta, StoryObj } from "@storybook/react-vite";
import type { DoughnutControllerChartOptions } from "chart.js";
const meta: Meta = {
    title: 'Components/Charts/Boolean Chart',
    component: RdsCompBooleanChart,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs: {
           description: {
  component: 'The **Boolean Chart** element is part of our design system, designed to display binary or proportional data in a clear and intuitive doughnut chart format. It supports customizable center icons, labels, and color schemes, making it ideal for representing metrics like completion rates or binary comparisons. Fully responsive and configurable, this element adapts seamlessly to different layouts and enhances data comprehension.',
},

        },
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        centerIconName: {
            options: ["users", "headset", "circle"],
            control: { type: "select" },
        }
    },
} satisfies Meta<typeof RdsCompBooleanChart>;

export default meta;
type Story = StoryObj<typeof RdsCompBooleanChart>;

// Chart.js resolves `cutout` per dataset at runtime (DoughnutController reads it from the
// resolved dataset options), but its typings only declare it as a chart-level option.
type BooleanChartDataset = RdsCompBooleanChartProps["dataSets"][number] & Pick<DoughnutControllerChartOptions, "cutout">;

const defaultDataSets: BooleanChartDataset[] = [
    {
        label: "Dataset 1",
        data: [20, 10],
        backgroundColor: [
            "#01AE9D",
            "#E1E1E1"
        ],
        borderColor: [
            "#fff",
        ],
        borderWidth: 1,
        cutout: "90%",
    }
];

export const Default: Story = {
    args: {
        id: "BooleanId",
        centerIconName: "users",
        dataSets: defaultDataSets,
        labels: ["green", "grey"],

        options: {
            maintainAspectRatio: false,
            responsive: true,
            plugins: {
                legend: {
                    display: false,
                    align: "center",
                    position: "top",
                },
            }
        },
    },
    parameters: {
        controls: {
            exclude: [
                    'chartStyle', 
            ],
        },
     },
};