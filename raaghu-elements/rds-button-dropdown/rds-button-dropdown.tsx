import { useState, type ReactNode, type MouseEvent } from 'react';
import clsx from 'clsx';
import './rds-button-dropdown.scss';
import RdsButton from '../rds-button/rds-button';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import RdsMenu from '../rds-menu/rds-menu';
import RdsCheckbox from '../rds-checkbox/rds-checkbox';
import RdsRadio from '../rds-radio/rds-radio';
import RdsAvatar from '../rds-avatar/rds-avatar';
import RdsSearch from '../rds-search/rds-search';
import { mergeSx, styleToSx, type RdsStylingProps } from '../shared/utils/styling-props';
import { forwardRefWithIndexSignature } from '../shared/utils/forward-ref';
import { warnDeprecatedProp } from '../shared/utils/deprecation';

/** Dropdown menu min-width per button size (medium keeps the original 176px). */
const MENU_MIN_WIDTH: Record<'small' | 'medium' | 'large', number> = {
  small: 152,
  medium: 176,
  large: 208,
};

export interface RdsButtonDropdownOption {
  id: string | number;
  label: string;
  avatarSrc?: string;
  checked?: boolean;
  disabled?: boolean;
}

export interface RdsButtonDropdownProps extends RdsStylingProps {
  buttonText?: string;
  options: RdsButtonDropdownOption[];
  multiSelect?: boolean;
  ui?: {
    search?: 'visible' | 'hidden';
    avatar?: 'visible' | 'hidden';
    selection?: 'radio' | 'button';
    leftIcon?: 'visible' | 'hidden';
    rightIcon?: 'visible' | 'hidden';
  };
  onChange?: (selected: string[] | string) => void;
  /** Disables the dropdown button so the menu cannot be opened. */
  disabled?: boolean;
  /** Shows the dropdown button in its selected (pressed) style. */
  selected?: boolean;
  /** @deprecated Use `selected`. `'selected'` also opened the menu on mount. */
  state?: 'default' | 'selected';
  /** @deprecated Use `disabled` and `selected`. */
  buttonState?: 'default' | 'hover' | 'disabled' | 'selected';
  size?: 'small' | 'medium' | 'large';
  layout?: 'icon+text' | 'text-only' | 'icon-only';
  styleType?: 'primary' | 'secondary' | 'outline' | 'transparent';
  shape?: 'rectangle' | 'pill';
  rightIcon?: ReactNode;
  leftIcon?: ReactNode;
  className?: string;
  /** Extra class for the dropdown menu paper (rendered in a portal). */
  menuClassName?: string;
  /** @deprecated Use `ui.search`. */
  showSearch?: boolean;
  /** @deprecated Use `ui.avatar`. */
  showUserAvatar?: boolean;
  /** @deprecated Use `ui.selection`. */
  showRadio?: boolean;
  /** @deprecated Use `ui.leftIcon`. */
  isShowLeftIcon?: boolean;
  /** @deprecated Use `ui.rightIcon`. */
  isShowRightIcon?: boolean;
  [key: string]: unknown;
}

