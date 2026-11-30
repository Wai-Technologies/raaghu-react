import RdsCompBubbleChart from "./rds-comp-chart-bubble";
import "./rds-comp-chart-bubble.scss";
import { Meta, StoryObj } from "@storybook/react-vite";
const meta: Meta = {
    title: 'Components/Charts/Bubble Chart',
    component: RdsCompBubbleChart,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs:{
            description: {
      component: 'The **Bubble Chart** element is a visual component in the design system used to display multi-dimensional data where each point represents three values: **x**, **y**, and **radius**. It is ideal for illustrating relationships, patterns, and outliers within complex datasets. This chart supports multiple datasets with customizable styling options including colors, border width, and point shapes. Features include tooltip interaction, dynamic legends, and optional titles for better data interpretation. The component is fully responsive and can be integrated into dashboards, analytics tools, or reporting views to enhance visual storytelling and decision-making based on data clusters or distributions.'
      }
},
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
    },
} satisfies Meta<typeof RdsCompBubbleChart>;

export default meta;
type Story = StoryObj<typeof RdsCompBubbleChart>;

export const Default: Story = {
    args: {
        id: "bubblecha",
        labels: ["10", "20", "30", "40", "50", "60", "70", "80", "90", "100"],
        dataSets: [
            {
                label: "Dataset 1",
                data: [
                    { x: 10, y: 90, r: 10 },
                    { x: 20, y: 97, r: 10 },
                    { x: 30, y: 20, r: 10 },
                    { x: 40, y: 30, r: 10 },
                    { x: 50, y: 40, r: 10 },
                    { x: 60, y: 50, r: 10 },
                    { x: 70, y: 60, r: 10 },
                    { x: 80, y: 70, r: 10 },
                ],
                borderColor: ["red"],
                backgroundColor: ["rgba(255, 99, 132)"],
            },
            {
                label: "Dataset 2",
                data: [
                    { x: 10, y: 90, r: 10 },
                    { x: 20, y: 80, r: 10 },
                    { x: 30, y: 70, r: 10 },
                    { x: 40, y: 60, r: 10 },
                    { x: 50, y: 50, r: 10 },
                    { x: 60, y: 40, r: 10 },
                    { x: 70, y: 30, r: 10 },
                    { x: 80, y: 90, r: 10 },
                    { x: 90, y: 98, r: 10 },
                ],
                borderColor: ["orange"],
                backgroundColor: ["rgba(255, 206, 86)"],
            }
        ],


        options: {
            responsive: true,
            elements: {
                point: {
                    radius: 10,
                    pointStyle: "triangle",
                },
            },
            maintainAspectRatio: false,
            plugins: {

                legend: {
                    position: "top",
                    labels: {

                        usePointStyle: true
                    }
                },
                tooltip: {
                    usePointStyle: true,
                },
                title: {
                    display: true,
                    text: "Bubble Chart"
                }
            },

        },
    },
    parameters: {
        controls: {
            exclude: ['chartWidth', 'chartStyle',],
        },
    },
};

