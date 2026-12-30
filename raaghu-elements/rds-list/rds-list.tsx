import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useId, useState, type ReactNode, type ReactElement, type MouseEvent, type SyntheticEvent, Fragment } from 'react';
import { List as MuiList,ListItem as MuiListItem,ListItemButton as MuiListItemButton,ListItemText as MuiListItemText,ListItemIcon as MuiListItemIcon,ListItemAvatar as MuiListItemAvatar,ListSubheader as MuiListSubheader,type ListProps, Divider } from '@mui/material';
import clsx from 'clsx';
import './rds-list.scss';
import {Paper } from '@mui/material';
import RdsCheckbox from '../rds-checkbox/rds-checkbox';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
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
export interface RdsListSection {
  title: ReactNode;
  items: RdsListItem[];
}

export interface RdsListProps extends Omit<ListProps, 'component'> {
  /** Items to render. */
  items?: RdsListItem[];
  /** Grouped sections with sticky subheaders — use instead of multiple lists in one scroll container. */
  sections?: RdsListSection[];
  /** Item layout style. @default 'simple' */
  variant?: 'simple' | 'button' | 'icon' | 'avatar' | 'dense' | 'firebase';
  /** Vertical alignment of item content. */
  alignItems?: 'flex-start' | 'center';
  /** Reduce horizontal item padding. */
  disableGutters?: boolean;
  /** Render a divider between items. */
  dividers?: boolean;
  /** Show a checkbox for each item. */
  checkboxSelection?: boolean;
  /** Called with the event and the new checked ids when an item's checkbox toggles. Without `checked` the list still tracks checked state internally. */
  onCheckedChange?: (event: SyntheticEvent, ids: (string | number)[]) => void;
  /** Controlled checked item ids. When omitted the list manages checked state itself. */
  checked?: (string | number)[];
  /** @deprecated Use `dividers` instead. */
  withDividers?: boolean;
  /** @deprecated Use `checkboxSelection` instead. */
  withCheckboxes?: boolean;
  /** @deprecated Use `onCheckedChange` instead. */
  onCheckboxChange?: (id: string | number, checked: boolean) => void;
  /** @deprecated Use `checked` instead. */
  checkedItems?: (string | number)[];
}

const ExpandIcon = ({ open }: { open: boolean }) => (
  <ExpandMoreIcon
    className={clsx('rds-list__expand-icon', open && 'rds-list__expand-icon--open')}
  />
);