const RdsButtonDropdown = forwardRefWithIndexSignature<HTMLButtonElement, RdsButtonDropdownProps>(function RdsButtonDropdown({
  buttonText = 'Button',
  options,
  multiSelect = false,
  ui,
  state,
  disabled = false,
  selected: selectedProp = false,
  rightIcon,
  leftIcon,
  size = 'medium',
  layout = 'icon+text',
  styleType = 'primary',
  shape = 'rectangle',
  buttonState,
  className,
  menuClassName,
  onChange,
  sx,
  style: inlineStyle,
  ...legacyProps
}, ref) {
  if (state !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'state', '`selected`');
  if (buttonState !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'buttonState', '`disabled` and `selected`');
  if (legacyProps['showSearch'] !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'showSearch', '`ui.search`');
  if (legacyProps['showUserAvatar'] !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'showUserAvatar', '`ui.avatar`');
  if (legacyProps['showRadio'] !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'showRadio', '`ui.selection`');
  if (legacyProps['isShowLeftIcon'] !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'isShowLeftIcon', '`ui.leftIcon`');
  if (legacyProps['isShowRightIcon'] !== undefined) warnDeprecatedProp('RdsButtonDropdown', 'isShowRightIcon', '`ui.rightIcon`');
  const legacyShowSearch = typeof legacyProps['showSearch'] === 'boolean' ? (legacyProps['showSearch'] as boolean) : undefined;
  const legacyShowUserAvatar = typeof legacyProps['showUserAvatar'] === 'boolean' ? (legacyProps['showUserAvatar'] as boolean) : undefined;
  const legacyShowRadio = typeof legacyProps['showRadio'] === 'boolean' ? (legacyProps['showRadio'] as boolean) : undefined;
  const legacyShowLeftIcon = typeof legacyProps['isShowLeftIcon'] === 'boolean' ? (legacyProps['isShowLeftIcon'] as boolean) : undefined;
  const legacyShowRightIcon = typeof legacyProps['isShowRightIcon'] === 'boolean' ? (legacyProps['isShowRightIcon'] as boolean) : undefined;

  const showSearch = ui?.search ? ui.search === 'visible' : (legacyShowSearch ?? false);
  const showUserAvatar = ui?.avatar ? ui.avatar === 'visible' : (legacyShowUserAvatar ?? true);
  const showRadio = ui?.selection ? ui.selection === 'radio' : (legacyShowRadio ?? true);
  const isShowLeftIcon = ui?.leftIcon ? ui.leftIcon === 'visible' : (legacyShowLeftIcon ?? true);
  const isShowRightIcon = ui?.rightIcon ? ui.rightIcon === 'visible' : (legacyShowRightIcon ?? true);

  const menuSize = size in MENU_MIN_WIDTH ? size : 'medium';
  const menuMinWidth = MENU_MIN_WIDTH[menuSize];
  const isDisabled = disabled || buttonState === 'disabled';
  const isSelected = selectedProp || buttonState === 'selected';

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  // Legacy: state="selected" opened the menu on mount.
  const [forcedOpen, setForcedOpen] = useState(state === 'selected' && !isDisabled);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<(string | number)[]>(() => {
    const initialSelected: (string | number)[] = [];
    for (const option of options) {
      if (option.checked) {
        initialSelected.push(option.id);
      }
    }
    return initialSelected;
  });

  const handleClose = () => {
    setAnchorEl(null);
    setForcedOpen(false);
  };

  const handleOptionChange = (id: string | number) => {
    if (multiSelect) {
      const next = selected.includes(id) ? selected.filter(i => i !== id) : [...selected, id];
      setSelected(next);
      onChange?.(next as string[]);
    } else {
      setSelected([id]);
      onChange?.(id.toString());
      handleClose();
    }
  };

  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const isDropdownOpen = !isDisabled && (Boolean(anchorEl) || forcedOpen);

  const handleDropdownButtonClick = (event: MouseEvent<HTMLElement>) => {
    if (isDisabled) return;
    if (isDropdownOpen) {
      handleClose();
    } else {
      setAnchorEl(event.currentTarget);
    }
  };

  return (
    <>
      <RdsButton
        ref={ref}
        text={buttonText}
        onClick={handleDropdownButtonClick}
        showRightIcon={isShowRightIcon}
        showLeftIcon={isShowLeftIcon}
        changeRightIcon={isDropdownOpen ? <KeyboardArrowUpIcon /> : rightIcon}
        changeLeftIcon={leftIcon}
        size={size}
        layout={layout}
        shape={shape}
        color={styleType === 'secondary' ? 'secondary' : 'primary'}
        disabled={isDisabled}
        selected={isSelected}
        state={buttonState === 'hover' ? 'hover' : undefined}
        style={
          styleType === 'transparent' ? 'transparent' :
          styleType === 'primary' || styleType === 'secondary' ? 'filled' : 'outlined'
        }
          className={clsx(
            className,
            styleType === 'secondary' && 'rds-button-dropdown--secondary',
            styleType === 'outline' && 'rds-button-dropdown__button',
            styleType === 'outline' && 'rds-button-dropdown--outline',
          )}
          textCase="uppercase"
          sx={mergeSx(styleToSx(inlineStyle), sx)}
      />
      <RdsMenu
        open={isDropdownOpen}
        anchorEl={anchorEl}
        onClose={handleClose}
        items={[]}
        slotProps={{ paper: { style: { minWidth: menuMinWidth }, className: clsx('rds-button-dropdown__menu', `rds-button-dropdown__menu--${menuSize}`, menuClassName) } }}
      >
        <div style={{ padding: 6, minWidth: menuMinWidth }}>
          {showSearch && (
            <div style={{ marginBottom: 6 }}>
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
          <div style={{ maxHeight: 220, overflowY: 'auto' }}>
            {filteredOptions.map(opt => (
              <div key={opt.id} className="rds-button-dropdown__option">
                {showUserAvatar && <RdsAvatar size="small" src={opt.avatarSrc} />}
                {multiSelect ? (
                  <RdsCheckbox
                    checked={selected.includes(opt.id)}
                    onChange={() => handleOptionChange(opt.id)}
                    isDisabled={opt.disabled}
                    labeltext= {opt.label}
                  />
                ) : showRadio ? (
                  <RdsRadio
                    options={[{ value: opt.id.toString(), label: opt.label }]}
                    value={selected[0]?.toString()}
                    onChange={() => handleOptionChange(opt.id)}
                    disabled={opt.disabled}
                    layout="icon with label"
                    className={styleType === 'outline' ? 'rds-button-dropdown__button rds-button-dropdown--outline' : ''}
                  />
                ) : (
                  <button
                    type="button"
                    aria-pressed={selected.includes(opt.id)}
                    className={clsx(
                      'rds-button-dropdown__option',
                      selected.includes(opt.id) && 'rds-button-dropdown__option--selected',
                      opt.disabled && 'rds-button-dropdown__option--disabled',
                    )}
                    onClick={() => !opt.disabled && handleOptionChange(opt.id)}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </RdsMenu>
    </>
  );
});
RdsButtonDropdown.displayName = 'RdsButtonDropdown';
export default RdsButtonDropdown;