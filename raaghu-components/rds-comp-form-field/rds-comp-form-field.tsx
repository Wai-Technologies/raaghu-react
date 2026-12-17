import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  FormControl as MuiFormControl,
  FormHelperText as MuiFormHelperText,
  FormLabel as MuiFormLabel,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import {
  useController,
  type Control,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
  type UseControllerProps,
} from 'react-hook-form';
import RdsInput from '../../raaghu-elements/rds-input/rds-input';
import RdsTextArea from '../../raaghu-elements/rds-text-area/rds-text-area';
import RdsSelect from '../../raaghu-elements/rds-select/rds-select';
import RdsAutocomplete from '../../raaghu-elements/rds-autocomplete/rds-autocomplete';
import RdsCheckbox from '../../raaghu-elements/rds-checkbox/rds-checkbox';
import RdsSwitch from '../../raaghu-elements/rds-switch/rds-switch';
import RdsRadio from '../../raaghu-elements/rds-radio/rds-radio';
import './rds-comp-form-field.scss';

export interface RdsCompFormFieldAriaProps {
  'aria-invalid': boolean;
  'aria-describedby'?: string;
  'aria-required'?: boolean;
}

export interface RdsCompFormFieldRenderProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  /** Field value, handlers and name from `react-hook-form`, plus the `id` the label points to. */
  field: ControllerRenderProps<TFieldValues, TName> & { id: string };
  /** Validation state of the field. */
  fieldState: ControllerFieldState;
  /** True when the validation message is shown (field touched or form submitted). */
  error: boolean;
  /** ARIA attributes to spread on the input element. */
  ariaProps: RdsCompFormFieldAriaProps;
  /** The field's `size`, to pass to the inputs you render. */
  size?: RdsCompFormFieldSize;
}

export type RdsCompFormFieldSize = 'small' | 'medium' | 'large';

export interface RdsCompFormFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  /** Field name in the form values; dot paths such as `address.city` are supported. */
  name: TName;
  /** Label of the field. A `label` set on the child input takes precedence, so it is never shown twice. */
  label?: string;
  /** Hint shown under the field. Replaced by the validation message while the field is invalid. */
  helperText?: string;
  /** Shows the required marker and sets `aria-required`. Validation itself comes from the schema or `rules`. */
  required?: boolean;
  /** Disables the field. `react-hook-form` leaves disabled fields out of the submitted values. */
  disabled?: boolean;
  /** Shows the value without letting the user change it. The value is still submitted. Applies to `RdsInput`, `RdsTextArea`, `RdsSelect` and native inputs. */
  readOnly?: boolean;
  /** Size of the child input. Inputs without a `large` size use `medium`. Defaults to the input's own size. */
  size?: RdsCompFormFieldSize;
  /** Direction of the options of an `RdsRadio` child or a `group` field. @default 'vertical' */
  orientation?: 'vertical' | 'horizontal';
  /** Renders the field as a `fieldset` with the label as its `legend`, for groups of checkboxes or switches. */
  group?: boolean;
  /**
   * One input element: `RdsInput`, `RdsTextArea`, `RdsSelect`, `RdsAutocomplete`, `RdsCheckbox`,
   * `RdsSwitch`, `RdsRadio` or any element that takes `value`, `onChange` and `onBlur`.
   * The field injects `value`, `onChange`, `onBlur`, `name`, `error`, `id` and the ARIA attributes.
   */
  children?: ReactElement;
  /** Renders the input yourself instead of `children`. */
  render?: (props: RdsCompFormFieldRenderProps<TFieldValues, TName>) => ReactNode;
  /** Form control from `useForm`. Defaults to the one provided by `RdsCompForm`. */
  control?: Control<TFieldValues>;
  /** Validation rules, for forms without a schema resolver. */
  rules?: UseControllerProps<TFieldValues, TName>['rules'];
  /** Class name of the root element. */
  className?: string;
  /** MUI system styles of the root element. */
  sx?: SxProps<Theme>;
}

type FieldKind = 'input' | 'textarea' | 'select' | 'autocomplete' | 'checkbox' | 'switch' | 'radio' | 'native' | 'custom';

type Handler = (...args: unknown[]) => void;

type SlotProps = Record<string, Record<string, unknown> | undefined>;

interface ChildProps {
  id?: string;
  label?: string;
  labelPlacement?: string;
  multiple?: boolean;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  size?: RdsCompFormFieldSize;
  row?: boolean;
  onChange?: Handler;
  onBlur?: Handler;
  slotProps?: SlotProps;
  SelectDisplayProps?: Record<string, unknown>;
}

