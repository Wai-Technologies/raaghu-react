import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { CircularProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-approval-card.scss';

export type RdsAiApprovalStatus = 'request' | 'running' | 'done' | 'denied';

export interface RdsCompAiApprovalCardLabels {
  allowOnce: string;
  alwaysAllow: string;
  deny: string;
  command: string;
  running: string;
  done: string;
  denied: string;
}

type Action = 'deny' | 'alwaysAllow' | 'allowOnce';

export interface RdsCompAiApprovalCardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title' | 'content'> {
  title: string;
  subtitle?: string;
  description?: ReactNode;
  icon?: ReactNode;
  command?: string;
  details?: { label: string; value: ReactNode }[];
  status?: RdsAiApprovalStatus;
  variant?: 'default' | 'destructive';
  onAllowOnce: Decision;
  onAlwaysAllow?: Decision;
  onDeny: Decision;
  labels?: Partial<RdsCompAiApprovalCardLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiApprovalCardLabels = {
  allowOnce: 'Allow once',
  alwaysAllow: 'Always allow',
  deny: 'Deny',
  command: 'Command',
  running: 'Running',
  done: 'Done',
  denied: 'Denied',
};

export type Decision = () => void | Promise<void>;

export const useDecision = <K extends string>(answered: boolean) => {
  const [choice, setChoice] = useState<{ key: K; waiting: boolean }>();
  const statusRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const decided = useRef(false);
  if (answered && choice && !choice.waiting) setChoice(undefined);

  useEffect(() => {
    if (!decided.current || (!answered && choice)) return;
    if (answered) decided.current = false;
    if (document.activeElement === document.body) (answered ? statusRef : trigger).current?.focus();
  }, [answered, choice]);

  const decide = (key: K, handler: Decision) => {
    decided.current = true;
    trigger.current = document.activeElement as HTMLElement;
    const result = handler();
    const waiting = result instanceof Promise;
    setChoice({ key, waiting });
    if (waiting) result.finally(() => setChoice(undefined));
  };

  return { pending: choice?.waiting ? choice.key : undefined, chosen: !!choice, decide, statusRef };
};

export const StatusIcon = ({ status }: { status: Exclude<RdsAiApprovalStatus, 'request'> }) => {
  if (status === 'running') return <CircularProgress size="var(--rds-font-size-md)" color="inherit" aria-hidden="true" />;
  const Icon = status === 'done' ? CheckCircleOutlineIcon : BlockIcon;
  return <Icon fontSize="inherit" aria-hidden="true" />;
};

const RdsCompAiApprovalCard = ({
  title,
  subtitle,
  description,
  icon,
  command,
  details,
  status = 'request',
  variant = 'default',
  onAllowOnce,
  onAlwaysAllow,
  onDeny,
  labels: labelsProp,
  className,
  ref,
  ...rest
}: RdsCompAiApprovalCardProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const { pending, decide, statusRef } = useDecision<Action>(status !== 'request');
  const titleId = useId();
  const destructive = variant === 'destructive';
  const DefaultIcon = destructive ? WarningAmberIcon : ShieldOutlinedIcon;

  const actions: { key: Action; handler?: Decision; variant: 'transparent' | 'outlined' | 'filled' }[] = [
    { key: 'deny', handler: onDeny, variant: 'transparent' },
    { key: 'alwaysAllow', handler: onAlwaysAllow, variant: 'outlined' },
    { key: 'allowOnce', handler: onAllowOnce, variant: 'filled' },
  ];

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      className={clsx('rds-comp-ai-approval-card', `rds-comp-ai-approval-card--${variant}`, className)}
      role="group"
      aria-labelledby={titleId}
      aria-busy={status === 'running' || !!pending || undefined}
    >
      <div className="rds-comp-ai-approval-card__header">
        <span className="rds-comp-ai-approval-card__icon">{icon ?? <DefaultIcon aria-hidden="true" />}</span>
        <div>
          <RdsTypography component="div" id={titleId} className="rds-comp-ai-approval-card__title">
            {title}
          </RdsTypography>
          {subtitle && (
            <RdsTypography component="div" className="rds-comp-ai-approval-card__muted">
              {subtitle}
            </RdsTypography>
          )}
        </div>
      </div>
      {description && (
        <RdsTypography component="div" className="rds-comp-ai-approval-card__text">
          {description}
        </RdsTypography>
      )}
      {command && (
        <pre className="rds-comp-ai-approval-card__command" role="group" aria-label={labels.command} tabIndex={0}>
          {command}
        </pre>
      )}
      {!!details?.length && (
        <dl className="rds-comp-ai-approval-card__details">
          {details.map((detail) => (
            <div key={detail.label} className="rds-comp-ai-approval-card__detail">
              <dt className="rds-comp-ai-approval-card__muted">{detail.label}</dt>
              <dd className="rds-comp-ai-approval-card__text">{detail.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {status === 'request' && (
        <div className="rds-comp-ai-approval-card__actions">
          {actions.map(
            ({ key, handler, variant: buttonVariant }) =>
              handler && (
                <RdsButton
                  key={key}
                  variant={buttonVariant}
                  color={destructive && key === 'allowOnce' ? 'error' : 'primary'}
                  size="small"
                  textCase="unset"
                  loading={pending === key}
                  disabled={!!pending}
                  onClick={() => decide(key, handler)}
                >
                  {labels[key]}
                </RdsButton>
              ),
          )}
        </div>
      )}
      <div
        ref={statusRef}
        className={clsx('rds-comp-ai-approval-card__status', `rds-comp-ai-approval-card__status--${status}`)}
        role="status"
        tabIndex={-1}
      >
        {status !== 'request' && (
          <>
            <StatusIcon status={status} />
            {labels[status]}
          </>
        )}
      </div>
    </RdsCard>
  );
};

RdsCompAiApprovalCard.displayName = 'RdsCompAiApprovalCard';
export default RdsCompAiApprovalCard;
