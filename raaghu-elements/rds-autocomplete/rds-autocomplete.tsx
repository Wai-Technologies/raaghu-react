import React from 'react';
import { Autocomplete as MuiAutocomplete, TextField, Chip, type AutocompleteProps } from '@mui/material';
import RdsCheckbox from '../rds-checkbox/rds-checkbox';
import Radio from '@mui/material/Radio';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { mergeSx } from '../shared/utils/styling-props';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-autocomplete.scss';

export interface RdsAutocompleteProps<T> extends Omit<AutocompleteProps<T, boolean, false, false>, 'renderInput' | 'ref'> {
  label?: string;
  showTitle?: boolean;
  placeholder?: string;
  helperText?: string;
  error?: boolean;
  disabled?: boolean; 
  variant?: 'standard' | 'outlined' | 'filled';
  isMandatory?: boolean;
  showHintText?: boolean;
  selectSize?: 'small' | 'medium' | 'large';
  controlStyle?: 'default' | 'bottom line';
  /** Opens the option list. */
  expanded?: boolean;
  /** Selects the first option. */
  selected?: boolean;
  /** @deprecated Use `expanded`, `selected` and `disabled` instead. */
  state?: 'default' | 'expanded' | 'selected' | 'disabled';
  isShowCheckbox?: boolean;
  isShowRadio?: boolean;
  isShowUser?: boolean;
  userIcon?: React.ReactNode;
  popupIcon?: React.ReactNode;
  openOnFocus?: boolean;
  allowMultiple?: boolean;
}

