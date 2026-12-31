import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsCompAiConfidenceMarker from './rds-comp-ai-confidence-marker';

const showReason = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await userEvent.hover(canvasElement.querySelector('mark')!);
};

const meta: Meta<typeof RdsCompAiConfidenceMarker> = {
  title: 'Components/AI Assistant/Confidence Marker',
  component: RdsCompAiConfidenceMarker,
  parameters: { layout: 'centered', status: { type: 'beta' } },
  tags: ['autodocs'],
  argTypes: { level: { control: 'inline-radio', options: ['grounded', 'inferred', 'uncertain'] } },
  render: (args) => (
    <RdsTypography component="p" variant="body2">
      <RdsCompAiConfidenceMarker {...args} />
    </RdsTypography>
  ),
};

export default meta;
type Story = StoryObj<typeof RdsCompAiConfidenceMarker>;

export const Grounded: Story = {
  args: {
    level: 'grounded',
    children: 'The composer keeps its own draft from version 0.14 onward.',
    reason: 'Stated in the 0.14 release notes.',
  },
  play: showReason,
};

export const Inferred: Story = {
  args: {
    level: 'inferred',
    children: 'Most apps will not need the extra effect anymore.',
    reason: 'Follows from the release notes, but is not stated there.',
  },
  play: showReason,
};

export const Uncertain: Story = {
  args: {
    level: 'uncertain',
    children: 'Removing it should save a render on every thread switch.',
    reason: 'A guess that has not been measured.',
  },
  play: showReason,
};

export const AllLevelsInOneParagraph: Story = {
  render: () => (
    <RdsTypography component="p" variant="body2">
      <RdsCompAiConfidenceMarker level="grounded" reason={Grounded.args?.reason}>
        {Grounded.args?.children}
      </RdsCompAiConfidenceMarker>{' '}
      <RdsCompAiConfidenceMarker level="inferred" reason={Inferred.args?.reason}>
        {Inferred.args?.children}
      </RdsCompAiConfidenceMarker>{' '}
      <RdsCompAiConfidenceMarker level="uncertain" reason={Uncertain.args?.reason}>
        {Uncertain.args?.children}
      </RdsCompAiConfidenceMarker>
    </RdsTypography>
  ),
};

export const LongReason: Story = {
  args: {
    ...Inferred.args,
    reason:
      'The release notes say the composer now keeps its own draft. They do not mention the effect that used to copy the draft, so it is concluded that most apps can remove it, unless they also change the draft from outside the composer.',
  },
  play: showReason,
};