interface InjectContext {
  field: ControllerRenderProps<FieldValues, string>;
  id: string;
  labelId: string;
  label?: string;
  message?: string;
  error: boolean;
  required: boolean;
  disabled: boolean;
  readOnly?: boolean;
  size?: RdsCompFormFieldSize;
  orientation?: 'vertical' | 'horizontal';
  aria: RdsCompFormFieldAriaProps;
}

const upToMedium = (size?: RdsCompFormFieldSize) => (size === 'large' ? 'medium' : size);

const FOCUS_TARGETS = [
  '[role="combobox"]:not([aria-disabled="true"])',
  'textarea:not([disabled])',
  'input:not([type="hidden"]):not([aria-hidden="true"]):not([disabled])',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
];

const focusFirstControl = (root: HTMLElement) => {
  for (const selector of FOCUS_TARGETS) {
    const target = root.querySelector<HTMLElement>(selector);
    if (target) {
      target.focus();
      return;
    }
  }
};

const kindOf = (child: ReactElement): FieldKind => {
  switch (child.type) {
    case RdsInput:
      return 'input';
    case RdsTextArea:
      return 'textarea';
    case RdsSelect:
      return 'select';
    case RdsAutocomplete:
      return 'autocomplete';
    case RdsCheckbox:
      return 'checkbox';
    case RdsSwitch:
      return 'switch';
    case RdsRadio:
      return 'radio';
    default:
      return typeof child.type === 'string' ? 'native' : 'custom';
  }
};

const chain = (own: Handler | undefined, next: Handler): Handler => (...args) => {
  own?.(...args);
  next(...args);
};

const withArg = (own: Handler | undefined, next: (value: unknown) => void, index: number): Handler => (...args) => {
  own?.(...args);
  next(args[index]);
};

const injectProps = (kind: FieldKind, cp: ChildProps, ctx: InjectContext): Record<string, unknown> => {
  const { field, id, labelId, label, message, error, required, disabled, readOnly, size, orientation, aria } = ctx;
  const base = { name: field.name, disabled: disabled || cp.disabled, onBlur: chain(cp.onBlur, field.onBlur) };
  const readOnlyProps = readOnly ? { readOnly: true } : {};
  switch (kind) {
    case 'input':
      return {
        ...base,
        id,
        label: cp.label ?? label,
        labelPlacement: cp.labelPlacement ?? 'top',
        required: cp.required ?? required,
        size: cp.size ?? size,
        error,
        value: field.value ?? '',
        onChange: chain(cp.onChange, field.onChange),
        slotProps: { ...cp.slotProps, htmlInput: { ...cp.slotProps?.htmlInput, ...readOnlyProps, ...aria } },
      };
    case 'textarea':
      return {
        ...base,
        id,
        label: undefined,
        readOnly: cp.readOnly ?? readOnly,
        error,
        helperText: message,
        value: field.value ?? '',
        onChange: withArg(cp.onChange, field.onChange, 0),
      };
    case 'select':
      return {
        ...base,
        label: cp.label ?? label,
        labelPlacement: cp.labelPlacement ?? 'top',
        required: cp.required ?? required,
        size: cp.size ?? upToMedium(size),
        readOnly: cp.readOnly ?? readOnly,
        error,
        value: field.value ?? (cp.multiple ? [] : ''),
        onChange: chain(cp.onChange, field.onChange),
        SelectDisplayProps: { ...cp.SelectDisplayProps, id, ...aria },
      };
    case 'autocomplete':
      return {
        disabled: base.disabled,
        onBlur: base.onBlur,
        id,
        label: cp.label ?? label,
        required: cp.required ?? required,
        size: cp.size ?? size,
        error,
        helperText: message,
        showHintText: Boolean(message),
        value: field.value ?? (cp.multiple ? [] : null),
        onChange: withArg(cp.onChange, field.onChange, 1),
      };
    case 'checkbox':
    case 'switch':
      return {
        ...base,
        id,
        label: cp.label ?? label,
        size: cp.size ?? upToMedium(size),
        checked: Boolean(field.value),
        onChange: withArg(cp.onChange, field.onChange, 1),
        slotProps: { ...cp.slotProps, input: { ...cp.slotProps?.input, ...aria } },
      };
    case 'radio':
      return {
        ...base,
        label: undefined,
        row: cp.row ?? (orientation ? orientation === 'horizontal' : undefined),
        value: field.value ?? '',
        onChange: withArg(cp.onChange, field.onChange, 1),
        'aria-labelledby': label || cp.label ? labelId : undefined,
        ...aria,
        slotProps: {
          ...cp.slotProps,
          radio: { ...cp.slotProps?.radio, inputProps: { ...(cp.slotProps?.radio?.inputProps as object | undefined), ...aria } },
        },
      };
    case 'native':
      return { ...base, id, ...readOnlyProps, value: field.value ?? '', onChange: chain(cp.onChange, field.onChange), ...aria };
    default:
      return { ...base, id, error, value: field.value, onChange: chain(cp.onChange, field.onChange), ...aria };
  }
};

const RdsCompFormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  name,
  label,
  helperText,
  required = false,
  disabled,
  readOnly,
  size,
  orientation,
  group = false,
  children,
  render,
  control,
  rules,
  className,
  sx,
}: RdsCompFormFieldProps<TFieldValues, TName>) => {
  const { field, fieldState, formState } = useController<TFieldValues, TName>({ name, control, rules, disabled });
  const child = !render && isValidElement(children) ? (children as ReactElement<ChildProps>) : undefined;
  const childProps: ChildProps = child?.props ?? {};
  const kind: FieldKind | undefined = child ? kindOf(child) : undefined;

  const generatedId = useId();
  const id = childProps.id ?? `rds-comp-form-field-${generatedId}`;
  const labelId = `${id}-label`;
  const messageId = `${id}-message`;

  const error = Boolean(fieldState.error) && (fieldState.isTouched || formState.isSubmitted);
  const message = error ? fieldState.error?.message : helperText;
  const ownMessage = kind !== 'textarea' && kind !== 'autocomplete';
  const isDisabled = Boolean(field.disabled);
  const aria: RdsCompFormFieldAriaProps = {
    'aria-invalid': error,
    'aria-describedby': message && ownMessage ? messageId : undefined,
    ...(required ? { 'aria-required': true } : {}),
  };

  const labelText = kind === 'textarea' || kind === 'radio' ? childProps.label ?? label : label;
  const showLabel =
    Boolean(labelText) &&
    (kind === undefined ||
      kind === 'textarea' ||
      kind === 'radio' ||
      kind === 'native' ||
      kind === 'custom' ||
      ((kind === 'checkbox' || kind === 'switch') && Boolean(childProps.label)));
  const asLegend = group || kind === 'radio' || kind === 'checkbox' || kind === 'switch';

  const rootRef = useRef<HTMLElement | null>(null);
  const { ref: fieldRef } = field;
  const setRoot = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      fieldRef(node ? { focus: () => focusFirstControl(node) } : null);
    },
    [fieldRef],
  );

  useEffect(() => {
    if (kind !== 'autocomplete') return;
    const helper = rootRef.current?.ownerDocument.getElementById(`${id}-helper-text`);
    if (!helper) return;
    if (error) {
      helper.setAttribute('role', 'alert');
    } else {
      helper.removeAttribute('role');
    }
  }, [kind, id, error, message]);

  let content: ReactNode = null;
  if (render) {
    content = render({
      field: { ...field, id },
      fieldState,
      error,
      ariaProps: aria,
      size,
    });
    if (group) {
      content = (
        <div
          className={clsx(
            'rds-comp-form-field__group',
            orientation === 'horizontal' && 'rds-comp-form-field__group--horizontal',
          )}
        >
          {content}
        </div>
      );
    }
  } else if (child && kind) {
    content = cloneElement(
      child,
      injectProps(kind, childProps, {
        field: field as unknown as ControllerRenderProps<FieldValues, string>,
        id,
        labelId,
        label,
        message,
        error,
        required,
        disabled: isDisabled,
        readOnly,
        size,
        orientation,
        aria,
      }),
    );
  }

  return (
    <MuiFormControl
      ref={setRoot}
      component={showLabel && asLegend ? 'fieldset' : 'div'}
      error={error}
      required={required}
      disabled={isDisabled}
      fullWidth
      sx={sx}
      className={clsx('rds-comp-form-field', error && 'rds-comp-form-field--error', className)}
    >
      {showLabel && (
        <MuiFormLabel
          id={labelId}
          className="rds-comp-form-field__label"
          {...(asLegend ? { component: 'legend' as const } : { htmlFor: id })}
        >
          {labelText}
        </MuiFormLabel>
      )}
      {content}
      {ownMessage && message && (
        <MuiFormHelperText id={messageId} role={error ? 'alert' : undefined} className="rds-comp-form-field__message">
          {message}
        </MuiFormHelperText>
      )}
    </MuiFormControl>
  );
};
RdsCompFormField.displayName = 'RdsCompFormField';
export default RdsCompFormField;
