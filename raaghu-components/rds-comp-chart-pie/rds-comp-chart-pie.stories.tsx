
import RdsCompPieChart, { type RdsCompPieProps } from "./rds-comp-chart-pie";
import type { DoughnutAnimationOptions, DoughnutControllerChartOptions } from "chart.js";
import { Meta, StoryObj } from "@storybook/react-vite";
const meta: Meta = {
    title: 'Components/Charts/Pie Chart',
    component: RdsCompPieChart,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs:{
            description: {
    component: 'The **Pie Chart** element is a **customizable** and **interactive** component designed to display data as proportional slices of a circle. It supports configuration of key properties like **radius**, **labels**, **animation**, and **legend styling**, making it ideal for dashboards and analytics. The component visualizes datasets with distinct colors and smooth transitions, providing clear and engaging data presentations that adapt responsively to different screen sizes.',
},
        }
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        radius: { control: 'number' }, 
    },
} satisfies Meta<typeof RdsCompPieChart>;

export default meta;
type Story = StoryObj<typeof RdsCompPieChart>;

// The component's options prop uses the generic Chart.js options type, which leaves out
// the pie-specific options (circumference, animateRotate/animateScale) used by this story.
type PieChartOptions = NonNullable<RdsCompPieProps["options"]> &
    Partial<Pick<DoughnutControllerChartOptions, "circumference">> & {
        animation?: Partial<Pick<DoughnutAnimationOptions, "animateRotate" | "animateScale">>;
    };

const defaultOptions: PieChartOptions = {
    circumference: 360,
    maintainAspectRatio: false,
    animation: {
        animateRotate: false,
        animateScale: true,
    },
    responsive: true,
    plugins: {
        legend: {
            position: "top",
            labels: {
                pointStyleWidth: 13,
                usePointStyle: true,
                boxWidth: 10,
                boxHeight: 10,
                padding: 30,
            },
        },
        title: {
            display: true,
            text: "Pie Chart",
        },
    },
};

export const Default: Story = {
    args: {
        id: "chart pie",
        radius: 100,
        labels: ["Red", "Orange", "Yellow", "Green", "Blue"],
        options: defaultOptions,
        dataSets: [
            {
                label: "Dataset1",
                data: [20, 10, 20, 40, 10],
                backgroundColor: [
                    "#ff6384",
                    "#ff9f40",
                    "#ffcd56",
                    "#4bc0c0",
                    "#059bff",
                ],
                borderColor: ["#fff"],
                borderWidth: 1,
            },
        ],
    },
};


