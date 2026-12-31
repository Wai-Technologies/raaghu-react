import { useState, type HTMLAttributes, type Ref } from 'react';
import { Box, LinearProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsToggleButton from '../../raaghu-elements/rds-toggle-button/rds-toggle-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-reasoning-effort.scss';

export interface RdsAiReasoningLevel {
  value: string;
  label: string;
  budget: number;
}

export interface RdsCompAiReasoningEffortLabels {
  title: string;
  usage: string;
  valueText: (spent: number, budget: number) => string;
}

export interface RdsCompAiReasoningEffortProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'onChange' | 'defaultValue'> {
  levels: RdsAiReasoningLevel[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  spent?: number;
  disabled?: boolean;
  labels?: Partial<RdsCompAiReasoningEffortLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiReasoningEffortLabels = {
  title: 'Reasoning effort',
  usage: 'Reasoning budget used',
  valueText: (spent, budget) => `${spent.toLocaleString()} of ${budget.toLocaleString()}`,
};

const RdsCompAiReasoningEffort = ({
  levels,
  value: valueProp,
  defaultValue,
  onChange,
  spent = 0,
  disabled = false,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiReasoningEffortProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownValue, setOwnValue] = useState(defaultValue);
  const active = levels.find((level) => level.value === (valueProp ?? ownValue)) ?? levels[0];
  if (!active) return null;

  const readOnly = !onChange;
  const percent = active.budget > 0 ? Math.min(Math.max((spent / active.budget) * 100, 0), 100) : 0;

  return (
    <Box
      {...rest}
      ref={ref}
      className={clsx(
        'rds-comp-ai-reasoning-effort',
        readOnly && 'rds-comp-ai-reasoning-effort--read-only',
        className,
      )}
      sx={sx}
    >
      <RdsToggleButton
        className="rds-comp-ai-reasoning-effort__levels"
        aria-label={labels.title}
        aria-disabled={readOnly || disabled || undefined}
        options={levels}
        value={active.value}
        required
        disabled={disabled}
        color="primary"
        onChange={(_, next) => {
          if (readOnly) return;
          setOwnValue(next as string);
          onChange(next as string);
        }}
      />
      <RdsTypography component="span" className="rds-comp-ai-reasoning-effort__usage">
        {spent.toLocaleString()} / {active.budget.toLocaleString()}
      </RdsTypography>
      <LinearProgress
        className="rds-comp-ai-reasoning-effort__bar"
        variant="determinate"
        value={percent}
        aria-label={labels.usage}
        aria-valuetext={labels.valueText(spent, active.budget)}
      />
    </Box>
  );
};

RdsCompAiReasoningEffort.displayName = 'RdsCompAiReasoningEffort';
export default RdsCompAiReasoningEffort;
