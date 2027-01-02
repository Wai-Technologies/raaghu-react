import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsCompAiDiagram from './rds-comp-ai-diagram';

const Flow = ({ columns = 3, rows = 1 }: { columns?: number; rows?: number }) => {
  const steps = ['Request', 'Validate', 'Process', 'Review', 'Approve', 'Notify', 'Archive', 'Report'];
  const width = columns * 160;
  const height = rows * 90;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {Array.from({ length: columns * rows }, (_, index) => {
        const x = (index % columns) * 160 + 10;
        const y = Math.floor(index / columns) * 90 + 20;
        return (
          <g key={index}>
            <rect x={x} y={y} width="120" height="48" rx="8" fill="var(--rds-color-primary-container)" stroke="var(--rds-color-primary)" />
            <text x={x + 60} y={y + 29} textAnchor="middle" fill="var(--rds-color-on-primary-container)" fontSize="14">
              {steps[index % steps.length]}
            </text>
            {index % columns < columns - 1 && <line x1={x + 120} y1={y + 24} x2={x + 160} y2={y + 24} stroke="var(--rds-color-on-surface-variant)" />}
          </g>
        );
      })}
    </svg>
  );
};

const meta: Meta<typeof RdsCompAiDiagram> = {
  title: 'Components/AI Assistant/Diagram',
  component: RdsCompAiDiagram,
  parameters: { layout: 'padded', status: { type: 'beta' } },
  tags: ['autodocs'],
  args: {
    title: 'Order flow',
    description: 'A request is validated, then processed.',
    children: <Flow />,
    minZoom: 0.5,
    maxZoom: 3,
    zoomStep: 0.25,
    controls: true,
    onZoomChange: fn(),
    labels: {
      diagram: 'Diagram',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      reset: 'Reset zoom',
      fullScreen: 'Full screen',
      exitFullScreen: 'Exit full screen',
      zoom: 'Zoom',
    },
  },
  argTypes: {
    title: { control: 'text', description: 'Title shown above the diagram and used as its name for screen readers.' },
    description: { control: 'text', description: 'Text description of the diagram for screen readers.' },
    defaultZoom: { control: 'number', description: 'Starting zoom, where 1 is 100%. Reset goes back to it.' },
    minZoom: { control: 'number', description: 'Smallest zoom.' },
    maxZoom: { control: 'number', description: 'Largest zoom.' },
    zoomStep: { control: 'number', description: 'How much each zoom button changes the zoom.' },
    controls: { control: 'boolean', description: 'Shows the zoom and full-screen buttons.' },
    defaultFullScreen: { control: 'boolean', description: 'Opens in full screen.' },
    labels: { control: 'object', description: 'Replaces any of the built-in texts, for translation.' },
    children: { table: { disable: true } },
    onZoomChange: { table: { disable: true } },
    className: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
  render: (args) => <RdsCompAiDiagram key={`${args.defaultZoom}-${args.defaultFullScreen}`} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsCompAiDiagram>;

export const Default: Story = {};

export const ZoomedIn: Story = {
  args: { defaultZoom: 2 },
};

export const FullScreen: Story = {
  args: { defaultFullScreen: true },
};

export const LargeDiagram: Story = {
  args: {
    title: 'Approval process',
    description: 'Sixteen steps in four rows of four, from request to report.',
    children: <Flow columns={4} rows={4} />,
  },
};

export const WithoutControls: Story = {
  args: { controls: false },
};
