import { useId, useState, useRef, type FocusEvent, type HTMLAttributes, type ReactNode, type Ref, type SyntheticEvent } from 'react';
import { useIsomorphicLayoutEffect } from '../../raaghu-react-themes/src/utils/use-isomorphic-layout-effect';
import {
  Autocomplete as MuiAutocomplete,
  TextField,
  Chip,
  type AutocompleteProps,
  type AutocompleteValue,
  type AutocompleteRenderValueGetItemProps,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import RdsCheckbox from '../rds-checkbox/rds-checkbox';
import Radio from '@mui/material/Radio';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { resolveDeprecatedProp, warnDeprecatedProp } from '../shared/utils/deprecation';
import clsx from 'clsx';
import './rds-autocomplete.scss';

type RdsAutocompleteMuiProps<T> = AutocompleteProps<T, boolean, false, false>;

export interface RdsAutocompleteProps<T> extends Omit<RdsAutocompleteMuiProps<T>, 'renderInput' | 'component' | 'size' | 'ListboxProps'> {
  /** @deprecated Use `slotProps.listbox` instead. */
  ListboxProps?: HTMLAttributes<HTMLElement> & { sx?: SxProps<Theme>; ref?: Ref<Element> };
  /** Label text of the field. */
  label?: string;
  /** Placeholder text of the input. */
  placeholder?: string;
  /** Hint text shown below the field. */
  helperText?: string;
  /** Shows the field in the error state. @default false */
  error?: boolean;
  disabled?: boolean;
  /** MUI text field variant. @default 'outlined' */
  variant?: 'standard' | 'outlined' | 'filled';
  /** Marks the field as required: shows an asterisk after the label and sets `aria-required` on the input. */
  required?: boolean;
  /** Legacy grouped toggles for title, mandatory and hint; the matching direct props are preferred. */
  display?: {
    /** @deprecated Use `showTitle` instead. */
    title?: 'visible' | 'hidden';
    /** @deprecated Use `required` instead. */
    mandatory?: 'required' | 'optional';
    /** @deprecated Use `showHintText` instead. */
    hint?: 'visible' | 'hidden';
  };
  /** Control size. */
  size?: 'small' | 'medium' | 'large';
  /** @deprecated Use `size`. */
  selectSize?: 'small' | 'medium' | 'large';
  /** Style of the input control; 'bottom line' shows only a bottom border. @default 'default' */
  controlStyle?: 'default' | 'bottom line';
  /** Selects the first available option when no value/defaultValue is provided. */
  selected?: boolean;
  /** Decoration shown before each option: a checkbox, a radio, the option icon (`avatar`) or nothing. Takes precedence over `optionDecorators`. */
  optionVariant?: 'checkbox' | 'radio' | 'avatar' | 'none';
  /** @deprecated Use `optionVariant` instead. */
  optionDecorators?: {
    checkbox?: 'visible' | 'hidden';
    radio?: 'visible' | 'hidden';
    user?: 'visible' | 'hidden';
  };
  /** @deprecated Use `getOptionIcon` instead. */
  userIcon?: ReactNode;
  /** Returns the icon shown before an option when `optionVariant` is `avatar`. Takes precedence over `userIcon`. */
  getOptionIcon?: (option: T) => ReactNode;
  popupIcon?: ReactNode;
  /** @deprecated Use `openOnFocus` and `multiple` instead. */
  behavior?: {
    openOnFocus?: 'on' | 'off';
    multiple?: 'on' | 'off';
  };
  /** Hides the clear-all control when the field width is at or below large mobile (414px). */
  hideClearAllOnMobile?: boolean;
  /** Shows the label above the field. Defaults to `true`. `display.title` takes precedence. */
  showTitle?: boolean;
  /** Shows the helper text. Defaults to `false`. `display.hint` takes precedence. */
  showHintText?: boolean;
  /** Shows a checkbox before each option. Defaults to `false`. `optionDecorators.checkbox` takes precedence. */
  showCheckbox?: boolean;
  /** @deprecated Use `showCheckbox`. */
  isShowCheckbox?: boolean;
  /** Shows a radio before each option. Defaults to `false`. `optionDecorators.radio` takes precedence. */
  showRadio?: boolean;
  /** @deprecated Use `showRadio`. */
  isShowRadio?: boolean;
  /** Shows `userIcon` before each option. Defaults to `false`. `optionDecorators.user` takes precedence. */
  showUser?: boolean;
  /** @deprecated Use `showUser`. */
  isShowUser?: boolean;
  /** @deprecated Use `required` instead. */
  isMandatory?: boolean;
  /** @deprecated Use `multiple` instead. */
  allowMultiple?: boolean;
}

type SxArray = Extract<SxProps<Theme>, ReadonlyArray<unknown>>;
const toSxArray = (sx: SxProps<Theme> | undefined): SxArray =>
  (Array.isArray(sx) ? sx : sx ? [sx] : []) as SxArray;

const LISTBOX_BASE_SX = {
  '& .MuiAutocomplete-option': {
    minWidth: 'fit-content',
  },
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

const shallowEqualObjects = (a: Record<string, unknown>, b: Record<string, unknown>) => {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return keysA.length === keysB.length && keysA.every((key) => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]));
};

