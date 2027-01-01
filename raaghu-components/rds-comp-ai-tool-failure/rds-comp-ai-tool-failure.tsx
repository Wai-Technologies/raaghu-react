import { useEffect, useId, useRef, type HTMLAttributes, type Ref } from 'react';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import './rds-comp-ai-tool-failure.scss';

export interface RdsCompAiToolFailureLabels {
  retry: string;
  skip: string;
  error: string;
  retryTool: (name: string) => string;
  skipTool: (name: string) => string;
  attempt: (attempt: number, maxAttempts: number) => string;
}

export interface RdsCompAiToolFailureProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'content'> {
  name: string;
  target?: string;
  error: string;
  attempt?: number;
  maxAttempts?: number;
  retrying?: boolean;
  onRetry: () => void;
  onSkip?: () => void;
  labels?: Partial<RdsCompAiToolFailureLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiToolFailureLabels = {
  retry: 'Retry',
  skip: 'Skip',
  error: 'Error',
  retryTool: (name) => `Retry ${name}`,
  skipTool: (name) => `Skip ${name}`,
  attempt: (attempt, maxAttempts) => `Attempt ${attempt} of ${maxAttempts}`,
};

const RdsCompAiToolFailure = ({
  name,
  target,
  error,
  attempt,
  maxAttempts,
  retrying = false,
  onRetry,
  onSkip,
  labels: labelsProp,
  className,
  ref,
  ...rest
}: RdsCompAiToolFailureProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const titleId = useId();
  const retryRef = useRef<HTMLButtonElement>(null);
  const errorRef = useRef<HTMLPreElement>(null);
  const retried = useRef(false);
  const counted = attempt !== undefined && maxAttempts !== undefined;
  const lastAttempt = counted && attempt >= maxAttempts;

  useEffect(() => {
    if (retrying || !retried.current) return;
    retried.current = false;
    if (document.activeElement === document.body) (lastAttempt ? errorRef : retryRef).current?.focus();
  }, [retrying, lastAttempt]);

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      className={clsx('rds-comp-ai-tool-failure', className)}
      role="group"
      aria-labelledby={titleId}
      aria-busy={retrying || undefined}
    >
      <RdsBox className="rds-comp-ai-tool-failure__header">
        <ErrorOutlineIcon className="rds-comp-ai-tool-failure__icon" fontSize="small" aria-hidden="true" />
        <RdsBox component="span" id={titleId} className="rds-comp-ai-tool-failure__name">
          {name}
        </RdsBox>
        <RdsBox component="span" className="rds-comp-ai-tool-failure__target">
          {target}
        </RdsBox>
        {counted && (
          <RdsBox
            component="span"
            className="rds-comp-ai-tool-failure__attempt"
            role="img"
            aria-label={labels.attempt(attempt, maxAttempts)}
          >
            {attempt}/{maxAttempts}
          </RdsBox>
        )}
      </RdsBox>
      <RdsBox key={attempt} role="alert">
        <RdsBox
          component="pre"
          ref={errorRef}
          className="rds-comp-ai-tool-failure__error"
          role="group"
          aria-label={labels.error}
          tabIndex={0}
        >
          {error}
        </RdsBox>
      </RdsBox>
      <RdsBox className="rds-comp-ai-tool-failure__actions">
        {onSkip && (
          <RdsButton
            variant="transparent"
            size="small"
            textCase="unset"
            disabled={retrying}
            aria-label={labels.skipTool(name)}
            onClick={onSkip}
          >
            {labels.skip}
          </RdsButton>
        )}
        <RdsButton
          ref={retryRef}
          variant="outlined"
          size="small"
          textCase="unset"
          startIcon={<RefreshIcon aria-hidden="true" />}
          loading={retrying}
          disabled={retrying || lastAttempt}
          aria-label={labels.retryTool(name)}
          onClick={() => {
            retried.current = true;
            onRetry();
          }}
        >
          {labels.retry}
        </RdsButton>
      </RdsBox>
    </RdsCard>
  );
};

RdsCompAiToolFailure.displayName = 'RdsCompAiToolFailure';
export default RdsCompAiToolFailure;
