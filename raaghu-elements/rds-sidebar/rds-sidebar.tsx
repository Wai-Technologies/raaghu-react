import { Fragment, isValidElement, useState, type ReactNode } from 'react';
import {
  Drawer as MuiDrawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  type DrawerProps,
  type SxProps,
  type Theme,
} from '@mui/material';
import RdsAvatar from '../rds-avatar/rds-avatar';
import RdsSearch from '../rds-search/rds-search';
import RdsTooltip from '../rds-tooltip/rds-tooltip';
import clsx from 'clsx';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import { useRaaghuLogoSrc } from '../shared/hooks/useRaaghuLogoSrc';
import './rds-sidebar.scss';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';

const EMPTY_ARRAY: never[] = [];

/** Use only values that React can render as children (guards Storybook `{}` controls). */
const asReactNode = (value: ReactNode): ReactNode => {
  if (value == null || typeof value === 'boolean') return undefined;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
    return value;
  }
  if (isValidElement(value)) return value;
  if (Array.isArray(value)) {
    const safe = value
      .map((item) => asReactNode(item as ReactNode))
      .filter((item) => item !== undefined);
    return safe.length > 0 ? safe : undefined;
  }
  return undefined;
};



/** A single navigation entry in {@link RdsSidebar}. */
export interface RdsSidebarItem {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  /** Marks the item as the current one. */
  selected?: boolean;
  /** @deprecated Use `selected` instead. */
  active?: boolean;
  disabled?: boolean;
  typeOf?: 'collapse' | 'expanded' | 'fixed';
  platform?: 'abp-list' | 'anz-list';
  children?: RdsSidebarItem[];
  /** Optional navigation path (alias used by some consumers). */
  path?: string;
  /** Optional href for link-style items. */
  href?: string;
}

/** Props for {@link RdsSidebar}. */
export interface RdsSidebarProps extends Omit<DrawerProps, 'children' | 'component'> {
  /** Navigation items. */
  items: RdsSidebarItem[];
  /** @deprecated Use `open`. */
  isOpen?: boolean;
  /** Whether the sidebar is open (MUI Drawer prop). Takes precedence over `isOpen`. */
  open?: boolean;
  /** Called when the drawer requests to close. */
  onClose?: () => void;
  /** Expanded width in px. Widths below 200 render icon-only. */
  width?: number;
  /** Shows the search box. */
  showSearch?: boolean;
  /** Controlled search text. */
  searchValue?: string;
  /** Initial search text when uncontrolled. */
  defaultSearchValue?: string;
  /** Called when the search text changes. The sidebar also filters items by label. */
  onSearchChange?: (value: string) => void;
  /** User shown in the avatar area. String values are expected by RdsAvatar. */
  user?: { name?: string; subtitle?: string; avatarSrc?: string };
  /** Custom logo node; replaces the default logo image when `showLogo` is on. */
  logo?: ReactNode;
  /** Replaces the default header content (logo or toolbar avatar); shown even when `showLogo` is off. */
  header?: ReactNode;
  /** Replaces the default footer content (user avatar). */
  footer?: ReactNode;
  /** Layout of the sidebar: 'raaghu', 'list' or 'toolbar'; affects avatar and search visibility. */
  layout?: 'raaghu' | 'list' | 'toolbar';
  /** Collapses the sidebar to icons only. Takes precedence over `typeOf`. */
  collapsed?: boolean;
  /** Sidebar state: 'collapse' and 'fixed' render icons only, 'expanded' shows labels; `collapsed` takes precedence. @default 'expanded' */
  typeOf?: 'collapse' | 'expanded' | 'fixed';
  /**
   * @deprecated Pass `items` instead. No longer selects built-in demo menus;
   * kept only to emit a deprecation warning.
   */
  platform?: 'abp-list' | 'anz-list';
  /** @deprecated Use `user.avatarSrc` instead. */
  avatarSrc?: string;
  /** Source of the logo image shown in the header when expanded (collapsed uses the theme-aware default logo, see {@link useRaaghuLogoSrc}). */
  avatarCollapsedSrc?: string;
  /** Shows the header with the logo (or custom `logo`). */
  showLogo?: boolean;
  /** Accessible name for the primary navigation landmark. @default 'Sidebar navigation' */
  navigationLabel?: string;
  container?: Element | (() => Element | null) | null;
  /**
   * Embeds the drawer in document flow (relative paper, full height) for flex layouts
   * such as app-shell demos — avoids fighting MUI fixed drawer positioning with SCSS `!important`.
   */
  embedded?: boolean;
}

