import {
  Children,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { ButtonBase, CircularProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsCollapse from '../../raaghu-elements/rds-collapse/rds-collapse';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import { VisuallyHidden } from '../../raaghu-elements/shared/components/visually-hidden';
import './rds-comp-ai-task-card.scss';

export type RdsCompAiTaskCardState = 'working' | 'waiting' | 'done' | 'failed' | 'cancelled';

export interface RdsCompAiTaskCardLabels {
  working: string;
  waiting: string;
  done: string;
  failed: string;
  cancelled: string;
}

export interface RdsCompAiTaskCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'content'> {
  /** Task name shown in the card header. */
  label: string;
  /** Compact tag shown beside the label. */
  meta?: string;
  /** Visual and assistive state of the task. */
  state: RdsCompAiTaskCardState;
  /** Preformatted duration shown in the header (for example `4.2s`). */
  elapsed?: string;
  /** Controls rendered under the header while the task waits on the user. */
  actions?: ReactNode;
  /** Outcome text or content rendered below the header and transcript. */
  result?: ReactNode;
  /** Controls whether the transcript is visible. */
  open?: boolean;
  /** Initial open state when `open` is not set. @default false */
  defaultOpen?: boolean;
  /** Called when the header toggle changes the open state. */
  onOpenChange?: (open: boolean) => void;
  /** Transcript content; when present, the header becomes expandable. */
  children?: ReactNode;
  /** Accessible names for each task state. */
  labels?: Partial<RdsCompAiTaskCardLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiTaskCardLabels = {
  working: 'Working',
  waiting: 'Waiting',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

const StatusIcon = ({ state }: { state: RdsCompAiTaskCardState }) => {
  if (state === 'working') {
    return (
      <CircularProgress
        color="primary"
        size="var(--rds-comp-ai-task-card-status-size)"
        thickness={4}
        aria-hidden
      />
    );
  }
  const Icon =
    state === 'failed'
      ? ErrorOutlineIcon
      : state === 'cancelled'
        ? BlockIcon
        : state === 'waiting'
          ? HourglassEmptyIcon
          : CheckCircleOutlineIcon;
  return <Icon className="rds-comp-ai-task-card__status-icon" fontSize="inherit" aria-hidden="true" />;
};

type TaskCardHeaderContentProps = {
  label: string;
  meta?: string;
  state: RdsCompAiTaskCardState;
  elapsed?: string;
  hasTranscript: boolean;
  stateLabel: string;
};

const TaskCardHeaderContent = ({
  label,
  meta,
  state,
  elapsed,
  hasTranscript,
  stateLabel,
}: TaskCardHeaderContentProps) => (
  <>
    <span className="rds-comp-ai-task-card__status">
      <StatusIcon state={state} />
    </span>
    <span className="rds-comp-ai-task-card__summary">
      <RdsTypography component="span" className="rds-comp-ai-task-card__label">
        {label}
      </RdsTypography>
      {meta ? <span className="rds-comp-ai-task-card__meta-badge">{meta}</span> : null}
    </span>
    <span className="rds-comp-ai-task-card__trailing">
      {elapsed ? (
        <RdsTypography component="span" className="rds-comp-ai-task-card__elapsed">
          {elapsed}
        </RdsTypography>
      ) : null}
      {hasTranscript ? (
        <ExpandMoreIcon className="rds-comp-ai-task-card__chevron" fontSize="small" aria-hidden="true" />
      ) : null}
    </span>
    <VisuallyHidden>{stateLabel}</VisuallyHidden>
  </>
);

const RdsCompAiTaskCard = ({
  label,
  meta,
  state,
  elapsed,
  actions,
  result,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiTaskCardProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const transcriptId = useId();
  const hasTranscript = Children.count(children) > 0;
  const isOpenControlled = openProp !== undefined;
  const canToggle = hasTranscript && (!isOpenControlled || onOpenChange !== undefined);
  const stateLabel = labels[state];
  const [announcement, setAnnouncement] = useState(stateLabel);
  const prevState = useRef(state);

  useEffect(() => {
    if (prevState.current === state) return;
    prevState.current = state;
    setAnnouncement(stateLabel);
  }, [state, stateLabel]);

  const toggle = () => {
    if (!canToggle) return;
    const next = !open;
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  const headerClassName = 'rds-comp-ai-task-card__header';
  const headerContent = (
    <TaskCardHeaderContent
      label={label}
      meta={meta}
      state={state}
      elapsed={elapsed}
      hasTranscript={hasTranscript}
      stateLabel={stateLabel}
    />
  );

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      showTitle={false}
      showSubtext={false}
      showDescription={false}
      showIcon={false}
      className={clsx('rds-comp-ai-task-card', `rds-comp-ai-task-card--${state}`, className)}
      sx={sx}
      aria-busy={state === 'working' || undefined}
    >
      {hasTranscript ? (
        <ButtonBase
          component="button"
          type="button"
          className={headerClassName}
          aria-expanded={open}
          aria-controls={transcriptId}
          aria-disabled={!canToggle || undefined}
          tabIndex={canToggle ? 0 : -1}
          onClick={toggle}
        >
          {headerContent}
        </ButtonBase>
      ) : (
        <div className={clsx(headerClassName, 'rds-comp-ai-task-card__header--static')} role="group" aria-label={`${label} ${stateLabel}`}>
          {headerContent}
        </div>
      )}
      {actions ? <div className="rds-comp-ai-task-card__actions">{actions}</div> : null}
      {hasTranscript ? (
        <RdsCollapse hideToggle in={open} id={transcriptId} className="rds-comp-ai-task-card__transcript-wrap">
          <div className="rds-comp-ai-task-card__transcript">{children}</div>
        </RdsCollapse>
      ) : null}
      {result != null && result !== '' ? (
        <RdsTypography component="div" className="rds-comp-ai-task-card__result">
          {result}
        </RdsTypography>
      ) : null}
      <VisuallyHidden aria-live="polite">{announcement}</VisuallyHidden>
    </RdsCard>
  );
};

RdsCompAiTaskCard.displayName = 'RdsCompAiTaskCard';
export default RdsCompAiTaskCard;