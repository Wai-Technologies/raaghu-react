import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import React, { useState, type ReactNode, type ReactElement, Fragment } from 'react';
import { List as MuiList,ListItem as MuiListItem,ListItemButton as MuiListItemButton,ListItemText as MuiListItemText,ListItemIcon as MuiListItemIcon,ListItemAvatar as MuiListItemAvatar,type ListProps, Divider } from '@mui/material';
import clsx from 'clsx';
import './rds-list.scss';
import { Paper, Avatar } from '@mui/material';
import RdsCheckbox from '../rds-checkbox/rds-checkbox';
export interface RdsListItem {
  id: string | number;
  primary: string;
  secondary?: string;
  icon?: ReactNode;
  avatar?: ReactNode;
  secondaryAction?: ReactNode;
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  children?: RdsListItem[];
}
export interface RdsListProps extends Omit<ListProps, 'component'> {
  items: RdsListItem[];
  variant?: 'simple' | 'button' | 'icon' | 'avatar' | 'firebase';
  alignItems?: 'flex-start' | 'center';
  disableGutters?: boolean;
  withDividers?: boolean;
  withCheckboxes?: boolean;
  onCheckboxChange?: (id: string | number, checked: boolean) => void;
  checkedItems?: (string | number)[];
}

const ExpandIcon = ({ open }: { open: boolean }) => (
  <ExpandMoreIcon
    className={clsx('rds-list__expand-icon', open && 'rds-list__expand-icon--open')}
  />
);


