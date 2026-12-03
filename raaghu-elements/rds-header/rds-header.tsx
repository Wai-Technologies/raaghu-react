import React, { type ReactNode } from 'react';
import { AppBar as MuiAppBar, IconButton, type AppBarProps, InputBase, Tabs, Tab, Box, MenuItem } from '@mui/material';
import { ProfileMenu, type ProfileMenuItem } from './ProfileMenu';
import ClearIcon from '@mui/icons-material/Clear';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import Person from '@mui/icons-material/Person';
import clsx from 'clsx';
import './rds-header.scss';

export interface RdsHeaderProps extends Omit<AppBarProps, 'component'> {
  title?: string;
  logo?: ReactNode;
  onMenuClick?: () => void;
  showMenuButton?: boolean;
  actions?: ReactNode;
  userName?: string;
  userShortName?: string;
  userEmail?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  tabs?: Array<string | { label: string; [key: string]: unknown }>;
  tabValue?: number;
  onTabChange?: (value: number) => void;
  profileMenuItems?: ProfileMenuItem[];
  subHeader?: ReactNode;
  children?: ReactNode;
}
const RdsHeader = React.forwardRef<HTMLElement, RdsHeaderProps>(function RdsHeader({
  title,
  logo,
  onMenuClick,
  showMenuButton = false,
  actions,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  tabs,
  tabValue,
  onTabChange,
  subHeader,
  children,
  userName,
  userShortName,
  userEmail,
  profileMenuItems,
  ...props
}, ref) {
  const colorClass =
    props.color === 'primary' ? 'rds-header--primary' :
    props.color === 'secondary' ? 'rds-header--secondary' :
    props.color === 'transparent' ? 'rds-header--transparent' :
    undefined;
  return (
    <MuiAppBar
      {...props}
      ref={ref}
      className={clsx(
        'rds-header',
        colorClass,
        showMenuButton && 'rds-header--has-menu-button',
        props.className,
      )}
      color={props.color === 'transparent' ? 'transparent' : 'default'}
      elevation={0}
    >
      <div className="rds-header__toolbar">
        {showMenuButton && (
          <IconButton
            edge="start"
            color="inherit"
            aria-label="menu"
            onClick={onMenuClick}
            className="rds-header__menu-button"
          >
            <MenuIcon />
          </IconButton>
        )}
        {logo && (
          <span className="rds-header__logo">{logo}</span>
        )}
        <span className="rds-header__title">{title}</span>
        {typeof searchValue === 'string' && typeof onSearchChange === 'function' && (
          <div className="rds-header__search-wrapper">
            <InputBase
              className="rds-header__search"
              placeholder={searchPlaceholder || 'Search…'}
              value={searchValue}
              onChange={e => onSearchChange(e.target.value)}
            />
            {searchValue && (
              <IconButton
                className="rds-header__search-clear"
                size="small"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            )}
          </div>
        )}
        {userName && userShortName && userEmail ? (
          <span className="rds-header__actions">
            <ProfileMenu
              variant="compact"
              name={userName}
              shortName={userShortName}
              email={userEmail}
              menuItems={profileMenuItems ?? [
                { label: 'My Profile', icon: <Person /> },
                { label: 'Logout', icon: <LogoutIcon />, sx: { color: 'var(--rds-error-main)' } },
              ]}
            />
          </span>
        ) : (
          actions && <span className="rds-header__actions">{actions}</span>
        )}
        {children}
      </div>
      {Array.isArray(tabs) && typeof tabValue === 'number' && typeof onTabChange === 'function' && (
        <Tabs
          className="rds-header__tabs"
          value={tabValue}
          onChange={(_, v) => onTabChange(v)}
          textColor="primary"
          indicatorColor="primary"
        >
          {tabs.map((tab, idx) =>
            typeof tab === 'string' ? (
              <Tab key={`${tab}-${idx}`} label={tab} />
            ) : (
              <Tab key={(tab as { value?: string | number }).value ?? `${tab.label}-${idx}`} {...(tab as React.ComponentProps<typeof Tab>)} />
            )
          )}
        </Tabs>
      )}
      {subHeader && (
        <div className="rds-header__sub-header">{subHeader}</div>
      )}
    </MuiAppBar>
  );
});
RdsHeader.displayName = 'RdsHeader';
export default RdsHeader;
