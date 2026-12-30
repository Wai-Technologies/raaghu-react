import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RdsBox from '../rds-box/rds-box';
import RdsTypography from '../rds-typography/rds-typography';
import { extendedBreakpointTokens } from '../../raaghu-react-themes/tokens/design-tokens';
import RdsSplitter, { RdsSplitterPanel } from './rds-splitter';

const storyFrameSx = (height: number, stackedHeight: number) => ({
  height,
  width: '100%',
  [`@media (max-width:${extendedBreakpointTokens.sm})`]: { height: stackedHeight },
});

const meta: Meta<typeof RdsSplitter> = {
  title: 'Elements/Splitter',
  component: RdsSplitter,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: ['onResize', 'onResizeEnd', 'sx'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'Layout direction of the panels',
      table: { defaultValue: { summary: 'horizontal' } },
    },
    disabled: {
      control: 'boolean',
      description: 'Disables dragging, keyboard resize and collapse controls',
      table: { defaultValue: { summary: 'false' } },
    },
    onResize: { table: { disable: true } },
    onResizeEnd: { table: { disable: true } },
    sx: { table: { disable: true } },
  },
  args: {
    onResize: fn(),
    onResizeEnd: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RdsSplitter>;

const PanelContent = ({ label }: { label: string }) => (
  <RdsTypography variant="body1">{label}</RdsTypography>
);

export const Default: Story = {
  render: (args) => (
    <RdsBox sx={storyFrameSx(240, 360)}>
      <RdsSplitter {...args}>
        <RdsSplitterPanel defaultSize={40}>
          <PanelContent label="First Panel" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={60}>
          <PanelContent label="Second Panel" />
        </RdsSplitterPanel>
      </RdsSplitter>
    </RdsBox>
  ),
};

export const Horizontal: Story = {
  render: (args) => (
    <RdsBox sx={storyFrameSx(240, 360)}>
      <RdsSplitter {...args} orientation="horizontal">
        <RdsSplitterPanel defaultSize={40}>
          <PanelContent label="First Panel" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={60}>
          <PanelContent label="Second Panel" />
        </RdsSplitterPanel>
      </RdsSplitter>
    </RdsBox>
  ),
};

export const Vertical: Story = {
  render: (args) => (
    <RdsBox sx={storyFrameSx(320, 400)}>
      <RdsSplitter {...args} orientation="vertical">
        <RdsSplitterPanel defaultSize={50}>
          <PanelContent label="Top Panel" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={50}>
          <PanelContent label="Bottom Panel" />
        </RdsSplitterPanel>
      </RdsSplitter>
    </RdsBox>
  ),
};

export const ThreePanels: Story = {
  render: (args) => (
    <RdsBox sx={storyFrameSx(240, 360)}>
      <RdsSplitter {...args}>
        <RdsSplitterPanel defaultSize={30}>
          <PanelContent label="Left Panel" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={40}>
          <PanelContent label="Center Panel" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={30}>
          <PanelContent label="Right Panel" />
        </RdsSplitterPanel>
      </RdsSplitter>
    </RdsBox>
  ),
};

export const MinAndMaxSizes: Story = {
  render: (args) => (
    <RdsBox sx={storyFrameSx(240, 360)}>
      <RdsSplitter {...args}>
        <RdsSplitterPanel defaultSize={40} min={20} max={70}>
          <PanelContent label="Min 20% / Max 70%" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={60} min={30}>
          <PanelContent label="Min 30%" />
        </RdsSplitterPanel>
      </RdsSplitter>
    </RdsBox>
  ),
};

export const Collapsible: Story = {
  render: (args) => (
    <RdsBox sx={storyFrameSx(240, 360)}>
      <RdsSplitter {...args}>
        <RdsSplitterPanel defaultSize={40} collapsible>
          <PanelContent label="Collapsible Left Panel" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={60} collapsible>
          <PanelContent label="Collapsible Right Panel" />
        </RdsSplitterPanel>
      </RdsSplitter>
    </RdsBox>
  ),
};

export const NestedSplitters: Story = {
  render: (args) => (
    <RdsBox sx={storyFrameSx(320, 400)}>
      <RdsSplitter {...args}>
        <RdsSplitterPanel defaultSize={35} collapsible>
          <PanelContent label="Sidebar" />
        </RdsSplitterPanel>
        <RdsSplitterPanel defaultSize={65}>
          <RdsSplitter orientation="vertical" onResize={args.onResize} onResizeEnd={args.onResizeEnd}>
            <RdsSplitterPanel defaultSize={50}>
              <PanelContent label="Top Content" />
            </RdsSplitterPanel>
            <RdsSplitterPanel defaultSize={50}>
              <PanelContent label="Bottom Console" />
            </RdsSplitterPanel>
          </RdsSplitter>
        </RdsSplitterPanel>
      </RdsSplitter>
    </RdsBox>
  ),
};
