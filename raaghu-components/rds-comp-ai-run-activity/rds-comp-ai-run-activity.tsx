import { useId, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { ButtonBase, CircularProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCollapse from '../../raaghu-elements/rds-collapse/rds-collapse';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsCompAiToolCall, { type RdsCompAiToolCallProps } from '../rds-comp-ai-tool-call/rds-comp-ai-tool-call';
import './rds-comp-ai-run-activity.scss';

export type RdsAiRunStatus = 'running' | 'needs-input' | 'complete' | 'cancelled' | 'failed' | 'incomplete';

export interface RdsAiRunEntry {
  id: string;
  note?: string;
  tool?: Pick<RdsCompAiToolCallProps, 'name' | 'title' | 'status' | 'input' | 'output' | 'errorText'>;
}

export interface RdsCompAiRunActivityLabels {
  running: string;
  needsInput: string;
  complete: string;
  workedFor: string;
  cancelled: string;
  failed: string;
  incomplete: string;
}

export interface RdsCompAiRunActivityProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color'> {
  children?: ReactNode;
  status: RdsAiRunStatus;
  entries?: RdsAiRunEntry[];
  duration?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<RdsCompAiRunActivityLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiRunActivityLabels = {
  running: 'Working',
  needsInput: 'Needs your input',
  complete: 'Completed',
  workedFor: 'Worked for',
  cancelled: 'Cancelled',
  failed: 'Failed',
  incomplete: 'Incomplete',
};

const formatDuration = (duration: number) => {
  const total = Math.round(duration);
  const minutes = Math.floor(total / 60);
  return minutes ? `${minutes}m ${total % 60}s` : `${total}s`;
};

const StatusIcon = ({ status }: { status: RdsAiRunStatus }) => {
  if (status === 'running') return <CircularProgress size="var(--rds-font-size-md)" color="inherit" aria-hidden="true" />;
  if (status === 'failed') return <ErrorOutlineIcon fontSize="inherit" aria-hidden="true" />;
  if (status === 'needs-input') return <HelpOutlineIcon fontSize="inherit" aria-hidden="true" />;
  return null;
};

const RdsCompAiRunActivity = ({
  children,
  status,
  entries = [],
  duration,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiRunActivityProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const contentId = useId();
  const latest = entries.at(-1);
  const statusText = labels[status === 'needs-input' ? 'needsInput' : status];
  let summary = statusText;
  if (status === 'complete' && duration !== undefined) summary = `${labels.workedFor} ${formatDuration(duration)}`;
  if (status === 'running') summary = latest?.note ?? latest?.tool?.title ?? latest?.tool?.name ?? statusText;

  const toggle = () => {
    setOwnOpen(!open);
    onOpenChange?.(!open);
  };

  const row = (
    <>
      <span className="rds-comp-ai-run-activity__status">
        <StatusIcon status={status} />
      </span>
      <RdsTypography component="span" className="rds-comp-ai-run-activity__summary">
        {summary}
      </RdsTypography>
    </>
  );

  return (
    <RdsBox {...rest} className={clsx('rds-comp-ai-run-activity', `rds-comp-ai-run-activity--${status}`, className)}>
      {entries.length ? (
        <ButtonBase
          className="rds-comp-ai-run-activity__header"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={toggle}
        >
          <ChevronRightIcon className="rds-comp-ai-run-activity__arrow" fontSize="inherit" aria-hidden="true" />
          {row}
        </ButtonBase>
      ) : (
        <RdsBox className="rds-comp-ai-run-activity__header">{row}</RdsBox>
      )}
      <span className="rds-comp-ai-run-activity__hidden" role="status">
        {statusText}
      </span>
      {!!entries.length && (
        <RdsCollapse hideToggle in={open} id={contentId}>
          <RdsBox className="rds-comp-ai-run-activity__entries">
            {entries.map(({ id, note, tool }) => (
              <RdsBox key={id} className="rds-comp-ai-run-activity__entry">
                {note && (
                  <RdsTypography component="div" className="rds-comp-ai-run-activity__note">
                    {note}
                  </RdsTypography>
                )}
                {tool && <RdsCompAiToolCall {...tool} />}
              </RdsBox>
            ))}
          </RdsBox>
        </RdsCollapse>
      )}
      {children && (
        <RdsTypography component="div" className="rds-comp-ai-run-activity__answer">
          {children}
        </RdsTypography>
      )}
    </RdsBox>
  );
};

RdsCompAiRunActivity.displayName = 'RdsCompAiRunActivity';
export default RdsCompAiRunActivity;
