import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import RdsCompDoughnutChart3D from './rds-comp-chart-doughnut-3d';
import { CHART_NAMED_VARS, CHART_SERIES_VARS } from '../chart-utils';

/** Red / Orange / Yellow / Green / Blue — RDS chart tokens only. */
const DOUGHNUT_COLORS = [
  CHART_SERIES_VARS[0], // --rds-chart-series-1 Red
  CHART_SERIES_VARS[4], // --rds-chart-series-5 Orange
  CHART_SERIES_VARS[2], // --rds-chart-series-3 Yellow
  CHART_SERIES_VARS[3], // --rds-chart-series-4 Green
  CHART_NAMED_VARS.blueSolid, // --rds-chart-named-blue-solid Blue
] as const;

/**
 * Doughnut Red / Orange / Yellow / Green / Blue — one slice per colour (no duplicates).
 */
const beijingData = {
  labels: ['Red', 'Orange', 'Yellow', 'Green', 'Blue'],
  datasets: [
    {
      label: 'Dataset 1',
      data: [15, 25, 20, 15, 25],
      backgroundColor: [...DOUGHNUT_COLORS],
    },
  ],
};

const meta = {
  title: 'Components/Charts/3D Doughnut Chart',
  component: RdsCompDoughnutChart3D,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    docs: {
      description: {
        component:
          'Canvas 2D **3D Doughnut Chart** with Raaghu tokens, legend, hover glass, and callouts.',
      },
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    data: {
      control: 'object',
      description: 'Chart data containing labels and datasets.',
    },
    alpha: {
      control: { type: 'number', min: 0, max: 90, step: 1 },
      description: '3D tilt angle in degrees.',
    },
    depth: {
      control: { type: 'number', min: 0, max: 100, step: 1 },
      description: 'Extrusion depth of the doughnut.',
    },
    innerSize: {
      control: 'text',
      description: 'Donut hole size (`"50%"`, ratio, or px diameter).',
    },
    title: { control: 'text', description: 'Chart title.' },
    subtitle: { control: 'text', description: 'Chart subtitle.' },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      labels: {
        small: 'Small',
        medium: 'Medium',
        large: 'Large',
      },
      description: 'Preset chart size (Small / Medium / Large).',
    },
    showDataLabels: {
      control: 'boolean',
      description:
        'true = colour-name callouts with connectors; false = colour-name legend (Red / Orange / …).',
    },
    enableHover: {
      control: 'boolean',
      description: 'Enable hover explode and tooltip.',
    },
    id: {
      control: 'text',
      description: 'Id of the chart container element.',
    },
    showLegend: { control: false, table: { disable: true } },
    height: { control: false, table: { disable: true } },
    width: { control: false, table: { disable: true } },
    options: { control: false, table: { disable: true } },
    beta: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
    sx: { control: false, table: { disable: true } },
    ref: { control: false, table: { disable: true } },
    labels: { control: false, table: { disable: true } },
    dataSets: { control: false, table: { disable: true } },
    titleText: { control: false, table: { disable: true } },
    subTitleText: { control: false, table: { disable: true } },
    chartLabel: { control: false, table: { disable: true } },
    ariaLabel: { control: false, table: { disable: true } },
    description: { control: false, table: { disable: true } },
  },
} satisfies Meta<typeof RdsCompDoughnutChart3D>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    id: 'container',
    title: '3D Doughnut Chart',
    subtitle: '',
    alpha: 45,
    depth: 45,
    innerSize: '35%',
    size: 'medium',
    // false → colour-name legend; true → colour-name callouts.
    showDataLabels: true,
    enableHover: true,
    data: {
      labels: [...beijingData.labels],
      datasets: [
        {
          label: 'Dataset 1',
          data: [...beijingData.datasets[0].data],
          backgroundColor: [...beijingData.datasets[0].backgroundColor],
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole('img');
    await expect(chart).toBeInTheDocument();
  },
} satisfies Story;
