import type { HTMLAttributes, Ref } from 'react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-message-branches.scss';

export interface RdsCompAiMessageBranchesLabels {
  group: string;
  previous: string;
  next: string;
  position: (current: number, total: number) => string;
}

export interface RdsCompAiMessageBranchesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  index: number;
  total: number;
  onIndexChange: (index: number) => void;
  labels?: Partial<RdsCompAiMessageBranchesLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiMessageBranchesLabels = {
  group: 'Response versions',
  previous: 'Show previous response',
  next: 'Show next response',
  position: (current, total) => `Response ${current} of ${total}`,
};

const RdsCompAiMessageBranches = ({
  index,
  total,
  onIndexChange,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiMessageBranchesProps) => {
  if (total <= 1) return null;
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const current = Math.min(Math.max(index, 0), total - 1);

  const steps = [
    { label: labels.previous, target: current - 1, Icon: ChevronLeftIcon },
    { label: labels.next, target: current + 1, Icon: ChevronRightIcon },
  ].map(({ label, target, Icon }) => {
    const disabled = target < 0 || target >= total;
    return (
      <RdsIconButton
        key={label}
        className="rds-comp-ai-message-branches__button"
        size="small"
        aria-label={label}
        aria-disabled={disabled || undefined}
        icon={<Icon />}
        onClick={disabled ? undefined : () => onIndexChange(target)}
      />
    );
  });

  return (
    <Box
      role="group"
      aria-label={labels.group}
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-message-branches', className)}
      sx={sx}
    >
      {steps[0]}
      <RdsTypography component="span" className="rds-comp-ai-message-branches__counter" aria-hidden="true">
        {current + 1} / {total}
      </RdsTypography>
      {steps[1]}
      <span className="rds-comp-ai-message-branches__status" role="status">
        {labels.position(current + 1, total)}
      </span>
    </Box>
  );
};

RdsCompAiMessageBranches.displayName = 'RdsCompAiMessageBranches';
export default RdsCompAiMessageBranches;
