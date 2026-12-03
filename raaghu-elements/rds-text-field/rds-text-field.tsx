import { TextField as MuiTextField, type TextFieldProps, type SxProps, type Theme } from '@mui/material';
import type { FormHelperTextProps } from '@mui/material/FormHelperText';
import clsx from 'clsx';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-text-field.scss';

/** MUI `TextField` with Raaghu styling. `errorMessage` sets `error` and replaces `helperText`. */
export interface RdsTextFieldProps extends Omit<TextFieldProps, 'component' | 'FormHelperTextProps'> {
  /** @deprecated Use `slotProps.formHelperText` instead. */
  FormHelperTextProps?: Partial<FormHelperTextProps>;
  /** @deprecated Use `required` instead. */
  isRequired?: boolean;
  /** @deprecated Use `error` and `helperText` instead. */
  errorMessage?: string;
}

const toSxArray = (sx: SxProps<Theme> | undefined) => (Array.isArray(sx) ? sx : sx ? [sx] : []);

const HELPER_TEXT_SX = {
  width: '100%',
  boxSizing: 'border-box',
  marginLeft: 'var(--rds-text-field-helper-margin-inline, var(--rds-spacing-none))',
  marginRight: 'var(--rds-text-field-helper-margin-inline, var(--rds-spacing-none))',
  textAlign: 'right',
} as const;

const RdsTextField = ({
  required,
  isRequired,
  errorMessage,
  error,
  helperText,
  defaultValue,
  className,
  FormHelperTextProps: legacyFormHelperTextProps,
  slotProps: consumerSlotProps,
  ...props
}: RdsTextFieldProps) => {
  if (isRequired !== undefined) warnDeprecatedProp('RdsTextField', 'isRequired', '`required`');
  if (errorMessage !== undefined) warnDeprecatedProp('RdsTextField', 'errorMessage', '`error` and `helperText`');
  if (legacyFormHelperTextProps !== undefined) {
    warnDeprecatedProp('RdsTextField', 'FormHelperTextProps', '`slotProps.formHelperText`');
  }
  const rootClassName = clsx('rds-text-field', className);
  const consumerFormHelperTextProps =
    typeof consumerSlotProps?.formHelperText === 'object' && consumerSlotProps?.formHelperText !== null
      ? (consumerSlotProps.formHelperText as FormHelperTextProps)
      : undefined;

  const formHelperTextSlotProps: FormHelperTextProps = {
    ...legacyFormHelperTextProps,
    ...consumerFormHelperTextProps,
    className: clsx(
      'rds-text-field__helper-text',
      legacyFormHelperTextProps?.className,
      consumerFormHelperTextProps?.className,
    ),
    sx: [
      HELPER_TEXT_SX,
      ...toSxArray(legacyFormHelperTextProps?.sx),
      ...toSxArray(consumerFormHelperTextProps?.sx),
    ],
  };

  const uncontrolledDefault =
    defaultValue !== undefined && props.value === undefined ? { defaultValue } : {};

  return (
    <MuiTextField
      error={error || !!errorMessage}
      helperText={errorMessage || helperText}
      required={required ?? isRequired ?? false}
      slotProps={{
        ...consumerSlotProps,
        formHelperText: formHelperTextSlotProps,
      }}
      {...uncontrolledDefault}
      {...props}
      className={rootClassName}
    />
  );
};
RdsTextField.displayName = 'RdsTextField';
export default RdsTextField;
