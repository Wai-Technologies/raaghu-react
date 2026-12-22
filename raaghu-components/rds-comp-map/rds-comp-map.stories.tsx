
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsCompMap from './rds-comp-map';
import { ArgTypes, Description, Primary, Stories, Subtitle, Title } from '@storybook/addon-docs/blocks';

// Props table comes from the meta, so hiding a control on a story keeps its docs row.
const PropsDocsPage = () => (
  <>
    <Title />
    <Subtitle />
    <Description />
    <Primary />
    <ArgTypes />
    <Stories />
  </>
);

const meta = {
    title: 'Components/Map',
    component: RdsCompMap,
    parameters: {
        status: { type: 'stable' },
        layout: 'padded',
        docs: {
            page: PropsDocsPage,
            description: {
                component:
                    'The **Map** component is a visual element for displaying geographic data on a world map using Material-UI theming. It supports customizable titles, color schemes, and country-value pairs to represent data such as population, statistics, or metrics for each country. The component integrates seamlessly with MUI themes and provides responsive design, making it ideal for dashboards, analytics, and any interface where visualizing data by country or region is required. Flexible props allow you to tailor its appearance and behavior for a wide range of use cases in your design system.',
            },
        },
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        className: { control: 'text', description: 'CSS class applied to the map root.' },
        sx: { control: 'object', description: 'MUI system styles applied to the map root.' },
        ref: { control: false, description: 'React ref to the map root; assign it in code.' },
        title: {
            control: { type: 'text' },
            description: 'Title text displayed above the map',
        },
        header: {
            control: false,
            description: 'Rich heading node; wins over `title`. Pass it in code.',
        },
        highlightedCountries: {
            control: 'object',
            description: 'Country codes filled with the info colour, e.g. `["in", "us"]`.',
            if: { arg: 'variant', neq: 'heatmap' },
        },
        valueSuffix: {
            control: 'text',
            description: 'Text appended to values in the tooltip and legend, e.g. ` people`.',
        },
        ariaLabel: {
            control: 'text',
            description: 'Accessible name for the map; falls back to `title`.',
        },
        variant: {
            control: { type: 'select' },
            options: ['default', 'heatmap'],
            description: 'Select the type of map visualization',
            table: {
                defaultValue: { summary: 'default' },
            },
        },
        color: {
            control: { type: 'color' },
            description: 'Primary color for the map visualization',
            if: { arg: 'variant', neq: 'heatmap' },
        },
    },
} satisfies Meta<typeof RdsCompMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
    // Hidden from the Controls panel only; the docs table still lists them.
    parameters: { controls: { exclude: ['header', 'className', 'sx'] } },
    play: async ({ canvasElement }) => {
        const el = canvasElement.firstElementChild;
        expect(el).toBeTruthy();
    },
    args: {
        title: 'Map',
        color: '#A478E6',
        variant: 'default',
        highlightedCountries: [],
        valueSuffix: '',
        ariaLabel: '',
        data: [
            { country: 'cn', value: 1389618778 },
            { country: 'in', value: 1311559204 },
            { country: 'us', value: 331883986 },
            { country: 'id', value: 264935824 },
            { country: 'pk', value: 210797836 },
            { country: 'br', value: 210301591 },
            { country: 'ng', value: 208679114 },
            { country: 'bd', value: 161062905 },
            { country: 'ru', value: 141944641 },
            { country: 'mx', value: 127318112 },
            { country: 'jp', value: 126476461 },
            { country: 'de', value: 83783942 },
            { country: 'fr', value: 65273511 },
            { country: 'gb', value: 67886011 },
            { country: 'it', value: 60244639 },
            { country: 'ca', value: 37742154 },
            { country: 'es', value: 46754778 },
            { country: 'au', value: 25499884 },
            { country: 'br', value: 212559417 },
            { country: 'za', value: 59308690 },
            { country: 'eg', value: 102334404 },
            { country: 'af', value: 1366417754 },
            { country: 'sy', value: 17500658 },
            { country: 'iq', value: 40222493 },
            { country: 'ly', value: 6871292 },
            { country: 'sd', value: 43849260 },
            { country: 'ye', value: 29825964 },
        ],
    },
} satisfies Story;