const RdsList = React.forwardRef<HTMLUListElement, RdsListProps>(function RdsList({
  items,
  variant = 'simple',
  alignItems,
  disableGutters,
  withDividers,
  withCheckboxes,
  onCheckboxChange,
  checkedItems,
  className,
  dense,
  ...props
}, ref) {
  const [openMap, setOpenMap] = useState<Record<string | number, boolean>>({});
  const [internalChecked, setInternalChecked] = useState<(string | number)[]>([]);
  const isControlledChecked = checkedItems !== undefined;
  const effectiveCheckedItems = isControlledChecked
    ? (Array.isArray(checkedItems) ? checkedItems : [])
    : internalChecked;
  const showCheckboxes = withCheckboxes === true;

  const variantClass = variant === 'firebase' ? 'rds-list--firebase' : '';
  const denseClass = dense ? 'rds-list--dense' : '';
  const rootClass = clsx('rds-list', variantClass, denseClass, className);

  const getItemClass = (item: RdsListItem) => clsx(
    'rds-list__item',
    (item.onClick || variant === 'button') && 'rds-list__item--clickable',
    item.selected && 'rds-list__item--selected',
    item.disabled && 'rds-list__item--disabled',
    disableGutters && 'rds-list__item--no-gutters',
  );

  const handleCheckboxChange = (id: string | number) => () => {
    const isChecked = !effectiveCheckedItems.includes(id);

    if (!isControlledChecked) {
      setInternalChecked(isChecked
        ? [...effectiveCheckedItems, id]
        : effectiveCheckedItems.filter(item => item !== id));
    }
    onCheckboxChange?.(id, isChecked);
  };

  // What each variant shows in the leading slot:
  //  - icon:   the item's icon (a small bullet when it has none); avatars are not shown.
  //  - avatar: the item's avatar, else its icon or first letter inside an avatar circle.
  //  - simple / button / firebase: the icon and avatar exactly as given.
  const getLeading = (item: RdsListItem): { icon?: ReactNode; avatar?: ReactNode } => {
    if (variant === 'icon') {
      return {
        icon: item.icon ?? (showCheckboxes ? undefined : <FiberManualRecordIcon className="rds-list__bullet" fontSize="small" />),
      };
    }
    if (variant === 'avatar') {
      if (item.avatar) return { avatar: item.avatar };
      if (showCheckboxes && !item.icon) return {};
      return {
        avatar: (
          <Avatar className="rds-list__generated-avatar">
            {item.icon ?? item.primary.trim().charAt(0).toUpperCase()}
          </Avatar>
        ),
      };
    }
    return { icon: item.icon, avatar: item.avatar };
  };

  const handleToggle = (id: string | number) => {
    setOpenMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderListItem = (item: RdsListItem): ReactElement => {
    const hasChildren = Array.isArray(item.children) && item.children.length > 0;
    const isOpen = openMap[item.id] || false;
    const leading = getLeading(item);
    const itemProps = {
      selected: item.selected,
      disabled: item.disabled,
      alignItems: alignItems,
      disableGutters: disableGutters,
      className: getItemClass(item),
    };

    if (hasChildren) {
      return (
        <Fragment key={item.id}>
          <MuiListItem
            {...itemProps}
            disablePadding
            className={clsx(getItemClass(item), isOpen && 'rds-list__item--expanded')}
          >
            <MuiListItemButton onClick={() => handleToggle(item.id)} aria-expanded={isOpen}>
              {leading.icon && (
                <MuiListItemIcon className="rds-list__icon">{leading.icon}</MuiListItemIcon>
              )}
              {leading.avatar && (
                <MuiListItemAvatar className="rds-list__avatar">{leading.avatar}</MuiListItemAvatar>
              )}
              <MuiListItemText
                primary={item.primary}
                secondary={item.secondary}
                primaryTypographyProps={{ className: 'rds-list__content-primary', component: 'span' }}
                secondaryTypographyProps={{ className: 'rds-list__content-secondary', component: 'span' }}
              />
              <ExpandIcon open={isOpen} />
            </MuiListItemButton>
          </MuiListItem>
          {isOpen && (
            <MuiList disablePadding className="rds-list rds-list--nested">
              {(item.children ?? []).map((child) =>
                renderListItem(child)
              )}
            </MuiList>
          )}
        </Fragment>
      );
    }

    if (variant === 'button' || item.onClick || showCheckboxes) {
      const checkbox = showCheckboxes && !item.icon ? (
        <MuiListItemIcon className="rds-list__icon">
          <RdsCheckbox
            checked={effectiveCheckedItems.includes(item.id)}
            isDisabled={item.disabled}
            onChange={(event, checked) => handleCheckboxChange(item.id)()}
            style="square"
            inputProps={{ tabIndex: -1, "aria-label": item.primary }}
          />
        </MuiListItemIcon>
      ) : null;

      const icon = leading.icon ? (
        <MuiListItemIcon className="rds-list__icon">
          {leading.icon}
        </MuiListItemIcon>
      ) : checkbox;

      return (
        <MuiListItem key={item.id} disablePadding {...itemProps}>
          <MuiListItemButton
            onClick={showCheckboxes ? handleCheckboxChange(item.id) : item.onClick}
            disabled={item.disabled}
          >
            {icon}
            {leading.avatar && (
              <MuiListItemAvatar className="rds-list__avatar">
                {leading.avatar}
              </MuiListItemAvatar>
            )}
            <MuiListItemText
              primary={item.primary}
              secondary={item.secondary}
              primaryTypographyProps={{ className: 'rds-list__content-primary', component: 'span' }}
              secondaryTypographyProps={{ className: 'rds-list__content-secondary', component: 'span' }}
            />
            {item.secondaryAction && (
              <span className="rds-list__secondary-action">{item.secondaryAction}</span>
            )}
          </MuiListItemButton>
        </MuiListItem>
      );
    }

    return (
      <MuiListItem key={item.id} {...itemProps}>
        {leading.icon && !item.secondaryAction && (
          <MuiListItemIcon className="rds-list__icon">
            {leading.icon}
          </MuiListItemIcon>
        )}
        {leading.avatar && (
          <MuiListItemAvatar className="rds-list__avatar">
            {leading.avatar}
          </MuiListItemAvatar>
        )}
        <MuiListItemText
          primary={item.primary}
          secondary={item.secondary}
          primaryTypographyProps={{ className: 'rds-list__content-primary', component: 'span' }}
          secondaryTypographyProps={{ className: 'rds-list__content-secondary', component: 'span' }}
        />
        {item.secondaryAction && (
          <span className="rds-list__secondary-action">{item.secondaryAction}</span>
        )}
      </MuiListItem>
    );
  };

  let children: ReactNode[];
  if (withDividers) {
    children = [];
    items.forEach((item, idx) => {
      const hasChildren = Array.isArray(item.children) && item.children.length > 0;
      children.push(
        renderListItem(item)
      );
      if (idx < items.length - 1 && !hasChildren) {
        children.push(
          <Divider component="li" className="rds-list__divider" key={`divider-${item.id}`} />
        );
      }
    });
  } else {
    children = items.map((item) =>
      renderListItem(item)
    );
  }

  return (
    <Paper className={variant === 'firebase' ? 'rds-list__surface--firebase' : undefined}>
      <MuiList ref={ref} className={rootClass} {...props}>
        {children}
      </MuiList>
    </Paper>
  );
});

RdsList.displayName = 'RdsList';
export default RdsList;