const RdsSidebar = ({
  items = EMPTY_ARRAY,
  isOpen,
  open,
  onClose,
  width = 240,
  variant = 'temporary',
  showSearch = true,
  searchValue,
  defaultSearchValue,
  onSearchChange,
  user,
  logo,
  header,
  footer,
  className,
  collapsed,
  typeOf: typeOfProp = 'expanded',
  platform,
  avatarSrc,
  avatarCollapsedSrc,
  showLogo,
  navigationLabel = 'Sidebar navigation',
  container,
  layout,
  embedded = false,
  ModalProps: modalPropsFromProps,
  sx: propsSx,
  ...props
}:RdsSidebarProps) => {
  if (isOpen !== undefined) warnDeprecatedProp('RdsSidebar', 'isOpen', '`open`');
  if (platform !== undefined) warnDeprecatedProp('RdsSidebar', 'platform', '`items`');
  if (avatarSrc !== undefined) warnDeprecatedProp('RdsSidebar', 'avatarSrc', '`user.avatarSrc`');
  const resolvedOpen = open ?? isOpen ?? false;
  const typeOf = collapsed === undefined ? typeOfProp : collapsed ? 'collapse' : 'expanded';
  const resolvedAvatarSrc = user?.avatarSrc ?? avatarSrc;
  const isSearchControlled = searchValue !== undefined;
  const [innerSearch, setInnerSearch] = useState(defaultSearchValue ?? '');
  const currentSearch = isSearchControlled ? searchValue : innerSearch;
  const handleSearchChange = (value: string) => {
    if (!isSearchControlled) setInnerSearch(value);
    onSearchChange?.(value);
  };
  const userName = user?.name;
  const userSubtitle = user?.subtitle;
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const resolvedLogo = asReactNode(logo);
  const resolvedHeader = asReactNode(header);
  const resolvedFooter = asReactNode(footer);

  const baseMenuItems = items;
  /** Light or dark Raaghu logo to match the active theme. */
  const defaultLogoSrc = useRaaghuLogoSrc();

  const searchQuery = currentSearch.trim().toLowerCase();
  const menuItems = !searchQuery
    ? baseMenuItems
    : baseMenuItems
        .map((item) => {
          const labelMatch = item.label.toLowerCase().includes(searchQuery);
          const matchedChildren = item.children?.filter((child) =>
            child.label.toLowerCase().includes(searchQuery)
          );
          if (labelMatch) return item;
          if (matchedChildren && matchedChildren.length > 0) {
            return { ...item, children: matchedChildren };
          }
          return null;
        })
        .filter((item): item is RdsSidebarItem => item !== null);

  const isItemSelected = (item: RdsSidebarItem) => {
    if (item.active !== undefined) warnDeprecatedProp('RdsSidebar', 'items[].active', '`items[].selected`');
    return item.selected ?? item.active;
  };

  const itemKey = (item: RdsSidebarItem) => `${item.path ?? item.href ?? ''}::${item.label}`;

  const toggleOpen = (key: string) => {
    setOpenMap(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const isCollapsed = typeOf === 'collapse' || typeOf === 'fixed';
  const isNarrowCollapsed = width < 200;
  const shouldShowIconsOnly = isCollapsed || isNarrowCollapsed;
  const showLabels = !shouldShowIconsOnly;
  let showAvatar = true;
  let showSearchBox = !shouldShowIconsOnly && showSearch;

  if (layout === 'list' && shouldShowIconsOnly) {
    showAvatar = true;
    showSearchBox = showSearch;
  }
  if (layout === 'raaghu' || layout === 'toolbar') {
    showAvatar = false;
    showSearchBox = showSearch;
  }

  const sidebarClasses = clsx(
    'rds-sidebar',
    `rds-sidebar--${typeOf}`,
    isNarrowCollapsed && 'rds-sidebar--narrow-collapsed',
    embedded && 'rds-sidebar--embedded',
    className,
  );
  const headerClasses = clsx('rds-sidebar__header', `rds-sidebar__header--${typeOf}`);
  const contentClasses = 'rds-sidebar__content';
  const navItemClasses = clsx('rds-sidebar__nav-item', `rds-sidebar__nav-item--${typeOf}`);
  const navButtonClasses = clsx('rds-sidebar__nav-button', `rds-sidebar__nav-button--${typeOf}`);
  const avatarContainerClasses = clsx('rds-sidebar__avatar-container', `rds-sidebar__avatar-container--${typeOf}`);
  const getLogoClass = () => clsx('rds-sidebar__logo', shouldShowIconsOnly ? 'rds-sidebar__logo--collapse' : 'rds-sidebar__logo--expanded');

  const drawerSx: SxProps<Theme> = {
    width: shouldShowIconsOnly ? 64 : width,
    flexShrink: 0,
    ...(embedded && {
      position: 'relative',
      height: '100%',
    }),
    ['& .MuiDrawer-paper']: {
      width: shouldShowIconsOnly ? 64 : width,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      height: shouldShowIconsOnly && typeOf === 'fixed' ? '100vh' : '100%',
      ...(embedded && {
        position: 'relative',
        top: 'auto',
        left: 'auto',
        height: '100%',
        marginTop: 0,
        marginLeft: 0,
        boxShadow: 'none',
        borderRight: 'var(--rds-border-width-thin) solid var(--rds-border-default)',
      }),
      ...(shouldShowIconsOnly && {
        alignItems: 'center',
        overflow: 'hidden',
        ...(typeOf === 'fixed' && !embedded && {
          position: 'fixed',
          top: 0,
          left: 0,
          zIndex: 'var(--rds-z-index-banner, 1200)',
        })
      })
    }
  };

  const searchIconOnlySize = 'var(--rds-sidebar-search-icon-only-size, var(--rds-menu-item-min-height))';
  const searchSx: SxProps<Theme> = shouldShowIconsOnly
    ? {
        width: searchIconOnlySize,
        maxWidth: searchIconOnlySize,
        minWidth: 0,
        margin: '0 auto',
        '& .MuiInputBase-root': {
          minWidth: 0,
          width: searchIconOnlySize,
          maxWidth: searchIconOnlySize,
          height: searchIconOnlySize,
          margin: '0 auto',
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'transparent',
        },
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: 'var(--rds-sidebar-search-icon-border-color, var(--rds-border-default))',
          borderWidth: 'var(--rds-border-width-thin)',
          borderRadius: 'var(--rds-sidebar-search-icon-border-radius, var(--rds-border-radius-sm))',
        },
        '& .MuiInputBase-input': {
          display: 'none',
          width: 0,
          padding: 0,
          flex: '0 0 0',
          position: 'absolute',
        },
        '& .MuiInputAdornment-root': {
          margin: 0,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
        },
        '& .MuiIconButton-root': {
          margin: 0,
        },
      }
    : { width: '100%', maxWidth: Math.min(width - 32, 205) };

  const modalProps = {
    disableScrollLock: true,
    ...(container
      ? {
          disableAutoFocus: true,
          disableEnforceFocus: true,
          disableRestoreFocus: true,
        }
      : {}),
    ...modalPropsFromProps,
  };

  return (
    <MuiDrawer
      open={resolvedOpen}
      onClose={onClose}
      variant={variant}
      container={container}
      ModalProps={modalProps}
      {...props}
      className={sidebarClasses}
      sx={[drawerSx, ...(Array.isArray(propsSx) ? propsSx : [propsSx])]}
    >
      <div className={contentClasses}>
        {(resolvedHeader != null || showLogo) && (
          <div className={headerClasses}>
            {resolvedHeader ?? (layout === 'toolbar' ? (
              shouldShowIconsOnly ? (
                <RdsAvatar
                  alt={userName || 'User profile'}
                  src={resolvedAvatarSrc}
                />
              ) : (
                <RdsAvatar
                  alt="User Avatar"
                  description={userSubtitle}
                  displayStyle="with-name"
                  name={userName}
                  showDesignation={Boolean(userSubtitle)}
                  showName={Boolean(userName)}
                  src={resolvedAvatarSrc}
                />
              )
            ) : resolvedLogo ?? (
              (shouldShowIconsOnly || avatarCollapsedSrc) ? (
                <img
                  src={shouldShowIconsOnly ? defaultLogoSrc : avatarCollapsedSrc}
                  alt="Raaghu Design System Logo"
                  className={getLogoClass()}
                />
              ) : null
            ))}
          </div>
        )}
        {showSearchBox && (
          <>
            <div className="rds-sidebar__search-section">
              <hr className="rds-sidebar__search-divider" />
            </div>
            <div
              className={clsx(
                'rds-sidebar__search-container',
                shouldShowIconsOnly && 'rds-sidebar__search-container--icon-only',
              )}
            >
              <RdsSearch
                iconPosition={shouldShowIconsOnly ? 'start' : 'end'}
                label=""
                labelPosition="top"
                onChange={handleSearchChange}
                onSearch={() => {}}
                placeholder={shouldShowIconsOnly ? '' : 'Search...'}
                showClearButton={!shouldShowIconsOnly}
                size="small"
                variant="outlined"
                value={currentSearch}
                sx={searchSx}
              />
            </div>
          </>
        )}
        <nav aria-label={navigationLabel} className="rds-sidebar__nav">
        <List className="rds-sidebar__nav-list">
          {menuItems.map((item) => {
            const itemIcon = asReactNode(item.icon);
            const hasChildren = !!(item.children && item.children.length);
            const itemHref = !hasChildren ? (item.href || item.path) : undefined;
            const key = itemKey(item);
            const itemSelected = isItemSelected(item);
            const listItemButton = (
              <ListItemButton
                {...(itemHref ? { component: 'a' as const, href: itemHref } : {})}
                onClick={() => {
                  if (hasChildren) {
                    toggleOpen(key);
                  } else {
                    item.onClick && item.onClick();
                  }
                }}
                disabled={item.disabled}
                selected={itemSelected}
                className={navButtonClasses}
                aria-expanded={hasChildren ? !!openMap[key] : undefined}
                aria-current={itemSelected && !hasChildren ? 'page' : undefined}
                aria-label={shouldShowIconsOnly ? item.label : undefined}
                sx={{
                  minHeight: 'var(--rds-sidebar-nav-min-height)',
                  justifyContent: shouldShowIconsOnly ? 'center' : 'flex-start',
                  px: shouldShowIconsOnly ? 0 : 2,
                }}
              >
                {itemIcon && (
                  <ListItemIcon className={`rds-sidebar__nav-icon ${showLabels ? 'rds-sidebar__nav-icon--with-label' : 'rds-sidebar__nav-icon--no-label'}`}>
                    {itemIcon}
                  </ListItemIcon>
                )}
                {showLabels && <ListItemText primary={item.label} />}
                {hasChildren && !shouldShowIconsOnly && (
                  (openMap[key]) ? <ExpandLess /> : <ExpandMore />
                )}
              </ListItemButton>
            );

            return (
              <Fragment key={`${item.label}-${item.path || item.href || 'nav-item'}`}>
                <ListItem disablePadding className={navItemClasses}>
                  {shouldShowIconsOnly && itemIcon ? (
                    <RdsTooltip 
                      title={item.label} 
                      placement="right"
                      arrow
                    >
                      {listItemButton}
                    </RdsTooltip>
                  ) : (
                    listItemButton
                  )}
                </ListItem>
                {hasChildren && (
                  <Collapse in={!!openMap[key]} timeout="auto" unmountOnExit>
                    <List component="div" disablePadding>
                      {item.children!.map((child) => {
                        const childIcon = asReactNode(child.icon);
                        const childHref = child.href || child.path;
                        const childSelected = isItemSelected(child);
                        const childListItemButton = (
                          <ListItemButton
                            {...(childHref ? { component: 'a' as const, href: childHref } : {})}
                            onClick={child.onClick}
                            disabled={child.disabled}
                            selected={childSelected}
                            className={navButtonClasses}
                            aria-current={childSelected ? 'page' : undefined}
                            aria-label={shouldShowIconsOnly ? `${item.label} - ${child.label}` : undefined}
                            sx={{
                                minHeight: 'var(--rds-sidebar-child-nav-min-height)',
                              justifyContent: shouldShowIconsOnly ? 'center' : 'flex-start',
                              px: shouldShowIconsOnly ? 0 : 4,
                            }}
                          >
                            {childIcon && (
                              <ListItemIcon className={`rds-sidebar__nav-icon ${showLabels ? 'rds-sidebar__nav-icon--with-label' : 'rds-sidebar__nav-icon--no-label'}`}>
                                {childIcon}
                              </ListItemIcon>
                            )}
                            {showLabels && <ListItemText primary={child.label} />}
                          </ListItemButton>
                        );

                        return (
                          <ListItem key={`${child.label}-${child.path || child.href || 'child-item'}`} disablePadding className={navItemClasses}>
                            {shouldShowIconsOnly && childIcon ? (
                              <RdsTooltip
                                title={`${item.label} - ${child.label}`}
                                placement="right"
                                arrow
                              >
                                {childListItemButton}
                              </RdsTooltip>
                            ) : (
                              childListItemButton
                            )}
                          </ListItem>
                        );
                      })}
                    </List>
                  </Collapse>
                )}
              </Fragment>
            );
          })}
        </List>
        </nav>
        <div className="rds-sidebar__footer">
          <hr className="rds-sidebar__footer-divider" />
        </div>
        {(resolvedFooter != null || showAvatar) && (
          <div className={avatarContainerClasses}>
            {resolvedFooter ?? (!shouldShowIconsOnly ? (
              <RdsAvatar
                alt="User Avatar"
                description={userSubtitle}
                displayStyle="with-name"
                name={userName}
                showDesignation={Boolean(userSubtitle)}
                showName={Boolean(userName)}
                src={resolvedAvatarSrc}
              />
            ) : (
              <RdsAvatar
                alt={userName || 'User profile'}
                src={resolvedAvatarSrc}
              />
            ))}

          </div>
        )}
      </div>
    </MuiDrawer>
  );
};
RdsSidebar.displayName = 'RdsSidebar';
export default RdsSidebar;
