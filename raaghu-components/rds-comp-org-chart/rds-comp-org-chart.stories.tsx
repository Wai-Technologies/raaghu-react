import { useCallback, useEffect, useState } from 'react';
import { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import RdsAvatar from '../../raaghu-elements/rds-avatar/rds-avatar';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsCompOrgChart, {
  type RdsCompOrgChartNode,
  type RdsCompOrgChartProps,
  type RdsCompOrgChartSelectionChangeEvent,
} from './rds-comp-org-chart';

const basicOrg: RdsCompOrgChartNode = {
  key: '0',
  label: 'Founder',
  children: [
    {
      key: '0-0',
      label: 'Product Lead',
      children: [
        { key: '0-0-0', label: 'UX Designer' },
        { key: '0-0-1', label: 'Product Manager' },
      ],
    },
    {
      key: '0-1',
      label: 'Engineering Lead',
      children: [
        { key: '0-1-0', label: 'Frontend Engineer' },
        { key: '0-1-1', label: 'Backend Engineer' },
      ],
    },
  ],
};

const peopleOrg: RdsCompOrgChartNode = {
  key: '0',
  label: 'Amy Elsner',
  data: {
    name: 'Amy Elsner',
    title: 'CEO',
    image: 'https://primefaces.org/cdn/primereact/images/avatar/amyelsner.png',
  },
  children: [
    {
      key: '0-0',
      label: 'Asiya Javayant',
      data: {
        name: 'Asiya Javayant',
        title: 'Product Lead',
        image: 'https://primefaces.org/cdn/primereact/images/avatar/asiyajavayant.png',
      },
      children: [
        {
          key: '0-0-0',
          label: 'Anna Fali',
          data: {
            name: 'Anna Fali',
            title: 'UX Designer',
            image: 'https://primefaces.org/cdn/primereact/images/avatar/annafali.png',
          },
        },
        {
          key: '0-0-1',
          label: 'Bernardo Dominic',
          data: {
            name: 'Bernardo Dominic',
            title: 'Product Manager',
            image: 'https://primefaces.org/cdn/primereact/images/avatar/bernardodominic.png',
          },
        },
      ],
    },
    {
      key: '0-1',
      label: 'Onyama Limba',
      data: {
        name: 'Onyama Limba',
        title: 'Engineering Lead',
        image: 'https://primefaces.org/cdn/primereact/images/avatar/onyamalimba.png',
      },
      children: [
        {
          key: '0-1-0',
          label: 'Elwin Sharvill',
          data: {
            name: 'Elwin Sharvill',
            title: 'Frontend Engineer',
            image: 'https://primefaces.org/cdn/primereact/images/avatar/elwinsharvill.png',
          },
        },
        {
          key: '0-1-1',
          label: 'Stephen Shaw',
          data: {
            name: 'Stephen Shaw',
            title: 'Backend Engineer',
            image: 'https://primefaces.org/cdn/primereact/images/avatar/stephenshaw.png',
          },
        },
      ],
    },
  ],
};

const largeOrg: RdsCompOrgChartNode = {
  key: 'root',
  label: 'Executive Office',
  data: { name: 'Executive Office', title: 'HQ' },
  children: Array.from({ length: 3 }, (_, deptIndex) => ({
    key: `dept-${deptIndex}`,
    label: `Department ${deptIndex + 1}`,
    data: { name: `Department ${deptIndex + 1}`, title: 'Director' },
    children: Array.from({ length: 2 }, (_, teamIndex) => ({
      key: `dept-${deptIndex}-team-${teamIndex}`,
      label: `Team ${deptIndex + 1}.${teamIndex + 1}`,
      data: {
        name: `Lead ${deptIndex + 1}.${teamIndex + 1}`,
        title: 'Team Lead',
      },
      children: Array.from({ length: 2 }, (_, memberIndex) => ({
        key: `dept-${deptIndex}-team-${teamIndex}-m-${memberIndex}`,
        label: `Member ${deptIndex + 1}.${teamIndex + 1}.${memberIndex + 1}`,
        data: {
          name: `Member ${deptIndex + 1}.${teamIndex + 1}.${memberIndex + 1}`,
          title: 'Contributor',
        },
      })),
    })),
  })),
};

const peopleNodeTemplate = (node: RdsCompOrgChartNode) => {
  const name = node.data?.name ?? node.label;
  const title = typeof node.data?.title === 'string' ? node.data.title : undefined;
  const image = typeof node.data?.image === 'string' ? node.data.image : undefined;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <RdsBox className="rds-comp-org-chart__card">
      <RdsAvatar src={image} alt={name} size="small">
        {!image ? initials : null}
      </RdsAvatar>
      <RdsBox className="rds-comp-org-chart__meta">
        <RdsTypography variant="subtitle2" component="span">
          {name}
        </RdsTypography>
        {title ? (
          <RdsTypography variant="caption" component="span" color="text.secondary">
            {title}
          </RdsTypography>
        ) : null}
      </RdsBox>
    </RdsBox>
  );
};

