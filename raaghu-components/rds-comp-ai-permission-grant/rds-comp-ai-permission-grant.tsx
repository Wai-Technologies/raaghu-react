import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import { StatusIcon, useDecision, type Decision } from '../rds-comp-ai-approval-card/rds-comp-ai-approval-card';
import './rds-comp-ai-permission-grant.scss';

export type RdsAiPermissionStatus = 'request' | 'processing' | 'session' | 'always' | 'denied';

export interface RdsCompAiPermissionGrantLabels {
  deny: string;
  session: string;
  always: string;
  grants: string;
  requestedBy: (requester: string) => string;
  processing: string;
  grantedSession: string;
  grantedAlways: string;
  denied: string;
}

type Action = 'deny' | 'session' | 'always';

export interface RdsCompAiPermissionGrantProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title' | 'content'> {
  title: string;
  requester?: string;
  grants?: string[];
  icon?: ReactNode;
  status?: RdsAiPermissionStatus;
  onDeny: Decision;
  onAllowSession: Decision;
  onAllowAlways?: Decision;
  labels?: Partial<RdsCompAiPermissionGrantLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiPermissionGrantLabels = {
  deny: 'Deny',
  session: 'This session',
  always: 'Always',
  grants: 'This grants',
  requestedBy: (requester) => `Requested by ${requester}`,
  processing: 'Processing',
  grantedSession: 'Granted: this session',
  grantedAlways: 'Granted: always',
  denied: 'Denied',
};

const RdsCompAiPermissionGrant = ({
  title,
  requester,
  grants,
  icon,
  status = 'request',
  onDeny,
  onAllowSession,
  onAllowAlways,
  labels: labelsProp,
  className,
  ref,
  ...rest
}: RdsCompAiPermissionGrantProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const { pending, chosen, decide, statusRef } = useDecision<Action>(status !== 'request');
  const titleId = useId();
  const grantsId = useId();
  const results = {
    processing: labels.processing,
    session: labels.grantedSession,
    always: labels.grantedAlways,
    denied: labels.denied,
  };

  const actions: { key: Action; handler?: Decision; variant: 'transparent' | 'outlined' | 'filled' }[] = [
    { key: 'deny', handler: onDeny, variant: 'transparent' },
    { key: 'session', handler: onAllowSession, variant: 'outlined' },
    { key: 'always', handler: onAllowAlways, variant: 'filled' },
  ];

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      className={clsx('rds-comp-ai-permission-grant', className)}
      role="group"
      aria-labelledby={titleId}
      aria-busy={status === 'processing' || !!pending || undefined}
    >
      <RdsBox className="rds-comp-ai-permission-grant__header">
        <RdsBox component="span" className="rds-comp-ai-permission-grant__icon">
          {icon ?? <ShieldOutlinedIcon aria-hidden="true" />}
        </RdsBox>
        <RdsBox>
          <RdsBox id={titleId} className="rds-comp-ai-permission-grant__title">
            {title}
          </RdsBox>
          {requester && (
            <RdsBox className="rds-comp-ai-permission-grant__muted">{labels.requestedBy(requester)}</RdsBox>
          )}
        </RdsBox>
      </RdsBox>
      {!!grants?.length && (
        <RdsBox>
          <RdsBox id={grantsId} className="rds-comp-ai-permission-grant__caption">
            {labels.grants}
          </RdsBox>
          <RdsBox component="ul" className="rds-comp-ai-permission-grant__list" aria-labelledby={grantsId}>
            {grants.map((grant) => (
              <RdsBox component="li" key={grant} className="rds-comp-ai-permission-grant__muted">
                {grant}
              </RdsBox>
            ))}
          </RdsBox>
        </RdsBox>
      )}
      {status === 'request' && (
        <RdsBox className="rds-comp-ai-permission-grant__actions">
          {actions.map(
            ({ key, handler, variant }) =>
              handler && (
                <RdsButton
                  key={key}
                  variant={variant}
                  size="small"
                  textCase="unset"
                  loading={pending === key}
                  disabled={chosen}
                  onClick={() => decide(key, handler)}
                >
                  {labels[key]}
                </RdsButton>
              ),
          )}
        </RdsBox>
      )}
      <RdsBox
        ref={statusRef}
        className={clsx('rds-comp-ai-permission-grant__status', `rds-comp-ai-permission-grant__status--${status}`)}
        role="status"
        tabIndex={-1}
      >
        {status !== 'request' && (
          <>
            <StatusIcon status={status === 'processing' ? 'running' : status === 'denied' ? 'denied' : 'done'} />
            {results[status]}
          </>
        )}
      </RdsBox>
    </RdsCard>
  );
};

RdsCompAiPermissionGrant.displayName = 'RdsCompAiPermissionGrant';
export default RdsCompAiPermissionGrant;
