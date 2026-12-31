import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import StopIcon from '@mui/icons-material/Stop';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsTag from '../../raaghu-elements/rds-tag/rds-tag';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-stopped-run.scss';

export interface RdsCompAiStoppedRunLabels {
  continue: string;
  discard: string;
}

export interface RdsCompAiStoppedRunProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'role'> {
  reason?: string;
  onContinue?: () => void;
  onDiscard?: () => void;
  loading?: boolean;
  labels?: Partial<RdsCompAiStoppedRunLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiStoppedRunLabels = {
  continue: 'Continue',
  discard: 'Discard',
};

const RdsCompAiStoppedRun = ({
  children,
  reason = 'Stopped by you',
  onContinue,
  onDiscard,
  loading,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiStoppedRunProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const reasonId = useId();
  const actions: { key: string; onClick?: () => void; label: string; loading?: boolean; icon?: ReactNode }[] = [
    { key: 'continue', onClick: onContinue, label: labels.continue, loading, icon: <ArrowForwardIcon aria-hidden /> },
    { key: 'discard', onClick: onDiscard, label: labels.discard },
  ];

  return (
    <RdsBox {...rest} className={clsx('rds-comp-ai-stopped-run', className)} role="group" aria-labelledby={reasonId}>
      {children && (
        <RdsTypography component="div" className="rds-comp-ai-stopped-run__content">
          {children}
          <span className="rds-comp-ai-stopped-run__cursor" aria-hidden="true" />
        </RdsTypography>
      )}
      <RdsBox className="rds-comp-ai-stopped-run__footer">
        <RdsTag
          id={reasonId}
          className="rds-comp-ai-stopped-run__reason"
          size="small"
          icon={<StopIcon aria-hidden />}
          label={reason}
        />
        {(onContinue || onDiscard) && (
          <RdsBox className="rds-comp-ai-stopped-run__actions">
            {actions.map(
              (action) =>
                action.onClick && (
                  <RdsButton
                    key={action.key}
                    className={`rds-comp-ai-stopped-run__${action.key}`}
                    variant="transparent"
                    size="small"
                    textCase="unset"
                    endIcon={action.icon}
                    loading={action.loading}
                    disabled={loading}
                    onClick={action.onClick}
                  >
                    {action.label}
                  </RdsButton>
                ),
            )}
          </RdsBox>
        )}
      </RdsBox>
    </RdsBox>
  );
};

RdsCompAiStoppedRun.displayName = 'RdsCompAiStoppedRun';
export default RdsCompAiStoppedRun;
