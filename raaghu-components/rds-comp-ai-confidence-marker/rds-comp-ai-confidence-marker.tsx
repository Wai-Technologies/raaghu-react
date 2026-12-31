import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsTooltip from '../../raaghu-elements/rds-tooltip/rds-tooltip';
import './rds-comp-ai-confidence-marker.scss';

export type RdsAiConfidenceLevel = 'grounded' | 'inferred' | 'uncertain';

export type RdsCompAiConfidenceMarkerLabels = Record<RdsAiConfidenceLevel, string>;

export interface RdsCompAiConfidenceMarkerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
  level: RdsAiConfidenceLevel;
  reason?: ReactNode;
  labels?: Partial<RdsCompAiConfidenceMarkerLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLSpanElement>;
}

const DEFAULT_LABELS: RdsCompAiConfidenceMarkerLabels = {
  grounded: 'Based on a source',
  inferred: 'A conclusion',
  uncertain: 'Uncertain',
};

const TOUCH_HIDE_DELAY = 4000;

const RdsCompAiConfidenceMarker = ({
  level,
  reason,
  labels,
  children,
  className,
  ...rest
}: RdsCompAiConfidenceMarkerProps) => {
  const descriptionId = useId();
  const label = labels?.[level] ?? DEFAULT_LABELS[level];
  const description = (
    <>
      <span className="rds-comp-ai-confidence-marker__level">{label}</span>
      {reason && <>: {reason}</>}
    </>
  );

  return (
    <RdsBox
      component="span"
      {...rest}
      className={clsx('rds-comp-ai-confidence-marker', `rds-comp-ai-confidence-marker--${level}`, className)}
    >
      <RdsTooltip
        title={description}
        className="rds-comp-ai-confidence-marker__tooltip"
        enterTouchDelay={0}
        leaveTouchDelay={TOUCH_HIDE_DELAY}
      >
        <RdsBox
          component="mark"
          className="rds-comp-ai-confidence-marker__text"
          tabIndex={0}
          aria-describedby={descriptionId}
        >
          {children}
        </RdsBox>
      </RdsTooltip>
      <span id={descriptionId} hidden>
        {description}
      </span>
    </RdsBox>
  );
};

RdsCompAiConfidenceMarker.displayName = 'RdsCompAiConfidenceMarker';
export default RdsCompAiConfidenceMarker;
