import { type HTMLAttributes, type ReactNode, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCompAiWebPreview from '../rds-comp-ai-web-preview/rds-comp-ai-web-preview';
import './rds-comp-ai-computer-use.scss';

export interface RdsAiComputerStep {
  x: number;
  y: number;
  action: string;
  target?: string;
}

export interface RdsCompAiComputerUseLabels {
  address: string;
  stepCount: (current: number, total: number) => string;
}

export interface RdsCompAiComputerUseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  url: string;
  title?: string;
  steps?: RdsAiComputerStep[];
  currentStep?: number;
  children?: ReactNode;
  labels?: Partial<RdsCompAiComputerUseLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiComputerUseLabels = {
  address: 'Page address',
  stepCount: (current, total) => `${current}/${total}`,
};

const TRAIL_LENGTH = 2;
const FLIP_AT = 90;
const B = 'rds-comp-ai-computer-use';

const position = ({ x, y }: RdsAiComputerStep) => ({
  left: `${Math.min(100, Math.max(0, x))}%`,
  top: `${Math.min(100, Math.max(0, y))}%`,
});

const RdsCompAiComputerUse = ({
  url,
  title = 'Computer use',
  steps = [],
  currentStep,
  children,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiComputerUseProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const index = Math.min(steps.length - 1, Math.max(0, Math.trunc(currentStep ?? steps.length - 1) || 0));
  const step = steps[index];
  const trail = steps.slice(Math.max(0, index - TRAIL_LENGTH), Math.max(0, index));

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      <RdsCompAiWebPreview
        url={url}
        title={title}
        height="auto"
        hideOpen
        labels={{ address: labels.address }}
        className={`${B}__browser`}
      >
        <RdsBox className={`${B}__screen`}>
          {children}
          {step && (
            <RdsBox className={`${B}__pointers`} aria-hidden="true">
              {trail.map((past, i) => (
                <RdsBox
                  key={index - trail.length + i}
                  className={clsx(`${B}__trail`, i < trail.length - 1 && `${B}__trail--old`)}
                  style={position(past)}
                />
              ))}
              <RdsBox
                className={`${B}__cursor`}
                style={{ ...position(step), scale: `${step.x > FLIP_AT ? -1 : 1} ${step.y > FLIP_AT ? -1 : 1}` }}
              />
            </RdsBox>
          )}
        </RdsBox>
      </RdsCompAiWebPreview>
      <RdsBox role="status">
        {step && (
          <RdsBox className={`${B}__footer`}>
            <RdsBox className={`${B}__step`}>
              <RdsBox component="span" className={`${B}__action`}>
                {step.action}
              </RdsBox>{' '}
              {step.target}
            </RdsBox>
            <RdsBox component="span" className={`${B}__count`}>
              {labels.stepCount(index + 1, steps.length)}
            </RdsBox>
          </RdsBox>
        )}
      </RdsBox>
    </RdsBox>
  );
};

RdsCompAiComputerUse.displayName = 'RdsCompAiComputerUse';
export default RdsCompAiComputerUse;
