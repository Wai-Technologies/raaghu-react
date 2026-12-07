import { forwardRef, useState, type ReactNode } from 'react';
import {
  Accordion as MuiAccordion,
  AccordionSummary as MuiAccordionSummary,
  AccordionDetails as MuiAccordionDetails,
  type AccordionProps,
  type AccordionOwnProps,
  Typography
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import clsx from 'clsx';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-accordion.scss';

export interface RdsAccordionProps extends Omit<AccordionProps, 'children' | 'component'> {
  ShowLeftIcon?: boolean;
  changeleftIcon?: ReactNode;
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  defaultExpanded?: boolean;
  size?: 'small' | 'medium' | 'large';
  /** @deprecated Use `disabled` instead. */
  state?: 'default' | 'hover' | 'selected';
  accordionStyle?: 'border' | 'bottomline' | 'borderhide';
  animationDuration?: number;
}

const RdsAccordion = forwardRef<HTMLDivElement, RdsAccordionProps>(function RdsAccordion({
  ShowLeftIcon = true,
  changeleftIcon,
  title,
  children,
  icon,
  defaultExpanded = false,
  size = 'medium',
  state: stateProp,
  accordionStyle = 'border',
  animationDuration = 300,
  className,
  ...props
}, ref) {
  if (stateProp !== undefined) warnDeprecatedProp('RdsAccordion', 'state', '`disabled`');
  const state = stateProp ?? 'default';
  const [isHovered, setIsHovered] = useState(false);
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isDisabled = props.disabled;
  const isExpanded = typeof props.expanded === 'boolean' ? props.expanded : internalExpanded;

  const containerClassName = clsx(
    'rds-accordion__container',
    accordionStyle && `rds-accordion--${accordionStyle}`,
  );

  const accordionClassName = clsx(
    'rds-accordion',
    size && `rds-accordion--${size}`,
    accordionStyle && `rds-accordion--${accordionStyle}`,
    isExpanded && 'rds-accordion--expanded',
    !isDisabled && state === 'selected' && 'rds-accordion--selected',
    !isDisabled && state === 'hover' && isHovered && 'rds-accordion--hover',
    isDisabled && 'rds-accordion--disabled',
    className,
  );

  const accordionProps: Omit<AccordionProps, 'children'> = {
    ...props,
    className: accordionClassName,
    onChange: (event, expanded) => {
      setInternalExpanded(expanded);
      props.onChange?.(event, expanded);
    },
    onMouseEnter: (event) => {
      props.onMouseEnter?.(event);
      if (state === 'hover') {
        setIsHovered(true);
      }
    },
    onMouseLeave: (event) => {
      props.onMouseLeave?.(event);
      if (state === 'hover') {
        setIsHovered(false);
      }
    },
  };

  if (typeof props.expanded === 'boolean') {
    accordionProps.expanded = props.expanded;
  } else {
    (accordionProps as AccordionOwnProps).defaultExpanded = defaultExpanded;
  }

  return (
    <div className={containerClassName}>
      <MuiAccordion ref={ref} {...accordionProps}>
        <MuiAccordionSummary
          expandIcon={<ExpandMoreIcon />}
          className="rds-accordion__summary"
        >
          <div className="rds-accordion__header">
            {ShowLeftIcon && changeleftIcon !== null && (
              <span className="rds-accordion__icon">
                {changeleftIcon ?? icon ?? <AddIcon fontSize="small" />}
              </span>
            )}
            <Typography component="span" className="rds-accordion__title">
              {title}
            </Typography>
          </div>
      </MuiAccordionSummary>
      <MuiAccordionDetails className="rds-accordion__details">
        <div className="rds-accordion__details-panel">
          {children}
        </div>
      </MuiAccordionDetails>
    </MuiAccordion>
    </div>
  );
});

RdsAccordion.displayName = 'RdsAccordion';
export default RdsAccordion;