const RdsAutocomplete = React.forwardRef(function RdsAutocomplete<T extends { label?: string },>({
  label,
  showTitle = true,
  placeholder,
  helperText,
  error = false,
  variant = 'outlined',
  isMandatory = false,
  showHintText = false,
  selectSize = 'medium',
  controlStyle = 'default',
  state: stateProp,
  expanded: expandedProp,
  selected: selectedProp,
  isShowCheckbox = false,
  isShowRadio = false,
  isShowUser = false,
  userIcon,
  popupIcon,
  openOnFocus = false,
  allowMultiple = false,
  value: valueProp,
  defaultValue,
  onChange,
  open: openProp,
  onOpen,
  onClose,
  sx,
  ...props
}: RdsAutocompleteProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  if (stateProp !== undefined) warnDeprecatedProp('RdsAutocomplete', 'state', '`expanded`, `selected` and `disabled`');
  const state = stateProp ?? 'default';
  const isExpanded = expandedProp ?? state === 'expanded';
  const isSelected = selectedProp ?? state === 'selected';
  const isDisabled = Boolean(props.disabled) || state === 'disabled';
  const [selectedValue, setSelectedValue] = React.useState<T | T[] | null>(() => {
    if (defaultValue !== undefined) return defaultValue as T | T[] | null;
    return allowMultiple
      ? (isSelected && props.options ? [props.options[0] as T] : [])
      : (isSelected && props.options ? (props.options[0] as T) : null);
  });
  const isValueControlled = valueProp !== undefined;
  const [prevSync, setPrevSync] = React.useState({ isSelected, options: props.options, allowMultiple });
  if (prevSync.isSelected !== isSelected || (isSelected && prevSync.options !== props.options) || prevSync.allowMultiple !== allowMultiple) {
    setPrevSync({ isSelected, options: props.options, allowMultiple });
    if (isSelected && props.options) {
      setSelectedValue(allowMultiple ? [props.options[0] as T] : (props.options[0] as T));
    } else {
      setSelectedValue(allowMultiple ? [] : null);
    }
  }

  const [open, setOpen] = React.useState(isExpanded);
  
  React.useEffect(() => {
    setOpen(isExpanded);
  }, [isExpanded]);
  let sizeClass = '';
  if (selectSize === 'small') sizeClass = 'rds-autocomplete--small';
  else if (selectSize === 'large') sizeClass = 'rds-autocomplete--large';
  else sizeClass = 'rds-autocomplete--medium';

  const controlStyleClass = controlStyle === 'bottom line' ? 'rds-autocomplete__textfield--bottom-line' : '';

  return (
    <div className={`rds-autocomplete ${sizeClass} rds-autocomplete--root`}>
      {showTitle && label && (
        <label className={`rds-autocomplete__label rds-autocomplete__label--${selectSize}`}>
          {label}
          {isMandatory && (
            <Typography
              component="span"
              className="rds-autocomplete__asterisk"
              sx={{ color: 'var(--rds-error-main)', ml: 'var(--rds-spacing-micro)', fontSize: 'inherit', fontWeight: 700 }}
            >
              *
            </Typography>
          )}
        </label>
      )}
    <MuiAutocomplete
      ref={ref}
      {...props}
      multiple={allowMultiple}
      limitTags={allowMultiple ? 4 : undefined}
      renderTags={allowMultiple ? (value, getTagProps) => {
        const visibleTags = value.slice(0, 4);
        const remainingCount = value.length - 4;
        
        return (
          <>
            {visibleTags.map((option, index) => {
              const { key: tagKey, ...restTagProps } = getTagProps({ index });
              return (
              <Chip
                key={tagKey ?? index}
                variant="filled"
                label={(option as T)?.label || String(option)}
                size="small"
                {...restTagProps}
                className={`rds-autocomplete__chip rds-autocomplete__chip--${selectSize}`}
              />
              );
            })}
            {remainingCount > 0 && (
              <Chip
                variant="filled"
                label={`+${remainingCount} more`}
                size="small"
                className={`rds-autocomplete__chip rds-autocomplete__chip--${selectSize} rds-autocomplete__chip--overflow`}
              />
            )}
          </>
        );
      } : undefined}
      sx={mergeSx({ width: '100%' }, sx)}
      slotProps={{
        paper: {
          className: 'rds-autocomplete__dropdown-paper',
        },
      }}
      ListboxProps={{
        sx: {
          '& .MuiAutocomplete-option': {
            minWidth: 'fit-content',
          }
        }
      }}
      open={openProp ?? open}
      onOpen={(event) => {
        if (!isExpanded) {
          setOpen(true);
        }
        onOpen?.(event);
      }}
      onClose={(event, reason) => {
        if (!isExpanded) {
          setOpen(false);
        }
        onClose?.(event, reason);
      }}
      disabled={isDisabled}
      value={(isValueControlled ? valueProp : selectedValue) as typeof valueProp}
      onChange={(event, value, reason, details) => {
        if (!isValueControlled) {
          setSelectedValue(value as T | T[] | null);
        }
        onChange?.(event, value, reason, details);
      }}
        renderOption={({ key: optionKey, ...optionProps }, option, { selected: checked }) => {
          const showDefault = !isShowCheckbox && !isShowRadio && !isShowUser;
          const singleMode = [isShowCheckbox, isShowRadio, isShowUser].filter(Boolean).length === 1;
          const multiMode = [isShowCheckbox, isShowRadio, isShowUser].filter(Boolean).length > 1;
          const labelGap = (() => {
            if (multiMode) return 2;
            if (singleMode && isShowUser) return 6;
            if (singleMode) return 4;
            return 8;
          })();
          if (showDefault) {
            return (
              <li key={optionKey} {...optionProps}>
                <Box sx={{ display: 'flex', alignItems: 'center', p: 0, ml: 0.2, mr: 3, gap: 1.5 }}>
                  <span>{(option as T).label || String(option)}</span>
                </Box>
              </li>
            );
          }
          return (
            <li key={optionKey} {...optionProps} style={{ display: 'flex', alignItems: 'center', padding: 0, width: '100%' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: `${labelGap}px`, ml: 0.5, mr: 0.5, width: '100%', overflow: 'hidden' }}>
                {(isShowCheckbox) && (
                  <RdsCheckbox status={checked ? 'checked' : 'unchecked'} tabIndex={-1} disableRipple sx={{ p: 'var(--rds-spacing-xxs)', flexShrink: 0 }} />
                )}
                {(isShowUser) && (
                  <Box sx={{ display: 'flex', alignItems: 'center', p: 'var(--rds-spacing-xxs)', flexShrink: 0 }}>
                    {userIcon}
                  </Box>
                )}
                {(isShowRadio) && (
                  <Radio checked={checked} tabIndex={-1} disableRipple sx={{ p: 'var(--rds-spacing-xxs)', flexShrink: 0 }} />
                )}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(option as T).label || String(option)}</span>
              </Box>
            </li>
          );
        }}

        popupIcon={popupIcon}
        renderInput={(params) => {
          const effectiveValue = isValueControlled ? valueProp : selectedValue;
          const shouldShowPlaceholder = allowMultiple
            ? (Array.isArray(effectiveValue) ? effectiveValue.length === 0 : !effectiveValue)
            : true;

          return (
            <TextField
              {...params}
              placeholder={shouldShowPlaceholder ? placeholder : ''}
              helperText={helperText ?? '\u00A0'}
              error={error}
              variant={variant}
              className={`rds-autocomplete__textfield ${sizeClass} ${controlStyleClass} ${!showHintText ? 'rds-autocomplete__textfield--hidden-helper' : ''}`}
              inputProps={{
                ...params.inputProps,
                'aria-label': params.inputProps?.['aria-label'] || label,
              }}
              onFocus={(e) => {
                if (openOnFocus && !isExpanded) {
                  setOpen(true);
                }
                if (params.inputProps?.onFocus) {
                  params.inputProps.onFocus(e as React.FocusEvent<HTMLInputElement>);
                }
              }}
            />
          );
        }}
    />
    </div>
  );
}) as (<T extends { label?: string }>(
  props: RdsAutocompleteProps<T> & React.RefAttributes<HTMLDivElement>,
) => React.ReactElement | null) & { displayName?: string };

RdsAutocomplete.displayName = 'RdsAutocomplete';
export default RdsAutocomplete;