const InteractiveOrgChart = ({
  selectionMode,
  ...args
}: RdsCompOrgChartProps) => {
  const [selection, setSelection] = useState<RdsCompOrgChartNode | RdsCompOrgChartNode[] | null>(
    selectionMode === 'multiple' ? [] : null,
  );

  useEffect(() => {
    setSelection(selectionMode === 'multiple' ? [] : null);
  }, [selectionMode]);

  const onSelectionChange = useCallback((event: RdsCompOrgChartSelectionChangeEvent) => {
    setSelection(event.value);
  }, []);

  return (
    <RdsCompOrgChart
      {...args}
      selectionMode={selectionMode}
      selection={selectionMode ? selection : undefined}
      onSelectionChange={selectionMode ? onSelectionChange : undefined}
    />
  );
};
InteractiveOrgChart.displayName = 'RdsCompOrgChart';

const meta: Meta = {
  title: 'Components/Org Chart',
  component: RdsCompOrgChart,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    docs: {
      description: {
        component:
          'Organization chart for hierarchical data: tree value with label/data/children, connector lines, custom node templates (RdsAvatar + RdsTypography), expand/collapse, single/multiple selection, and horizontal scrolling for wide charts.',
      },
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    className: { control: 'text' },
    sx: { control: 'object' },
    ref: { control: false },
    selectionMode: {
      control: 'select',
      options: ['none', 'single', 'multiple'],
      mapping: {
        none: undefined,
        single: 'single',
        multiple: 'multiple',
      },
    },
    collapsible: { control: 'boolean' },
    value: { control: false },
    selection: { control: false },
    onSelectionChange: { control: false },
    nodeTemplate: { control: false },
    collapsedKeys: { control: false },
    onCollapsedChange: { control: false },
  },
} satisfies Meta<typeof RdsCompOrgChart>;

export default meta;
type Story = StoryObj<typeof RdsCompOrgChart>;

const controls = { include: ['collapsible', 'selectionMode', 'className', 'sx', 'ref'] };

export const Default: Story = {
  args: {
    value: basicOrg,
    collapsible: false,
    selectionMode: undefined,
  },
  render: (args) => <InteractiveOrgChart {...args} />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.rds-comp-org-chart')).toBeTruthy();
  },
  parameters: { controls },
};

export const CustomNodeTemplate: Story = {
  name: 'Custom node template',
  args: {
    value: peopleOrg,
    collapsible: false,
    selectionMode: undefined,
    nodeTemplate: peopleNodeTemplate,
  },
  render: (args) => <InteractiveOrgChart {...args} />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.rds-comp-org-chart__card')).toBeTruthy();
  },
  parameters: { controls },
};

export const Collapsible: Story = {
  args: {
    value: peopleOrg,
    collapsible: true,
    selectionMode: undefined,
  },
  render: (args) => <InteractiveOrgChart {...args} />,
  parameters: { controls },
};

export const Selection: Story = {
  args: {
    value: peopleOrg,
    collapsible: false,
    selectionMode: 'single',
  },
  render: (args) => <InteractiveOrgChart {...args} />,
  parameters: { controls },
};

export const LargeChart: Story = {
  name: 'Large chart',
  args: {
    value: largeOrg,
    collapsible: false,
    selectionMode: undefined,
  },
  render: (args) => <InteractiveOrgChart {...args} />,
  parameters: { controls },
};
