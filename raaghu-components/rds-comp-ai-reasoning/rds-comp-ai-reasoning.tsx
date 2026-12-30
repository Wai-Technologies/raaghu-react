import { useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PsychologyOutlinedIcon from '@mui/icons-material/PsychologyOutlined';
import { Box, ButtonBase } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsCollapse from '../../raaghu-elements/rds-collapse/rds-collapse';
import RdsStepper from '../../raaghu-elements/rds-stepper/rds-stepper';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-reasoning.scss';

export interface RdsAiReasoningStep {
  title: string;
  content?: ReactNode;
}

export interface RdsCompAiReasoningProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  children?: ReactNode;
  label?: string;
  variant?: 'outline' | 'ghost' | 'muted';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  streaming?: boolean;
  duration?: number;
  steps?: RdsAiReasoningStep[];
  activeStep?: number;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const RdsCompAiReasoning = ({
  children,
  label = 'Reasoning',
  variant = 'outline',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  streaming = false,
  duration,
  steps,
  activeStep,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiReasoningProps) => {
  const [userOpen, setUserOpen] = useState<boolean>();
  const open = openProp ?? userOpen ?? (streaming || defaultOpen);
  const contentId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (streaming && open && element) element.scrollTop = element.scrollHeight;
  }, [streaming, open, children, steps, activeStep]);

  const toggle = () => {
    setUserOpen(!open);
    onOpenChange?.(!open);
  };

  return (
    <Box
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-reasoning', `rds-comp-ai-reasoning--${variant}`, className)}
      sx={sx}
      aria-busy={streaming || undefined}
    >
      <ButtonBase
        className="rds-comp-ai-reasoning__header"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
      >
        <PsychologyOutlinedIcon fontSize="inherit" aria-hidden="true" />
        <RdsTypography
          component="span"
          className={clsx('rds-comp-ai-reasoning__label', streaming && 'rds-comp-ai-reasoning__label--shimmer')}
        >
          {duration === undefined ? label : `${label} (${duration}s)`}
        </RdsTypography>
        <ExpandMoreIcon className="rds-comp-ai-reasoning__arrow" fontSize="inherit" aria-hidden="true" />
      </ButtonBase>
      <RdsCollapse hideToggle in={open} id={contentId}>
        <div
          ref={scrollRef}
          className="rds-comp-ai-reasoning__content"
          role="group"
          aria-label={label}
          tabIndex={0}
        >
          {children && (
            <RdsTypography component="div" className="rds-comp-ai-reasoning__text">
              {children}
            </RdsTypography>
          )}
          {!!steps?.length && (
            <RdsStepper
              orientation="vertical"
              activeStep={activeStep ?? (streaming ? steps.length - 1 : steps.length)}
              steps={steps.map(({ title, content }) => ({ label: title, content }))}
            />
          )}
        </div>
      </RdsCollapse>
    </Box>
  );
};

RdsCompAiReasoning.displayName = 'RdsCompAiReasoning';
export default RdsCompAiReasoning;