const RdsList = ({
  items = [],
  sections,
  variant = 'simple',
  alignItems,
  disableGutters,
  dividers: dividersProp,
  checkboxSelection,
  onCheckedChange,
  checked,
  withDividers,
  withCheckboxes,
  onCheckboxChange,
  checkedItems,
  className,
  dense,
  ...props
}: RdsListProps) => {
  if (withDividers !== undefined) warnDeprecatedProp('RdsList', 'withDividers', '`dividers`');
  if (withCheckboxes !== undefined) warnDeprecatedProp('RdsList', 'withCheckboxes', '`checkboxSelection`');
  if (onCheckboxChange !== undefined) warnDeprecatedProp('RdsList', 'onCheckboxChange', '`onCheckedChange`');
  if (checkedItems !== undefined) warnDeprecatedProp('RdsList', 'checkedItems', '`checked`');
  if (variant === 'firebase') warnDeprecatedProp('RdsList', 'variant="firebase"', '`variant="dense"`');
  const dividers = dividersProp ?? withDividers;
  const controlledChecked = checked ?? checkedItems;
  const [openMap, setOpenMap] = useState<Record<string | number, boolean>>({});
  const baseId = useId();
  const [internalChecked, setInternalChecked] = useState<(string | number)[]>([]);
  const isControlledChecked = controlledChecked !== undefined;
  const effectiveCheckedItems = isControlledChecked
    ? (Array.isArray(controlledChecked) ? controlledChecked : [])
    : internalChecked;
  const showCheckboxes = (checkboxSelection ?? withCheckboxes) === true;

  const variantClass = variant === 'firebase' || variant === 'dense' ? 'rds-list--firebase' : '';
  const denseClass = dense ? 'rds-list--dense' : '';
  const rootClass = clsx('rds-list', variantClass, denseClass, className);

  const getItemClass = (item: RdsListItem) => clsx(
    'rds-list__item',
    (item.onClick || variant === 'button') && 'rds-list__item--clickable',
    item.selected && 'rds-list__item--selected',
    item.disabled && 'rds-list__item--disabled',
    disableGutters && 'rds-list__item--no-gutters',
  );

  const handleCheckboxChange = (id: string | number, event: SyntheticEvent) => {
    const isChecked = !effectiveCheckedItems.includes(id);
    const newChecked = isChecked
      ? [...effectiveCheckedItems, id]
      : effectiveCheckedItems.filter(item => item !== id);

    if (!isControlledChecked) setInternalChecked(newChecked);
    onCheckboxChange?.(id, isChecked);
    onCheckedChange?.(event, newChecked);
  };

  const handleToggle = (id: string | number) => {
    setOpenMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderListItem = (item: RdsListItem): ReactElement => {
    const hasChildren = Array.isArray(item.children) && item.children.length > 0;
    const isOpen = openMap[item.id] || false;
    const itemProps = {
      selected: item.selected,
      'aria-current': item.selected ? ('true' as const) : undefined,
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
            <MuiListItemButton
              onClick={() => handleToggle(item.id)}
              aria-expanded={isOpen}
              aria-controls={isOpen ? `${baseId}-${item.id}` : undefined}
            >
              {item.icon && (
                <MuiListItemIcon className="rds-list__icon">{item.icon}</MuiListItemIcon>
              )}
              {item.avatar && (
                <MuiListItemAvatar className="rds-list__avatar">{item.avatar}</MuiListItemAvatar>
              )}
              <MuiListItemText
                primary={item.primary}
                secondary={item.secondary}
                slotProps={{ primary: { className: 'rds-list__content-primary', component: 'span' }, secondary: { className: 'rds-list__content-secondary', component: 'span' } }}
              />
              <ExpandIcon open={isOpen} />
            </MuiListItemButton>
          </MuiListItem>
          {isOpen && (
            <MuiList id={`${baseId}-${item.id}`} disablePadding className="rds-list rds-list--nested">
              {(item.children ?? []).map((child) =>
                renderListItem(child)
              )}
            </MuiList>
          )}
        </Fragment>
      );
    }

    if (showCheckboxes) {
      const itemName = typeof item.primary === 'string' ? item.primary : `Item ${item.id}`;
      return (
        <MuiListItem
          disablePadding
          {...itemProps}
          key={item.id}
          className={clsx('rds-list__checkbox-item', itemProps.className)}
          onClick={item.disabled
            ? undefined
            : (event: MouseEvent<HTMLElement>) => {
                if (!(event.target instanceof HTMLInputElement)) {
                  handleCheckboxChange(item.id, event);
                }
                (item.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
              }}
          sx={{ cursor: item.disabled ? 'default' : 'pointer' }}
        >
          <MuiListItemIcon className="rds-list__icon">
            {item.icon ?? (
              <RdsCheckbox
                checked={effectiveCheckedItems.includes(item.id)}
                disabled={item.disabled}
                onChange={(event) => handleCheckboxChange(item.id, event)}
                onClick={(event) => event.stopPropagation()}
                variant="square"
                showText={false}
                label={itemName}
              />
            )}
          </MuiListItemIcon>
          {item.avatar && (
            <MuiListItemAvatar className="rds-list__avatar">
              {item.avatar}
            </MuiListItemAvatar>
          )}
          <MuiListItemText
            primary={item.primary}
            secondary={item.secondary}
            slotProps={{ primary: { className: 'rds-list__content-primary', component: 'span' }, secondary: { className: 'rds-list__content-secondary', component: 'span' } }}
          />
          {item.secondaryAction && (
            <span className="rds-list__secondary-action">{item.secondaryAction}</span>
          )}
        </MuiListItem>
      );
    }

    if (variant === 'button' || item.onClick) {
      const icon = item.icon ? (
        <MuiListItemIcon className="rds-list__icon">
          {item.icon}
        </MuiListItemIcon>
      ) : null;

      return (
        <MuiListItem disablePadding {...itemProps} key={item.id}>
          <MuiListItemButton
            onClick={item.onClick}
            disabled={item.disabled}
          >
            {icon}
            {item.avatar && (
              <MuiListItemAvatar className="rds-list__avatar">
                {item.avatar}
              </MuiListItemAvatar>
            )}
            <MuiListItemText
              primary={item.primary}
              secondary={item.secondary}
              slotProps={{ primary: { className: 'rds-list__content-primary', component: 'span' }, secondary: { className: 'rds-list__content-secondary', component: 'span' } }}
            />
            {item.secondaryAction && (
              <span className="rds-list__secondary-action">{item.secondaryAction}</span>
            )}
          </MuiListItemButton>
        </MuiListItem>
      );
    }

    return (
      <MuiListItem {...itemProps} key={item.id}>
        {item.icon && !item.secondaryAction && (
          <MuiListItemIcon className="rds-list__icon">
            {item.icon}
          </MuiListItemIcon>
        )}
        {item.avatar && (
          <MuiListItemAvatar className="rds-list__avatar">
            {item.avatar}
          </MuiListItemAvatar>
        )}
        <MuiListItemText
          primary={item.primary}
          secondary={item.secondary}
          slotProps={{ primary: { className: 'rds-list__content-primary', component: 'span' }, secondary: { className: 'rds-list__content-secondary', component: 'span' } }}
        />
        {item.secondaryAction && (
          <span className="rds-list__secondary-action">{item.secondaryAction}</span>
        )}
      </MuiListItem>
    );
  };

  const renderItems = (sectionItems: RdsListItem[]): ReactNode[] => {
    if (dividers) {
      const sectionChildren: ReactNode[] = [];
      sectionItems.forEach((item, idx) => {
        const hasChildren = Array.isArray(item.children) && item.children.length > 0;
        sectionChildren.push(renderListItem(item));
        if (idx < sectionItems.length - 1 && !hasChildren) {
          sectionChildren.push(
            <Divider
              component="li"
              role="separator"
              aria-hidden
              className="rds-list__divider"
              key={`divider-${item.id}`}
            />
          );
        }
      });
      return sectionChildren;
    }

    return sectionItems.map((item) => renderListItem(item));
  };

  if (sections?.length) {
    const { subheader: _subheader, ...listProps } = props;

    return (
      <Paper>
        <MuiList
          className={clsx(rootClass, 'rds-list--sticky-subheader', 'rds-list--with-subheader')}
          subheader={<li />}
          {...listProps}
        >
          {sections.map((section, sectionIdx) => (
            <li key={sectionIdx}>
              <ul className="rds-list__section">
                <MuiListSubheader className="rds-list__subheader" disableSticky={false}>
                  {section.title}
                </MuiListSubheader>
                {renderItems(section.items)}
              </ul>
            </li>
          ))}
        </MuiList>
      </Paper>
    );
  }

  const children = renderItems(items);

  return (
    <Paper>
      <MuiList className={rootClass} {...props}>
        {children}
      </MuiList>
    </Paper>
  );
};

RdsList.displayName = 'RdsList';
export default RdsList;
