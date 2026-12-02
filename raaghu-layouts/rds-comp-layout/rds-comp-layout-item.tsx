import { type CSSProperties, type ReactNode } from 'react';
import { Box, BoxProps } from '@mui/material';
import type { Breakpoint } from '@mui/material/styles';
import clsx from 'clsx';

type ResponsiveValue<T> = T | Partial<Record<Breakpoint, T>>;

export interface RdsCompLayoutItemProps extends BoxProps {
  children?: ReactNode;
  /** CSS `flex` of the item; accepts a breakpoint object. */
  flex?: ResponsiveValue<CSSProperties['flex']>;
  /** CSS `order` of the item; accepts a breakpoint object. */
  order?: ResponsiveValue<CSSProperties['order']>;
  /** CSS `align-self` of the item; accepts a breakpoint object. */
  alignSelf?: ResponsiveValue<CSSProperties['alignSelf']>;
}

const RdsCompLayoutItem = ({
  children,
  className,
  flex,
  order,
  alignSelf,
  sx,
  ...props
}: RdsCompLayoutItemProps) => (
  <Box
    {...props}
    sx={[{ flex, order, alignSelf }, ...(Array.isArray(sx) ? sx : [sx])]}
    className={clsx('rds-layout-item', className)}
  >
    {children}
  </Box>
);

RdsCompLayoutItem.displayName = 'RdsCompLayoutItem';
export default RdsCompLayoutItem;
