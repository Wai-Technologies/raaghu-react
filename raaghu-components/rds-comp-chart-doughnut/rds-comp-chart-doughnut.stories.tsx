import RdsCompDoughnutChart from "./rds-comp-chart-doughnut";
import { Meta, StoryObj } from "@storybook/react-vite";
const meta: Meta = {
    title: 'Components/Charts/Doughnut Chart',
    component: RdsCompDoughnutChart,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
        docs:{
            description: {
  component: 'The **Doughnut Chart** element visually represents data as proportional segments of a circle, making it easy to compare different categories. It accepts customizable **labels**, **datasets**, titles, and subtitles to provide clear context. Fully responsive and configurable, it supports legends, tooltips, animations, and center labels for enhanced clarity. This component is designed for consistent use in dashboards and reports, enabling effective communication of data distribution and comparisons.'
}

        }
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
    },
} satisfies Meta<typeof RdsCompDoughnutChart>;

export default meta;
type Story = StoryObj<typeof RdsCompDoughnutChart>;

export const Default: Story = {
    args: {
        id: "myChart",
        titleText: "Title",
        subTitleText: "Subtext",
        labels: ["Red", "Orange", "Yellow", "Green", "Blue"],
        options: {
            maintainAspectRatio: false,
        },
        dataSets: [
            {
                label: "Dataset 1",
                data: [15, 25, 20, 15, 25],
                backgroundColor: [
                    "#ff6384",
                    "#ff9f40",
                    "#ffcd56",
                    "#4bc0c0",
                    "#0000FF"
                ],
                borderColor: [
                    "#fff",
                ],
            }
        ],

    
    },
} satisfies Story;

export const Advanced: Story = {
    args: {
        id: "doughnutchart",
        labels: ['Total Sales - 85%', 'Revenue - 25%', 'Expenses - 15%'],
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    text: 'title sample',
                    font: {
                        size: 12,

                    }
                },
                legend: {
                    display: true,
                    align: "center",
                    position: "top",
                    labels: {
                        boxWidth: 15,
                        padding: 15,
                    },
                },
                tooltip: { enabled: false },
            },
            scales: {},
        },
        dataSets: [
            {

                label: "Total Sales",
                data: [85, 0, 0, 15],
                backgroundColor: ["#FF6384", "#BF00BB", "#7E2EEF", "#d9c9ef33"],
                weight: 0.2,
                borderRadius: 20,
                borderColor: ["transparent"]
            },
            {
                data: [],
                weight: 0.2
            },
            {
                label: "Revenue",
                data: [0, 75, 0, 25],
                backgroundColor: ["#FF6384", "#BF00BB", "#7E2EEF", "#d9c9ef33"],
                weight: 0.2,
                borderRadius: 20,
                borderColor: ["transparent"]
            },
            {
                data: [],
                weight: 0.2
            },
            {
                label: "Expenses",
                data: [0, 0, 55, 45],
                backgroundColor: ["#FF6384", "#BF00BB", "#7E2EEF", "#d9c9ef33"],
                weight: 0.2,
                borderRadius: 20,
                borderColor: ["transparent"]
            },
        ]
    }
};

