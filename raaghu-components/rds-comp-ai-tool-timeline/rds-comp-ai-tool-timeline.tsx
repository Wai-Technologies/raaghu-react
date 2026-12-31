import { useId, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import SettingsIcon from '@mui/icons-material/Settings';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { ButtonBase } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsCollapse from '../../raaghu-elements/rds-collapse/rds-collapse';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-tool-timeline.scss';

export interface RdsAiTimelineStep {
  id: string;
  action: string;
  target?: string;
  icon?: ReactNode;
}

export interface RdsAiFileChange {
  file: string;
  added?: number;
  removed?: number;
}

export interface RdsCompAiToolTimelineLabels {
  step: string;
  steps: string;
  fileChanged: string;
  filesChanged: string;
  changes: string;
  added: string;
  removed: string;
  running: string;
}

export interface RdsCompAiToolTimelineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  steps: RdsAiTimelineStep[];
  changes?: RdsAiFileChange[];
  summary?: string;
  streaming?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<RdsCompAiToolTimelineLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiToolTimelineLabels = {
  step: 'step',
  steps: 'steps',
  fileChanged: 'file changed',
  filesChanged: 'files changed',
  changes: 'Changed files',
  added: 'added',
  removed: 'removed',
  running: 'Working',
};

const RdsCompAiToolTimeline = ({
  steps,
  changes = [],
  summary,
  streaming = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiToolTimelineProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const contentId = useId();
  const current = steps.at(-1);
  const counts = [`${steps.length} ${steps.length === 1 ? labels.step : labels.steps}`];
  if (changes.length) counts.push(`${changes.length} ${changes.length === 1 ? labels.fileChanged : labels.filesChanged}`);
  const line = streaming
    ? [current?.action, current?.target].filter(Boolean).join(' ') || labels.running
    : summary ?? counts.join(' · ');

  const toggle = () => {
    setOwnOpen(!open);
    onOpenChange?.(!open);
  };

  return (
    <RdsBox
      {...rest}
      className={clsx('rds-comp-ai-tool-timeline', className)}
      aria-busy={streaming || undefined}
    >
      <ButtonBase
        className="rds-comp-ai-tool-timeline__header"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
      >
        <ChevronRightIcon className="rds-comp-ai-tool-timeline__arrow" fontSize="inherit" aria-hidden="true" />
        <RdsTypography
          component="span"
          className={clsx('rds-comp-ai-tool-timeline__summary', streaming && 'rds-comp-ai-tool-timeline__summary--shimmer')}
        >
          {line}
        </RdsTypography>
      </ButtonBase>
      <RdsCollapse hideToggle in={open} id={contentId}>
        <RdsBox component="ol" className="rds-comp-ai-tool-timeline__steps">
          {steps.map(({ id, action, target, icon }) => (
            <RdsBox component="li" key={id} className="rds-comp-ai-tool-timeline__step">
              <span className="rds-comp-ai-tool-timeline__icon" aria-hidden="true">
                {icon ?? <SettingsIcon fontSize="inherit" />}
              </span>
              <RdsTypography component="span" className="rds-comp-ai-tool-timeline__action">
                {action}
              </RdsTypography>
              {target && <RdsChip className="rds-comp-ai-tool-timeline__chip" size="small" label={target} />}
            </RdsBox>
          ))}
        </RdsBox>
        {!!changes.length && (
          <RdsBox component="ul" className="rds-comp-ai-tool-timeline__changes" aria-label={labels.changes}>
            {changes.map(({ file, added, removed }) => (
              <li key={file}>
                <RdsChip
                  className="rds-comp-ai-tool-timeline__chip"
                  size="small"
                  label={
                    <>
                      {file}
                      {!!added && (
                        <span className="rds-comp-ai-tool-timeline__added">
                          {' '}+{added}
                          <span className="rds-comp-ai-tool-timeline__hidden"> {labels.added}</span>
                        </span>
                      )}
                      {!!removed && (
                        <span className="rds-comp-ai-tool-timeline__removed">
                          {' '}-{removed}
                          <span className="rds-comp-ai-tool-timeline__hidden"> {labels.removed}</span>
                        </span>
                      )}
                    </>
                  }
                />
              </li>
            ))}
          </RdsBox>
        )}
      </RdsCollapse>
    </RdsBox>
  );
};

RdsCompAiToolTimeline.displayName = 'RdsCompAiToolTimeline';
export default RdsCompAiToolTimeline;
