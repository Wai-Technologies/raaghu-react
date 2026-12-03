import React from 'react';
import { Checkbox as MuiCheckbox, FormControlLabel, type CheckboxProps } from '@mui/material';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-checkbox.scss';

export interface RdsCheckboxProps extends Omit<CheckboxProps, 'style' | 'ref'> {
  labeltext?: string;
  /** Disables the checkbox. */
  disabled?: boolean;
  /** @deprecated Use `disabled`. */
  isDisabled?: boolean;
  style?: 'square' | 'circular';
  /**
   * @deprecated Use `disabled` instead.
   * `'hover'` only forces the hover look and is kept for backward compatibility.
   */
  state?: 'default' | 'disabled' | 'hover';
  status?: 'checked' | 'unchecked' | 'indeterminate';
  showText?: boolean;
  cssStyle?: React.CSSProperties;
}


const RdsCheckbox = React.forwardRef<HTMLDivElement, RdsCheckboxProps>(function RdsCheckbox({
  labeltext,
  isDisabled,
  style = 'square',
  state: stateProp,
  status,
  showText = true,
  className,
  cssStyle,
  color,
  onChange,
  disabled,
  checked: checkedProp,
  defaultChecked,
  inputProps,
  'aria-label': ariaLabel,
  ...props
}, ref) {
  if (isDisabled !== undefined) warnDeprecatedProp('RdsCheckbox', 'isDisabled', '`disabled`');
  if (stateProp !== undefined) warnDeprecatedProp('RdsCheckbox', 'state', '`disabled`');
  const state = stateProp ?? 'default';
  // Controlled when `checked` or `status` is supplied (`checked` wins when both are set);
  // otherwise uncontrolled, seeded from `defaultChecked`.
  const isControlled = checkedProp !== undefined || status !== undefined;
  const [uncontrolledChecked, setUncontrolledChecked] = React.useState<boolean>(defaultChecked ?? false);
  const checked = checkedProp !== undefined
    ? checkedProp
    : status !== undefined
      ? status === 'checked'
      : uncontrolledChecked;

  const currentIndeterminate = status === 'indeterminate';

  const isActuallyDisabled = isDisabled || state === 'disabled' || !!disabled;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>, value: boolean) => {
    if (!isControlled) setUncontrolledChecked(value);
    if (onChange) onChange(event, value);
  };

  // The input needs an accessible name when no visible label is rendered (axe `label` rule).
  const hasVisibleLabel = Boolean(labeltext) && showText;
  const hasInputName = Boolean(inputProps?.['aria-label'] || inputProps?.['aria-labelledby']);
  // An explicit `aria-label` prop is forwarded to the <input> (where assistive tech reads it).
  const resolvedInputProps = hasInputName
    ? inputProps
    : ariaLabel !== undefined
      ? { ...inputProps, 'aria-label': ariaLabel }
      : hasVisibleLabel
        ? inputProps
        : { ...inputProps, 'aria-label': labeltext || 'Checkbox' };

  const getCheckboxClasses = () => {
    const classes = ['rds-checkbox'];
    if (style) classes.push(`rds-checkbox__${style}`);
    if (checked) classes.push('rds-checkbox__checked');
    if (isActuallyDisabled) classes.push('rds-checkbox__disabled');
    if (currentIndeterminate) classes.push('rds-checkbox__indeterminate');
    if (state && state !== 'default') classes.push(`rds-checkbox__${state}`);
    if (color && color !== 'default') classes.push(`rds-checkbox__${color}`);
    if (labeltext && !showText) classes.push('rds-checkbox__text-hidden');
    if (status) classes.push(`rds-checkbox__${status}`);
    if (className) classes.push(className);
    return classes.join(' ');
  };

  const checkbox = (
    <MuiCheckbox
      checked={checked}
      disabled={isActuallyDisabled}
      indeterminate={currentIndeterminate}
      color={color}
      onChange={handleChange}
      {...props}
      inputProps={resolvedInputProps}
    />
  );

  if (labeltext) {
    return (
      <div ref={ref} className={getCheckboxClasses()} style={cssStyle}>
        <FormControlLabel
          control={checkbox}
          label={showText ? labeltext : ''}
          disabled={isActuallyDisabled}
        />
      </div>
    );
  }

  return (
    <div ref={ref} className={getCheckboxClasses()} style={cssStyle}>
      {checkbox}
    </div>
  );
});

RdsCheckbox.displayName = 'RdsCheckbox';
export default RdsCheckbox;
