import React from 'react';
import {
  Backdrop as MuiBackdrop,
  BackdropProps,
  CircularProgress
} from '@mui/material';

export interface RdsBackdropProps extends Omit<BackdropProps, 'open' | 'ref'> {
  loading?: boolean;
  loadingComponent?: React.ReactNode;
  open?: boolean;
}

const RdsBackdrop = React.forwardRef<HTMLDivElement, RdsBackdropProps>(function RdsBackdrop({
  loading = false,
  loadingComponent,
  children,
  open,
  className = '',
  ...props
}, ref) {
  const isOpen = open !== undefined ? open : loading;

  const resolvedLoadingComponent =
    loadingComponent != null && React.isValidElement(loadingComponent)
      ? loadingComponent
      : <CircularProgress color="inherit" />;

  const content = loading ? resolvedLoadingComponent : children;

  const backdropClassName = `rds-backdrop ${className}`.trim();

  const { sx, ...restProps } = props as { sx?: BackdropProps['sx'] } & typeof props;

  const backdropSx = {
    '&.rds-backdrop': {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 'var(--rds-z-index-overlay, 1300)',
      backgroundColor: 'var(--rds-overlay-dark)',
      color: 'var(--rds-neutral-0)',
    },
    '.dark-theme &.rds-backdrop, [data-theme="dark"] &.rds-backdrop': {
      backgroundColor: 'var(--rds-overlay-semi)',
    },
    ...sx
  };

  return (
    <MuiBackdrop ref={ref} open={isOpen} className={backdropClassName} sx={backdropSx} {...restProps}>
      {content}
    </MuiBackdrop>
  );
});

RdsBackdrop.displayName = 'RdsBackdrop';
export default RdsBackdrop;
                             