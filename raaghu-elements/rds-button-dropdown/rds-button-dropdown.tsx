import { useCallback, useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode, type MouseEvent, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import { useForkRef } from '@mui/material/utils';
import './rds-button-dropdown.scss';
import RdsButton from '../rds-button/rds-button';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import RdsMenu from '../rds-menu/rds-menu';
import RdsCheckbox from '../rds-checkbox/rds-checkbox';
import RdsRadio from '../rds-radio/rds-radio';
import RdsAvatar from '../rds-avatar/rds-avatar';
import RdsSearch from '../rds-search/rds-search';
import { invokeValueFirstOnChange, resolveDeprecatedProp, warnDeprecatedProp } from '../shared/utils/deprecation';

const EMPTY_ARRAY: never[] = [];

export interface RdsButtonDropdownOption {
  id: string | number;
  label: string;
  avatarSrc?: string;
  checked?: boolean;
  disabled?: boolean;
}

export type RdsButtonDropdownCloseReason = 'backdropClick' | 'escapeKeyDown' | 'toggleInput' | 'selectOption';

export type RdsButtonDropdownVariant = 'filled' | 'outlined' | 'transparent';
/** @deprecated Use `variant` (`filled` | `outlined` | `transparent`) with `color`. */
export type RdsButtonDropdownLegacyVariant = 'primary' | 'secondary' | 'outline' | 'transparent';
export type RdsButtonDropdownColor = 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success';

const LEGACY_STYLE_VARIANTS = new Set<string>(['primary', 'secondary', 'outline']);

function resolveTriggerAppearance(
  rawVariant: string | undefined,
  colorProp: RdsButtonDropdownColor | undefined,
  component: string,
): {
  buttonVariant: RdsButtonDropdownVariant;
  color: RdsButtonDropdownColor;
  isSecondary: boolean;
  isOutline: boolean;
} {
  const resolved = rawVariant ?? 'filled';
  if (LEGACY_STYLE_VARIANTS.has(resolved)) {
    const replacement =
      resolved === 'outline'
        ? '`variant: "outlined"` (and optional `color`)'
        : `\`variant: "filled"\` with \`color: "${resolved}"\``;
    warnDeprecatedProp(component, `variant="${resolved}"`, replacement);
  }

  if (resolved === 'primary') {
    return { buttonVariant: 'filled', color: colorProp ?? 'primary', isSecondary: false, isOutline: false };
  }
  if (resolved === 'secondary') {
    return { buttonVariant: 'filled', color: colorProp ?? 'secondary', isSecondary: true, isOutline: false };
  }
  if (resolved === 'outline') {
    return { buttonVariant: 'outlined', color: colorProp ?? 'primary', isSecondary: false, isOutline: true };
  }
  if (resolved === 'transparent') {
    return { buttonVariant: 'transparent', color: colorProp ?? 'primary', isSecondary: false, isOutline: false };
  }
  if (resolved === 'outlined') {
    return { buttonVariant: 'outlined', color: colorProp ?? 'primary', isSecondary: false, isOutline: true };
  }
  const color = colorProp ?? 'primary';
  return {
    buttonVariant: 'filled',
    color,
    isSecondary: color === 'secondary',
    isOutline: false,
  };
}

export interface RdsButtonDropdownProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'onChange' | 'defaultValue' | 'value' | 'color'> {
  children?: ReactNode;
  options: RdsButtonDropdownOption[];
  multiple?: boolean;
  value?: Array<string | number>;
  defaultValue?: Array<string | number>;
  open?: boolean;
  disabled?: boolean;
  selected?: boolean;
  onOpen?: (event: MouseEvent<HTMLElement>) => void;
  onClose?: (event: object, reason: RdsButtonDropdownCloseReason) => void;
  /** @deprecated Use `searchable`, `showAvatar` and `optionVariant` instead. */
  ui?: {
    search?: 'visible' | 'hidden';
    avatar?: 'visible' | 'hidden';
    selection?: 'radio' | 'button';
    leftIcon?: 'visible' | 'hidden';
    rightIcon?: 'visible' | 'hidden';
  };
  searchable?: boolean;
  showAvatar?: boolean;
  optionVariant?: 'radio' | 'button';
  
  onChange?: (selected: string[] | string, event: object) => void;
  size?: 'small' | 'medium' | 'large';
  layout?: 'icon+text' | 'text-only' | 'icon-only';
  variant?: RdsButtonDropdownVariant | RdsButtonDropdownLegacyVariant;
  color?: RdsButtonDropdownColor;
  /** @deprecated Use `variant` (`filled` | `outlined` | `transparent`) with `color`. */
  styleType?: RdsButtonDropdownLegacyVariant;
  shape?: 'rectangle' | 'pill';
  endIcon?: ReactNode;
  startIcon?: ReactNode;
  showSearch?: boolean;
  showUserAvatar?: boolean;
  showRadio?: boolean;
  showLeftIcon?: boolean;
  /** @deprecated Use `showLeftIcon`. */
  isShowLeftIcon?: boolean;
  showRightIcon?: boolean;
  /** @deprecated Use `showRightIcon`. */
  isShowRightIcon?: boolean;
  className?: string;
  menuClassName?: string;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLButtonElement>;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  id?: string;
  /** @deprecated Use `children` instead. */
  buttonText?: string;
  /** @deprecated Use `multiple` instead. */
  multiSelect?: boolean;
  /** @deprecated Use `endIcon` instead. */
  rightIcon?: ReactNode;
  /** @deprecated Use `startIcon` instead. */
  leftIcon?: ReactNode;
  [key: `data-${string}`]: string | number | boolean | undefined;
}

const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

const RdsButtonDropdown = ({
  children,
  buttonText,
  options = EMPTY_ARRAY,
  multiple,
  multiSelect,
  value,
  defaultValue,
  open,
  disabled = false,
  selected: isButtonSelected,
  onOpen,
  onClose,
  onClick,
  ui,
  searchable,
  showAvatar,
  optionVariant,
  variant,
  color: colorProp,
  endIcon,
  startIcon,
  rightIcon,
  leftIcon,
  size = 'medium',
  layout = 'icon+text',
  styleType: styleTypeProp,
  shape = 'rectangle',
  onChange,
  showSearch: showSearchProp,
  showUserAvatar: showUserAvatarProp,
  showRadio: showRadioProp,
  showLeftIcon: showLeftIconProp,
  showRightIcon: showRightIconProp,
  isShowLeftIcon: isShowLeftIconProp,
  isShowRightIcon: isShowRightIconProp,
  className,
  menuClassName,
  sx,
  ref,
  id,
  ...rest
}: RdsButtonDropdownProps) => {
  if (buttonText !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'buttonText', '`children`');
  if (multiSelect !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'multiSelect', '`multiple`');
  if (rightIcon !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'rightIcon', '`endIcon`');
  if (leftIcon !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'leftIcon', '`startIcon`');

  if (ui !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'ui', '`searchable`, `showAvatar` and `optionVariant`');
  const rawVariant = resolveDeprecatedProp(
    variant,
    styleTypeProp,
    'RdsButtonDropdown',
    'styleType',
    '`variant` (`filled` | `outlined` | `transparent`) with `color`',
  );
  const { buttonVariant, color, isSecondary, isOutline } = resolveTriggerAppearance(
    rawVariant,
    colorProp,
    'RdsButtonDropdown',
  );
  const label = children ?? buttonText ?? 'Button';
  const isMultiple = multiple ?? multiSelect ?? false;
  const resolvedRightIcon = endIcon !== undefined ? endIcon : rightIcon;
  const resolvedLeftIcon = startIcon !== undefined ? startIcon : leftIcon;
  const showSearch = searchable ?? (ui?.search ? ui.search === 'visible' : flag(showSearchProp, false));
  const showUserAvatar = showAvatar ?? (ui?.avatar ? ui.avatar === 'visible' : flag(showUserAvatarProp, true));
  const showRadio = optionVariant ? optionVariant === 'radio' : ui?.selection ? ui.selection === 'radio' : flag(showRadioProp, true);
  const resolvedShowLeftIcon = resolveDeprecatedProp(
    showLeftIconProp,
    isShowLeftIconProp,
    'RdsButtonDropdown',
    'isShowLeftIcon',
    '`showLeftIcon`',
  );
  const resolvedShowRightIcon = resolveDeprecatedProp(
    showRightIconProp,
    isShowRightIconProp,
    'RdsButtonDropdown',
    'isShowRightIcon',
    '`showRightIcon`',
  );
  const isShowLeftIcon = ui?.leftIcon ? ui.leftIcon === 'visible' : flag(resolvedShowLeftIcon, resolvedLeftIcon != null);
  const isShowRightIcon = ui?.rightIcon ? ui.rightIcon === 'visible' : flag(resolvedShowRightIcon, true);

  const menuId = useId();
  const isOpenControlled = open !== undefined;
  const isValueControlled = value !== undefined;

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const handleTriggerRef = useForkRef(triggerRef, ref);
  const [search, setSearch] = useState('');
  const [selectedState, setSelectedState] = useState<(string | number)[]>(() => {
    if (defaultValue !== undefined) return defaultValue;
    const initialSelected: (string | number)[] = [];
    for (const option of options) {
      if (option.checked) {
        initialSelected.push(option.id);
      }
    }
    return initialSelected;
  });
  const selected = isValueControlled ? value : selectedState;

  const isDropdownOpen = isOpenControlled ? Boolean(open) : Boolean(anchorEl);

  useEffect(() => {
    if (isOpenControlled && open && !anchorEl && triggerRef.current) {
      setAnchorEl(triggerRef.current);
    }
  }, [isOpenControlled, open, anchorEl]);

  const requestClose = (event: object, reason: RdsButtonDropdownCloseReason) => {
    if (!isOpenControlled) setAnchorEl(null);
    onClose?.(event, reason);
  };

  const handleOptionChange = (id: string | number, event: object = {}) => {
    if (isMultiple) {
      const next = selected.includes(id) ? selected.filter(i => i !== id) : [...selected, id];
      if (!isValueControlled) setSelectedState(next);
      invokeValueFirstOnChange(onChange, next as string[], event);
    } else {
      if (!isValueControlled) setSelectedState([id]);
      invokeValueFirstOnChange(onChange, id.toString(), event);
      requestClose(event, 'selectOption');
    }
  };

  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const optionRole = isMultiple ? 'menuitemcheckbox' : 'menuitemradio';
  const initialFocusRef = useRef<{ selectedId?: string; showSearch: boolean }>({ showSearch });
  initialFocusRef.current = { selectedId: selected[0]?.toString(), showSearch };

  const getEnabledOptions = (container: HTMLElement | null) =>
    Array.from(container?.querySelectorAll<HTMLElement>('[data-option-id]:not([aria-disabled="true"])') ?? []);

  const listRef = useRef<HTMLDivElement | null>(null);

  const focusInitialOption = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const { selectedId, showSearch: hasSearch } = initialFocusRef.current;
    const searchInput = hasSearch ? node.querySelector<HTMLInputElement>('input') : null;
    if (searchInput) {
      searchInput.focus();
      return;
    }
    const items = getEnabledOptions(node);
    const selectedItem = items.find(item => item.dataset.optionId === selectedId);
    (selectedItem ?? items[0])?.focus();
  }, []);

  const handleListRef = useCallback((node: HTMLDivElement | null) => {
    listRef.current = node;
    focusInitialOption(node);
  }, [focusInitialOption]);

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = getEnabledOptions(event.currentTarget);
    const target = event.target as HTMLElement;
    const current = items.indexOf(target);
    let next: number | undefined;
    if (event.key === 'ArrowDown') next = current + 1;
    else if (event.key === 'ArrowUp' && current >= 0) next = current - 1;
    else if (event.key === 'Home' && current >= 0) next = 0;
    else if (event.key === 'End' && current >= 0) next = items.length - 1;
    else if ((event.key === ' ' || event.key === 'Enter') && current >= 0) {
      event.preventDefault();
      event.stopPropagation();
      const option = filteredOptions.find(opt => opt.id.toString() === target.dataset.optionId);
      if (option) handleOptionChange(option.id, event);
      return;
    }
    if (next === undefined || items.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    items[(next + items.length) % items.length].focus();
  };

  const tabStopId = (filteredOptions.find(opt => !opt.disabled && selected.includes(opt.id)) ?? filteredOptions.find(opt => !opt.disabled))?.id;

  const handleDropdownButtonClick = (event: MouseEvent<HTMLElement>) => {
    if (isDropdownOpen) {
      requestClose(event, 'toggleInput');
    } else {
      setAnchorEl(event.currentTarget);
      onOpen?.(event);
    }
  };

  return (
    <>
        <RdsButton
          {...rest}
        id={id}
          ref={handleTriggerRef}
          sx={sx}
          aria-label={rest['aria-label'] ?? (layout === 'icon-only' && typeof label === 'string' ? label : undefined)}
          onClick={(event) => {
            onClick?.(event);
            handleDropdownButtonClick(event);
          }}
        showRightIcon={isShowRightIcon}
        showLeftIcon={isShowLeftIcon}
        changeRightIcon={isDropdownOpen ? <KeyboardArrowUpIcon /> : (resolvedRightIcon ?? <KeyboardArrowDownIcon />)}
        changeLeftIcon={resolvedLeftIcon}
        size={size}
        layout={layout}
        shape={shape}
        color={color}
        disabled={disabled}
        selected={isButtonSelected}
        variant={buttonVariant}
        className={clsx(
          isSecondary && 'rds-button-dropdown--secondary',
          isOutline && 'rds-button-dropdown__button',
          isOutline && 'rds-button-dropdown--outline',
          className,
        )}
        aria-haspopup="menu"
        aria-expanded={isDropdownOpen}
        aria-controls={isDropdownOpen ? menuId : undefined}
      >
        {label}
      </RdsButton>
      <RdsMenu
        id={menuId}
        open={isDropdownOpen}
        anchorEl={anchorEl ?? triggerRef.current}
        onClose={requestClose}
        items={[]}
        autoFocus={false}
        slotProps={{
          paper: { style: { minWidth: 'var(--rds-button-dropdown-panel-min-width)' }, className: clsx('rds-button-dropdown__menu', menuClassName), elevation: 0 },
          transition: { onEntering: () => focusInitialOption(listRef.current) },
        }}
      >
        <div
          ref={handleListRef}
          role="none"
          onKeyDown={handleListKeyDown}
          style={{ padding: 'var(--rds-spacing-compact)', minWidth: 'var(--rds-button-dropdown-panel-min-width)' }}
        >
          {showSearch && (
            <div style={{ marginBottom: 'var(--rds-spacing-compact)' }}>
              <RdsSearch
                value={search}
                onChange={setSearch}
                placeholder="Search"
                showClearButton
                showSearchIcon
                size='small'
              />
            </div>
          )}
          <div role="none" style={{ maxHeight: 'var(--rds-button-dropdown-menu-max-height)', overflowY: 'auto' }}>
            {filteredOptions.map(opt => {
              const isChecked = selected.includes(opt.id);
              return (
                <div
                  key={opt.id}
                  role={optionRole}
                  aria-checked={isChecked}
                  aria-disabled={opt.disabled || undefined}
                  tabIndex={opt.id === tabStopId ? 0 : -1}
                  data-option-id={opt.id.toString()}
                  className={clsx(
                    'rds-button-dropdown__option',
                    !isMultiple && !showRadio && isChecked && 'rds-button-dropdown__option--selected',
                    opt.disabled && 'rds-button-dropdown__option--disabled',
                  )}
                  onClick={(event) => !opt.disabled && handleOptionChange(opt.id, event)}
                >
                  {showUserAvatar && <RdsAvatar size="small" src={opt.avatarSrc} />}
                  {(isMultiple || showRadio) && (
                    <span className="rds-button-dropdown__control" aria-hidden="true" inert>
                      {isMultiple ? (
                        <RdsCheckbox checked={isChecked} disabled={opt.disabled} tabIndex={-1} />
                      ) : (
                        <RdsRadio
                          options={[{ value: opt.id.toString(), disabled: opt.disabled }]}
                          value={selected[0]?.toString() ?? ''}
                          layout="icon"
                          slotProps={{ radio: { tabIndex: -1 } }}
                          className={isOutline ? 'rds-button-dropdown__button rds-button-dropdown--outline' : ''}
                        />
                      )}
                    </span>
                  )}
                  <span className="rds-button-dropdown__option-label">{opt.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </RdsMenu>
    </>
  );
};
RdsButtonDropdown.displayName = 'RdsButtonDropdown';
export default RdsButtonDropdown;
