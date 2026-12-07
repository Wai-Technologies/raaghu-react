import * as React from 'react';
import { Tooltip as MuiTooltip, type TooltipProps } from '@mui/material';
import clsx from 'clsx';
import { mergeSx } from '../shared/utils/styling-props';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-tooltip.scss';
export interface RdsTooltipProps extends  Omit<TooltipProps,'style'> {
  children: React.ReactElement;
  style?:
    | 'top'
    | 'bottom'
    | 'left'
    | 'right'
    | 'top-start'
    | 'top-end'
    | 'bottom-start'
    | 'bottom-end'
    | 'left-start'
    | 'left-end'
    | 'right-start'
    | 'right-end';
  className?: string;
  popperClassName?: string;
  tooltipStyle?: React.CSSProperties;
  arrow?: boolean;
  label?: React.ReactNode;
  /** Storybook helper: whether to wrap children in a span (default is always true internally) */
  wrapper?: boolean;
}

const RdsTooltip = React.forwardRef<HTMLSpanElement, RdsTooltipProps>(function RdsTooltip({
  children,
  style,
  title,
  label,
  className,
  popperClassName,
  placement: placementProp,
  tooltipStyle,
  arrow = false,
  wrapper: _wrapper,
  sx,
  ...props
}, ref) {
  if (typeof style === 'string') warnDeprecatedProp('RdsTooltip', 'style', '`placement`');
  const placement = placementProp ?? (typeof style === 'string' ? style : 'top');
  const tooltipClass = clsx(
    'rds-tooltip',
    `rds-tooltip--${placement.replace(/-.*/, '')}`,
    className,
    popperClassName
  );

  const customStyle = {
    ...(tooltipStyle || {}),
  } as React.CSSProperties;

  return (
    <MuiTooltip
      title={title ?? label}
      placement={placement}
      arrow={arrow}
      classes={{ popper: tooltipClass }}
      sx={mergeSx(customStyle, sx)}
      {...props}
      ref={ref}
    >
      <span className="rds-tooltip__wrapper">{children}</span>
    </MuiTooltip>
  );
});
RdsTooltip.displayName = 'RdsTooltip';
export default RdsTooltip;