/** True when both option lists hold the same options, even if the arrays (or option objects) are new instances. */
const sameOptions = (a: readonly unknown[] | undefined, b: readonly unknown[] | undefined) => {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((option, index) => {
    const other = b[index];
    return Object.is(option, other) || (isPlainObject(option) && isPlainObject(other) && shallowEqualObjects(option, other));
  });
};

const deriveSelection = <T,>(selected: boolean, options: readonly T[] | undefined, multiple: boolean): T | T[] | null => {
  if (selected && options && options.length > 0) {
    return multiple ? [options[0]] : options[0];
  }
  return multiple ? [] : null;
};

const RdsAutocomplete = <T extends { label?: string },>(
  props: RdsAutocompleteProps<T> & { 'data-testid'?: string },
) => {
  const isValueControlled = Object.prototype.hasOwnProperty.call(props, 'value');
  const {
  label,
  placeholder,
  helperText,
  error = false,
  variant = 'outlined',
  required,
  display,
  size: sizeProp,
  selectSize,
  controlStyle = 'default',
  selected: isSelected = false,
  optionDecorators,
  optionVariant,
  userIcon,
  getOptionIcon,
  popupIcon,
  behavior,
  hideClearAllOnMobile = false,
  showTitle: showTitleProp,
  showHintText: showHintTextProp,
  showCheckbox: showCheckboxProp,
  showRadio: showRadioProp,
  showUser: showUserProp,
  isShowCheckbox: isShowCheckboxProp,
  isShowRadio: isShowRadioProp,
  isShowUser: isShowUserProp,
  isMandatory,
  allowMultiple,
  openOnFocus: openOnFocusProp,
  multiple: multipleProp,
  id,
  value,
  defaultValue,
  onChange,
  open: openProp,
  onOpen,
  onClose,
  sx,
  slotProps,
  ListboxProps,
  getOptionLabel,
  renderValue,
  clearIcon,
  disabled,
  'data-testid': dataTestId,
  ...muiAutocompleteProps
} = props;
  if (display?.mandatory !== undefined) warnDeprecatedProp('RdsAutocomplete', 'display.mandatory', '`required`');
  if (behavior !== undefined) warnDeprecatedProp('RdsAutocomplete', 'behavior', '`openOnFocus` and `multiple`');
  if (optionDecorators !== undefined) warnDeprecatedProp('RdsAutocomplete', 'optionDecorators', '`optionVariant`');
  if (userIcon !== undefined) warnDeprecatedProp('RdsAutocomplete', 'userIcon', '`getOptionIcon`');
  if (isMandatory !== undefined) warnDeprecatedProp('RdsAutocomplete', 'isMandatory', '`required`');
  if (allowMultiple !== undefined) warnDeprecatedProp('RdsAutocomplete', 'allowMultiple', '`multiple`');

  const selectSizeResolved =
    resolveDeprecatedProp(sizeProp, selectSize, 'RdsAutocomplete', 'selectSize', '`size`') ?? 'medium';

  const showTitle = display?.title ? display.title === 'visible' : (showTitleProp ?? true);
  const isRequired = required ?? (display?.mandatory ? display.mandatory === 'required' : (isMandatory ?? false));
  const showHintText = display?.hint ? display.hint === 'visible' : (showHintTextProp ?? false);
  const showDecorator = (variant: 'checkbox' | 'radio' | 'avatar', key: 'checkbox' | 'radio' | 'user', legacy?: boolean) => {
    if (optionVariant !== undefined) return optionVariant === variant;
    const decorator = optionDecorators?.[key];
    return decorator ? decorator === 'visible' : (legacy ?? false);
  };
  const isShowCheckbox = showDecorator(
    'checkbox',
    'checkbox',
    resolveDeprecatedProp(showCheckboxProp, isShowCheckboxProp, 'RdsAutocomplete', 'isShowCheckbox', '`showCheckbox`'),
  );
  const isShowRadio = showDecorator(
    'radio',
    'radio',
    resolveDeprecatedProp(showRadioProp, isShowRadioProp, 'RdsAutocomplete', 'isShowRadio', '`showRadio`'),
  );
  const isShowUser = showDecorator(
    'avatar',
    'user',
    resolveDeprecatedProp(showUserProp, isShowUserProp, 'RdsAutocomplete', 'isShowUser', '`showUser`'),
  );
  const openOnFocus = openOnFocusProp ?? (behavior?.openOnFocus ? behavior.openOnFocus === 'on' : false);
  const allowMultipleResolved = multipleProp ?? (behavior?.multiple ? behavior.multiple === 'on' : (allowMultiple ?? false));

  const options = muiAutocompleteProps.options;
  const generatedId = useId();
  const inputId = id ?? `rds-autocomplete-${generatedId}`;

  const [selected, setSelected] = useState<T | T[] | null>(() =>
    defaultValue !== undefined ? defaultValue : deriveSelection(isSelected, options, allowMultipleResolved),
  );
  const [prevSelectionProps, setPrevSelectionProps] = useState({ selected: isSelected, options, allowMultiple: allowMultipleResolved });

  if (
    !isValueControlled && (
      isSelected !== prevSelectionProps.selected ||
      allowMultipleResolved !== prevSelectionProps.allowMultiple ||
      !sameOptions(options, prevSelectionProps.options)
    )
  ) {
    const selectedPropChanged = isSelected !== prevSelectionProps.selected;
    const multipleChanged = allowMultipleResolved !== prevSelectionProps.allowMultiple;
    const optionsChanged = !sameOptions(options, prevSelectionProps.options);
    setPrevSelectionProps({ selected: isSelected, options, allowMultiple: allowMultipleResolved });

    if (selectedPropChanged || multipleChanged) {
      setSelected(deriveSelection(isSelected, options, allowMultipleResolved));
    } else if (optionsChanged) {
      const optionList = options ?? [];
      const stillPresent = (item: T) => optionList.some((opt) => Object.is(opt, item) || (
        isPlainObject(opt) && isPlainObject(item) && shallowEqualObjects(opt, item)
      ));
      if (allowMultipleResolved) {
        const kept = Array.isArray(selected) ? selected.filter(stillPresent) : [];
        if (kept.length > 0) {
          setSelected(kept);
        } else {
          setSelected(deriveSelection(isSelected, options, true));
        }
      } else {
        const current = Array.isArray(selected) ? selected[0] : selected;
        if (current != null && stillPresent(current as T)) {
          setSelected(current as T);
        } else {
          setSelected(deriveSelection(isSelected, options, false));
        }
      }
    }
  }

  const currentValue = isValueControlled ? value : selected;

  const handleChange = (
    event: SyntheticEvent,
    newValue: AutocompleteValue<T, boolean, false, false>,
    reason: Parameters<NonNullable<RdsAutocompleteMuiProps<T>['onChange']>>[2],
    details?: Parameters<NonNullable<RdsAutocompleteMuiProps<T>['onChange']>>[3],
  ) => {
    if (!isValueControlled) setSelected(newValue);
    onChange?.(event, newValue, reason, details);
  };

  const isOpenControlled = openProp !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);

  const open = isOpenControlled ? openProp : internalOpen;
  const setUncontrolledOpen = (next: boolean) => {
    if (!isOpenControlled) setInternalOpen(next);
  };

  let sizeClass = '';
  if (selectSizeResolved === 'small') sizeClass = 'rds-autocomplete--small';
  else if (selectSizeResolved === 'large') sizeClass = 'rds-autocomplete--large';
  else sizeClass = 'rds-autocomplete--medium';

  const controlStyleClass = controlStyle === 'bottom line' ? 'rds-autocomplete__textfield--bottom-line' : '';

  const selectedCount = allowMultipleResolved && Array.isArray(currentValue) ? currentValue.length : 0;
  const hideClearAll = allowMultipleResolved && selectedCount <= 1;

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1024);
  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? el.offsetWidth;
      setContainerWidth(width);
    });
    ro.observe(el);
    setContainerWidth(el.offsetWidth);
    return () => ro.disconnect();
  }, []);

  const MOBILE_LG_MAX_WIDTH = 414;
  const shouldHideClearAll = hideClearAllOnMobile && containerWidth <= MOBILE_LG_MAX_WIDTH;

  const responsiveLimitTags = containerWidth <= 200 ? 1 : containerWidth <= 320 ? 2 : 3;

  const optionText = (option: T) => (getOptionLabel ? getOptionLabel(option) : option.label || String(option));

  const renderChips: RdsAutocompleteMuiProps<T>['renderValue'] = (chipValue, getItemProps) => {
    const values = Array.isArray(chipValue) ? chipValue : [chipValue];
    const getChipProps = getItemProps as AutocompleteRenderValueGetItemProps<true>;
    const limit = responsiveLimitTags;
    const visibleTags = values.slice(0, limit);
    const remainingCount = values.length - limit;

    return (
      <>
        {visibleTags.map((option, index) => {
          const { key: tagKey, ...restTagProps } = getChipProps({ index });
          return (
            <Chip
              variant="filled"
              label={optionText(option)}
              size="small"
              {...restTagProps}
              key={tagKey ?? index}
              className={`rds-autocomplete__chip rds-autocomplete__chip--${selectSizeResolved}`}
            />
          );
        })}
        {remainingCount > 0 && (
          <Chip
            variant="filled"
            label={`+${remainingCount}`}
            size="small"
            className={`rds-autocomplete__chip rds-autocomplete__chip--${selectSizeResolved} rds-autocomplete__chip--overflow`}
          />
        )}
      </>
    );
  };

  type ListboxSlotProps = NonNullable<NonNullable<RdsAutocompleteMuiProps<T>['slotProps']>['listbox']>;
  type ListboxSlotPropsObject = Exclude<ListboxSlotProps, (...args: never[]) => unknown>;
  const consumerListbox = slotProps?.listbox;
  const mergeListbox = (consumer: ListboxSlotPropsObject | undefined) =>
    ({
      ...ListboxProps,
      ...consumer,
      sx: [LISTBOX_BASE_SX, ...toSxArray(ListboxProps?.sx), ...toSxArray(consumer?.sx)],
    }) as ListboxSlotPropsObject;
  const listboxSlotProps: ListboxSlotProps =
    typeof consumerListbox === 'function'
      ? (ownerState) => mergeListbox(consumerListbox(ownerState) as ListboxSlotPropsObject)
      : mergeListbox(consumerListbox);

  type PopperSlotProps = NonNullable<NonNullable<RdsAutocompleteMuiProps<T>['slotProps']>['popper']>;
  type PopperSlotPropsObject = Exclude<PopperSlotProps, (...args: never[]) => unknown>;
  const consumerPopper = slotProps?.popper;
  const mergePopper = (consumer: PopperSlotPropsObject | undefined) =>
    ({ ...consumer, className: clsx('rds-autocomplete__popper', consumer?.className) }) as PopperSlotPropsObject;
  const popperSlotProps: PopperSlotProps =
    typeof consumerPopper === 'function'
      ? (ownerState) => mergePopper(consumerPopper(ownerState) as PopperSlotPropsObject)
      : mergePopper(consumerPopper);

  return (
    <div
      ref={containerRef}
      className={`rds-autocomplete ${sizeClass} rds-autocomplete--root`}
      data-testid={dataTestId}
    >
      {showTitle && label && (
        <label htmlFor={inputId} className={`rds-autocomplete__label rds-autocomplete__label--${selectSizeResolved}`}>
          {label}
          {isRequired && (
            <Typography
              component="span"
              aria-hidden="true"
              className="rds-autocomplete__asterisk"
              sx={{ color: 'var(--rds-error-main)', ml: 'var(--rds-spacing-micro)', fontSize: 'inherit', fontWeight: 700 }}
            >
              *
            </Typography>
          )}
        </label>
      )}
    <MuiAutocomplete
      {...muiAutocompleteProps}
      id={inputId}
      getOptionLabel={getOptionLabel}
      multiple={allowMultipleResolved}
      limitTags={allowMultipleResolved ? responsiveLimitTags : undefined}
      clearIcon={hideClearAll || shouldHideClearAll ? null : clearIcon}
      renderValue={renderValue ?? (allowMultipleResolved ? renderChips : undefined)}
      sx={[{ width: '100%' }, ...toSxArray(sx)]}
      slotProps={{ ...slotProps, listbox: listboxSlotProps, popper: popperSlotProps }}
      open={open}
      onOpen={(event) => {
        setUncontrolledOpen(true);
        onOpen?.(event);
      }}
      onClose={(event, reason) => {
        setUncontrolledOpen(false);
        onClose?.(event, reason);
      }}
      disabled={disabled}
      value={currentValue}
      onChange={handleChange}
        renderOption={(optionProps, option, { selected: checked }) => {
          const { key: optionKey, ...optionLiProps } = optionProps;
          const showDefault = !isShowCheckbox && !isShowRadio && !isShowUser;
          const singleMode = [isShowCheckbox, isShowRadio, isShowUser].filter(Boolean).length === 1;
          const multiMode = [isShowCheckbox, isShowRadio, isShowUser].filter(Boolean).length > 1;
          const labelGap = multiMode ? 2 : (singleMode && isShowUser ? 6 : (singleMode ? 4 : 8));
          if (showDefault) {
            return (
              <li {...optionLiProps} key={optionKey}>
                <Box sx={{ display: 'flex', alignItems: 'center', p: 0, ml: 0.2, mr: 3, gap: 1.5 }}>
                  <span>{optionText(option)}</span>
                </Box>
              </li>
            );
          }
          return (
            <li {...optionLiProps} style={{ display: 'flex', alignItems: 'center', padding: 0, width: '100%' }} key={optionKey}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: `${labelGap}px`, ml: 0.5, mr: 0.5, width: '100%', overflow: 'hidden' }}>
                {(isShowCheckbox) && (
                  <RdsCheckbox status={checked ? 'checked' : 'unchecked'} tabIndex={-1} disableRipple sx={{ p: 'var(--rds-spacing-xxs)', flexShrink: 0 }} />
                )}
                {(isShowUser) && (
                  <Box sx={{ display: 'flex', alignItems: 'center', p: 'var(--rds-spacing-xxs)', flexShrink: 0 }}>
                    {getOptionIcon ? getOptionIcon(option) : userIcon}
                  </Box>
                )}
                {(isShowRadio) && (
                  <Radio checked={checked} tabIndex={-1} disableRipple sx={{ p: 'var(--rds-spacing-xxs)', flexShrink: 0 }} />
                )}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{optionText(option)}</span>
              </Box>
            </li>
          );
        }}

        popupIcon={popupIcon}
        renderInput={(params) => {
          const { slotProps: paramsSlotProps, ...textFieldParams } = params;
          const paramsInputProps = paramsSlotProps.htmlInput;
          const shouldShowPlaceholder = allowMultipleResolved
            ? (Array.isArray(currentValue) ? currentValue.length === 0 : !currentValue)
            : !currentValue;

          return (
            <TextField
              {...textFieldParams}
              placeholder={shouldShowPlaceholder ? placeholder : ''}
              helperText={helperText ?? ' '}
              error={error}
              variant={variant}
              className={`rds-autocomplete__textfield ${sizeClass} ${controlStyleClass} ${!showHintText ? 'rds-autocomplete__textfield--hidden-helper' : ''}`}
              slotProps={{
                ...paramsSlotProps,
                htmlInput: {
                  ...paramsInputProps,
                  'aria-label': label || placeholder || 'Autocomplete',
                  ...(isRequired ? { 'aria-required': true } : {}),
                },
              }}
              onFocus={(e) => {
                if (openOnFocus && !open) {
                  setUncontrolledOpen(true);
                  onOpen?.(e);
                }
                paramsInputProps?.onFocus?.(e as FocusEvent<HTMLInputElement>);
              }}
            />
          );
        }}
    />
    </div>
  );
};

RdsAutocomplete.displayName = 'RdsAutocomplete';
export default RdsAutocomplete;
