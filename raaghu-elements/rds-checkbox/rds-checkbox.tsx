import React from 'react';
import { Checkbox as MuiCheckbox, FormControlLabel, type CheckboxProps } from '@mui/material';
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
  isDisabled = false,
  style = 'square',
  state = 'default',
  status,
  showText = true,
  className,
  cssStyle,
  color,
  onChange,
  disabled,
  ...props
}, ref) {
  const getInitialCheckedState = () => {
    if (status !== undefined) {
      return status === 'checked';
    }
    return false;
  };

  const getInitialIndeterminateState = () => {
    if (status !== undefined) {
      return status === 'indeterminate';
    }
    return false;
  };

  const [checked, setChecked] = React.useState(getInitialCheckedState());

  React.useEffect(() => {
    if (status !== undefined) {
      setChecked(status === 'checked');
    }
  }, [status]);

  const currentIndeterminate = getInitialIndeterminateState();

  const isActuallyDisabled = isDisabled || state === 'disabled' || !!disabled;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>, value: boolean) => {
    setChecked(value);
    if (onChange) onChange(event, value);
  };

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
