import { useId, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box, ButtonBase, CircularProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsCollapse from '../../raaghu-elements/rds-collapse/rds-collapse';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import type { RdsAiToolStatus } from '../ai-shared/types';
import './rds-comp-ai-tool-call.scss';

export interface RdsCompAiToolCallLabels {
  running: string;
  complete: string;
  error: string;
  request: string;
  result: string;
}

export interface RdsCompAiToolCallProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  name: string;
  title?: string;
  status: RdsAiToolStatus;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  failure?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<RdsCompAiToolCallLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiToolCallLabels = {
  running: 'Running',
  complete: 'Completed',
  error: 'Failed',
  request: 'Request',
  result: 'Result',
};

const format = (value: unknown) => {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
};

const mainInput = (input: unknown) => {
  if (typeof input === 'string') return input;
  if (!input || typeof input !== 'object') return undefined;
  return Object.values(input).find((value): value is string => typeof value === 'string');
};

const StatusIcon = ({ status }: { status: RdsAiToolStatus }) => {
  if (status === 'running') return <CircularProgress size="var(--rds-font-size-md)" color="inherit" aria-hidden="true" />;
  const Icon = status === 'error' ? ErrorOutlineIcon : CheckCircleOutlineIcon;
  return <Icon fontSize="inherit" aria-hidden="true" />;
};

const RdsCompAiToolCall = ({
  name,
  title,
  status,
  input,
  output,
  errorText,
  failure,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiToolCallProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const contentId = useId();
  const summary = mainInput(input);
  const sections = [
    { label: labels.request, value: input },
    { label: labels.result, value: output },
  ].filter((section) => section.value !== undefined);

  const toggle = () => {
    setOwnOpen(!open);
    onOpenChange?.(!open);
  };

  return (
    <Box
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-tool-call', `rds-comp-ai-tool-call--${status}`, className)}
      sx={sx}
      aria-busy={status === 'running' || undefined}
    >
      <ButtonBase
        className="rds-comp-ai-tool-call__header"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
      >
        <span className="rds-comp-ai-tool-call__status">
          <StatusIcon status={status} />
        </span>
        <RdsTypography component="span" className="rds-comp-ai-tool-call__title">
          {title ?? name}
        </RdsTypography>
        <RdsTypography component="span" className="rds-comp-ai-tool-call__summary">
          {summary}
        </RdsTypography>
        <span className="rds-comp-ai-tool-call__hidden">{labels[status]}</span>
        <ExpandMoreIcon className="rds-comp-ai-tool-call__arrow" fontSize="inherit" aria-hidden="true" />
      </ButtonBase>
      {status === 'error' &&
        (failure ??
          (errorText && (
            <RdsTypography component="div" className="rds-comp-ai-tool-call__error">
              {errorText}
            </RdsTypography>
          )))}
      <RdsCollapse hideToggle in={open} id={contentId}>
        {sections.map((section) => (
          <div key={section.label} className="rds-comp-ai-tool-call__section">
            <RdsTypography component="div" className="rds-comp-ai-tool-call__label">
              {section.label}
            </RdsTypography>
            <pre className="rds-comp-ai-tool-call__value" role="group" aria-label={section.label} tabIndex={0}>
              {format(section.value)}
            </pre>
          </div>
        ))}
      </RdsCollapse>
    </Box>
  );
};

RdsCompAiToolCall.displayName = 'RdsCompAiToolCall';
export default RdsCompAiToolCall;
