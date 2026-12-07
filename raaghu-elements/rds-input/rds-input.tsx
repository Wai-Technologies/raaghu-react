import { forwardRef, useState, type InputHTMLAttributes, type ReactNode, type ChangeEvent, type KeyboardEvent, type FormEvent } from 'react';
import { TextField as MuiTextField, type TextFieldProps, InputAdornment } from '@mui/material';
import clsx from 'clsx';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-input.scss';

function getInputPlaceholder(layoutType: RdsInputProps['layout'] | undefined): string {
  switch (layoutType) {
    case 'password': return '••••••••';
    case 'phone number': return 'Enter Phone Number';
    case 'number': return 'Enter Number';
    case 'card number': return 'XXXX XXXX XXXX XXXX';
    case 'text':
    default: return 'Placeholder Text';
  }
}

export interface RdsInputProps extends Omit<TextFieldProps, 'variant' | 'style' | 'size' | 'component'> {
  label?: string;
  placeholder?: string;
  hintText?: string;
  errorMessage?: string;
  isMandatory?: boolean;
  variant?: 'outlined' | 'filled' | 'standard';
  size?: 'small' | 'medium' | 'large';
  layout?: 'text' | 'password' | 'phone number' | 'number' | 'card number';
  titlePosition?: string;
  style?: 'default' | 'pill' | 'bottom outline';
  /** Icon shown at the start (left) of the input field. */
  startIcon?: ReactNode;
  /** Icon shown at the end (right) of the input field. */
  endIcon?: ReactNode;
  /** Shows the input in its selected style. */
  selected?: boolean;
  /**
   * @deprecated Use `disabled`, `error` and `selected` instead.
   * `'active'` only forces the focused look and is kept for backward compatibility.
   */
  state?: 'default'|'active' | 'selected' | 'error' | 'disabled';
  /** @deprecated Use `startIcon` / `endIcon`. Set to `false` to hide `icon`. */
  showIcon?: boolean;
  /** @deprecated Use `startIcon` / `endIcon`. */
  iconPosition?: 'start' | 'end';
  /** @deprecated Use `startIcon` / `endIcon`. */
  icon?: ReactNode;
}

