import type { ElementType, MouseEventHandler, ReactNode } from 'react';
import { Link as MuiLink, type LinkProps, type LinkTypeMap } from '@mui/material';
import OpenInNew from '@mui/icons-material/OpenInNew';
import clsx from 'clsx';
import '../shared/components/visually-hidden.scss';
import './rds-link.scss';

export type RdsLinkProps<C extends ElementType = LinkTypeMap['defaultComponent']> = LinkProps<
  C,
  {
    component?: C;
    size?: 'small' | 'medium' | 'large';
    startIcon?: ReactNode;
    endIcon?: ReactNode;
    external?: boolean;
    externalLabel?: string;
    disabled?: boolean;
  }
>;

const PALETTE_COLORS = ['primary', 'secondary', 'error', 'info', 'success', 'warning'];

type AnchorLinkProps = RdsLinkProps & { to?: unknown };

const RdsLink = <C extends ElementType = LinkTypeMap['defaultComponent']>(props: RdsLinkProps<C>) => {
  const {
    children,
    className,
    color = 'primary',
    underline = 'always',
    size,
    startIcon,
    endIcon,
    external = false,
    externalLabel = 'opens in new tab',
    disabled = false,
    component = 'a',
    href,
    to,
    target,
    rel,
    onClick,
    tabIndex,
    sx,
    ...rest
  } = props as AnchorLinkProps & { component?: ElementType };

  const trailingIcon = endIcon === undefined && external ? <OpenInNew /> : endIcon;
  const paletteColor = PALETTE_COLORS.find(name => name === color);
  const colorSx = paletteColor && {
    color: `var(--rds-link-color-${paletteColor})`,
    ...(paletteColor === 'primary' && { '&:visited': { color: 'var(--rds-link-visited-color)' } }),
  };
  const navigationProps = disabled
    ? { component: 'span', role: 'link', 'aria-disabled': true }
    : {
        component,
        to,
        href,
        target: external ? '_blank' : target,
        rel: external ? clsx(rel, 'noopener noreferrer') : rel,
        onClick: onClick as MouseEventHandler | undefined,
        tabIndex,
      };
  const renderIcon = (icon: ReactNode, position: 'start' | 'end') =>
    icon && <span className={`rds-link__icon rds-link__icon--${position}`} aria-hidden="true">{icon}</span>;

  return (
    <MuiLink
      {...rest}
      {...navigationProps}
      color={color}
      sx={[colorSx || {}, ...(Array.isArray(sx) ? sx : [sx])]}
      underline={underline}
      className={clsx(
        'rds-link',
        paletteColor && 'rds-link--palette',
        size && `rds-link--${size}`,
        disabled && 'rds-link--disabled',
        className,
      )}
    >
      {renderIcon(startIcon, 'start')}
      {children}
      {renderIcon(trailingIcon, 'end')}
      {external && !disabled && <span className="rds-visually-hidden"> ({externalLabel})</span>}
    </MuiLink>
  );
};

RdsLink.displayName = 'RdsLink';
export default RdsLink;
