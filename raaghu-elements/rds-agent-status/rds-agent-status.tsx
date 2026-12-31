import { type HTMLAttributes, type ReactNode, type Ref } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import PauseIcon from '@mui/icons-material/Pause';
import ReplayIcon from '@mui/icons-material/Replay';
import clsx from 'clsx';
import RdsBox from '../rds-box/rds-box';
import RdsTypography from '../rds-typography/rds-typography';
import VisuallyHidden from '../shared/components/visually-hidden';
import './rds-agent-status.scss';

export type RdsAgentStatusState = 'working' | 'waiting' | 'done' | 'failed';

const STATE_LABELS: Record<RdsAgentStatusState, string> = {
  working: 'Working',
  waiting: 'Waiting',
  done: 'Done',
  failed: 'Failed',
};

export interface RdsAgentStatusProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  state: RdsAgentStatusState;
  label: string;
  elapsed?: string;
  trailing?: ReactNode;
  ref?: Ref<HTMLSpanElement>;
}

const StatusIndicator = ({ state }: { state: RdsAgentStatusState }) => {
  if (state === 'done') {
    return <CheckIcon className="rds-agent-status__glyph" aria-hidden="true" />;
  }
  if (state === 'failed') {
    return <CloseIcon className="rds-agent-status__glyph" aria-hidden="true" />;
  }
  return (
    <span
      className={clsx(
        'rds-agent-status__dot',
        state === 'working' && 'rds-agent-status__dot--working',
        state === 'waiting' && 'rds-agent-status__dot--waiting',
      )}
      aria-hidden="true"
    />
  );
};

const DefaultTrailing = ({ state }: { state: RdsAgentStatusState }) => {
  const Icon = state === 'done' || state === 'failed' ? ReplayIcon : PauseIcon;
  return <Icon className="rds-agent-status__trailing-icon" aria-hidden="true" />;
};

const RdsAgentStatus = ({
  state,
  label,
  elapsed,
  trailing,
  className,
  ref,
  ...rest
}: RdsAgentStatusProps) => {
  const showElapsed =
    elapsed !== undefined && elapsed !== '' && state !== 'done' && state !== 'failed';

  return (
    <RdsBox
      {...rest}
      ref={ref}
      component="span"
      role="status"
      aria-live="polite"
      aria-busy={state === 'working' || undefined}
      className={clsx('rds-agent-status', `rds-agent-status--${state}`, className)}
    >
      <span className="rds-agent-status__leading">
        <StatusIndicator state={state} />
      </span>
      <VisuallyHidden>{STATE_LABELS[state]}</VisuallyHidden>
      <RdsTypography
        key={label}
        component="span"
        className="rds-agent-status__label"
      >
        {label}
      </RdsTypography>
      {showElapsed ? (
        <RdsTypography component="span" className="rds-agent-status__elapsed" aria-hidden="true">
          {elapsed}
        </RdsTypography>
      ) : null}
      <span className="rds-agent-status__trailing" aria-hidden="true">
        {trailing !== undefined ? trailing : <DefaultTrailing state={state} />}
      </span>
    </RdsBox>
  );
};

RdsAgentStatus.displayName = 'RdsAgentStatus';
export default RdsAgentStatus;