const RdsInput = forwardRef<HTMLDivElement, RdsInputProps>(({
  label,
  placeholder,
  hintText,
  errorMessage,
  isMandatory = false,
  variant = 'outlined',
  size = 'small',
  layout = 'text',
  titlePosition,
  style = 'default',
  state: stateProp,
  startIcon,
  endIcon,
  selected = false,
  showIcon,
  iconPosition: iconPositionProp,
  icon,
  InputProps: InputPropsProp,
  error,
  disabled,
  value,
  defaultValue,
  onChange,
  onFocus,
  onBlur,
  ...props
}, ref) => {
  if (stateProp !== undefined) warnDeprecatedProp('RdsInput', 'state', '`disabled`, `error` and `selected`');
  if (showIcon !== undefined) warnDeprecatedProp('RdsInput', 'showIcon', '`startIcon` / `endIcon`');
  if (iconPositionProp !== undefined) warnDeprecatedProp('RdsInput', 'iconPosition', '`startIcon` / `endIcon`');
  if (icon !== undefined) warnDeprecatedProp('RdsInput', 'icon', '`startIcon` / `endIcon`');
  const state = stateProp ?? 'default';
  const iconPosition = iconPositionProp ?? 'end';
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  // Seed uncontrolled state from `defaultValue`; it is not forwarded to MUI because `value` is always set.
  const [internalValue, setInternalValue] = useState<unknown>(() => defaultValue ?? '');
  // Previous `layout` kept in state (derived-state pattern) instead of a ref written during render.
  const [prevLayout, setPrevLayout] = useState(layout);
  const isControlled = value !== undefined;

  if (layout !== prevLayout) {
    setPrevLayout(layout);
    if (!isControlled) {
      setInternalValue('');
    }
  }


  const handleInternalChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) {
      setInternalValue(event.target.value);
    }
    onChange?.(event);
  };

  const currentValue = isControlled ? value : internalValue;
  const sizeClass = size === 'small' ? 'rds-input--small' : 
                     size === 'medium' ? 'rds-input--medium' : 
                     'rds-input--large';

  const pillClass = style === 'pill' ? 'rds-input--pill' : style === 'bottom outline' ? 'rds-input--bottom-outline' : '';
  
  const isFocusedDefault = state === 'default' && isFocused;
  const active = state === 'active' || isFocusedDefault;

  let stateClass = '';
  if (state === 'error' || error) {
    stateClass = 'rds-input--error';
  } else if (state === 'disabled' || disabled) {
    stateClass = 'rds-input--disabled';
  } else if (selected || state === 'selected' || isFocusedDefault) {
    stateClass = 'rds-input--selected';
  } else if (state === 'active') {
    stateClass = 'rds-input--active';
  }

  let inputType: string = 'text';
  switch (layout) {
    case 'password':
      inputType = showPassword ? 'text' : 'password';
      break;
    case 'number':
    case 'card number':
      inputType = 'tel';
      break;
    case 'phone number':
      inputType = 'tel';
      break;
    default:
      inputType = 'text';
  }
  
  const legacyIcon = icon && showIcon !== false ? icon : undefined;
  const resolvedStartIcon = startIcon ?? (iconPosition === 'start' ? legacyIcon : undefined);
  const resolvedEndIcon = endIcon ?? (iconPosition === 'end' ? legacyIcon : undefined);

  const renderIcon = (node: ReactNode, position: 'start' | 'end') => {
    if (node === undefined || node === null || node === false) return null;
    return (
      <InputAdornment position={position} className={`rds-input__icon rds-input__icon--${position}`}>
        {node}
      </InputAdornment>
    );
  };

  const handleNumericKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = [
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'Tab',
    ];
    if (e.ctrlKey || e.metaKey) return;

    const input = e.currentTarget;
    const selectionStart = input.selectionStart ?? input.value.length;
    const selectionEnd = input.selectionEnd ?? selectionStart;
    const hasPlus = input.value.startsWith('+');
    const isPlusKey = e.key === '+';
    const isDigit = /^[0-9]$/.test(e.key);

    if (isPlusKey && layout === 'phone number') {
      const atStart = selectionStart === 0;
      const replacingPlus = hasPlus && selectionStart === 0 && selectionEnd > 0;
      if (!atStart || (hasPlus && !replacingPlus)) {
        e.preventDefault();
      }
      return;
    } else if (isPlusKey && layout !== 'phone number') {
      e.preventDefault();
      return;
    }

    if (!isDigit && !allowedKeys.includes(e.key)) {
      e.preventDefault();
      return;
    }

    if (isDigit && layout === 'phone number') {
      const value = input.value;
      const selectedSegment = value.slice(selectionStart, selectionEnd);
      const digitsInValue = value.replace(/\D/g, '').length;
      const digitsInSelection = selectedSegment.replace(/\D/g, '').length;
      const maxDigits = hasPlus ? 12 : 10;
      if (digitsInValue - digitsInSelection >= maxDigits) {
        e.preventDefault();
      }
    }
  };

  const handlePhoneInput = (e: FormEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const orig = target.value;
    const startsWithPlus = orig.startsWith('+');
    let digits = orig.replace(/\D/g, '');
    const maxDigits = startsWithPlus ? 12 : 10;
    if (digits.length > maxDigits) digits = digits.slice(0, maxDigits);
    const next = (startsWithPlus ? '+' : '') + digits;
    if (orig !== next) {
      // Only sanitise the DOM value here; React's native `onChange` for this same input
      // event runs afterwards and reports the sanitised value once, with the real target.
      target.value = next;
    }
  };
  const computedPlaceholder = placeholder ?? getInputPlaceholder(layout);
  const inlineTitleClass = titlePosition === 'inline-title' ? 'rds-input--inline-title' : '';
  const numericInputProps: InputHTMLAttributes<HTMLInputElement> =
    layout === 'phone number' || layout === 'number' || layout === 'card number'
      ? {
          inputMode: layout === 'phone number' ? 'tel' : 'numeric',
          ...(layout === 'phone number' ? { pattern: '^(?:\\+\\d{12}|\\d{10})$' } : {}),
          onKeyDown: handleNumericKeyDown,
          ...(layout === 'phone number' ? { onInput: handlePhoneInput } : {}),
        }
      : {};

  return (
    <div className={clsx('rds-input', sizeClass, pillClass, stateClass, inlineTitleClass)}>
      {titlePosition === 'title-above' && label && (
        <label className="rds-input__label">
          {label}
          {isMandatory === true && (<span className="rds-input__asterisk">*</span>)}
        </label>
      )}
      <MuiTextField
        ref={ref}
        label={titlePosition === 'inline-title' ? label : ''}
        placeholder={computedPlaceholder}
        helperText={errorMessage || hintText}
        error={!!errorMessage || error || state === 'error'}
        disabled={disabled || state === 'disabled'}
        required={isMandatory}
        variant={variant}
        size={size === 'large' ? 'medium' : size}
        type={inputType}
        fullWidth
        focused={active}
        value={currentValue}
        onChange={handleInternalChange}
        onFocus={(e) => { setIsFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setIsFocused(false); onBlur?.(e); }}
        InputProps={{ 
          className: 'rds-input__field',
          classes: {
            root: active ? 'Mui-focused' : '',
            focused: active ? 'Mui-focused' : '',
          },
          startAdornment: renderIcon(resolvedStartIcon, 'start'),
          endAdornment: renderIcon(resolvedEndIcon, 'end'),
          inputProps: numericInputProps,
          ...(InputPropsProp || {}),
        }}
        {...props}
      />
    </div>
  );
});
RdsInput.displayName = 'RdsInput';
export default RdsInput;
