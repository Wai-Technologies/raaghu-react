import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import type { BoxProps } from '@mui/material';
import clsx from 'clsx';
import RdsBox from '../rds-box/rds-box';
import RdsTextField from '../rds-text-field/rds-text-field';
import RdsTypography from '../rds-typography/rds-typography';
import './rds-otp-input.scss';

/** Characters accepted by the input. */
export type RdsOtpInputType = 'numeric' | 'alphanumeric';

/** Root props are forwarded to the outer `Box` (`id`, `aria-*`, `data-*`, event handlers…). */
export interface RdsOtpInputProps
  extends Omit<
    BoxProps,
    'children' | 'component' | 'onChange' | 'defaultValue' | 'className' | 'sx' | 'ref' | 'autoFocus'
  > {
  /** Extra class name applied to the root element. */
  className?: string;
  /** MUI system styles applied to the root element. */
  sx?: BoxProps['sx'];
  /** Ref forwarded to the root element. */
  ref?: Ref<HTMLDivElement>;
  /** Number of boxes. @default 6 */
  length?: number;
  /** Controlled value. When set (even without `onChange`) the input is controlled. */
  value?: string;
  /** Starting value when uncontrolled. @default '' */
  defaultValue?: string;
  /** Called on every change with the full code so far. */
  onChange?: (value: string) => void;
  /** Called once when all boxes are filled. Fires again only if the code changes and becomes complete again. */
  onComplete?: (value: string) => void;
  /** Which characters are allowed. @default 'numeric' */
  type?: RdsOtpInputType;
  /** Shows dots instead of the characters, like a password. @default false */
  mask?: boolean;
  /** Disables every box. @default false */
  disabled?: boolean;
  /** Shows red borders and marks every box `aria-invalid`. @default false */
  error?: boolean;
  /** Message below the boxes; shown in red when `error` is set. */
  helperText?: ReactNode;
  /** Text above the boxes; also gives the group its accessible name. */
  label?: string;
  /** Focuses the first box on mount. @default false */
  autoFocus?: boolean;
  /** Box size. @default 'medium' */
  size?: 'small' | 'medium' | 'large';
}

const stripDisallowed = (text: string, type: RdsOtpInputType) =>
  text.replace(type === 'numeric' ? /[^0-9]/g : /[^a-zA-Z0-9]/g, '');

const hasContent = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

/** One-time code / PIN input: a row of single-character boxes with typing, paste and keyboard navigation. */
const RdsOtpInput = ({
  length: lengthProp = 6,
  value,
  defaultValue = '',
  onChange,
  onComplete,
  type = 'numeric',
  mask = false,
  disabled = false,
  error = false,
  helperText,
  label,
  autoFocus = false,
  size = 'medium',
  className,
  sx,
  ref,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
}: RdsOtpInputProps) => {
  const length = Math.max(1, Math.floor(lengthProp) || 1);
  const uid = useId();
  const labelId = `${uid}-label`;
  const helperId = `${uid}-helper`;

  const normalize = (text: string) => stripDisallowed(text, type).slice(0, length);

  /** Only a string `value` is controlled (Storybook may pass `{}` for unset object controls). */
  const isControlled = typeof value === 'string';
  const [internalValue, setInternalValue] = useState(() => normalize(defaultValue));
  const current = isControlled ? normalize(value) : internalValue;

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastCompleteRef = useRef<string | null>(null);

  useEffect(() => {
    if (autoFocus) inputRefs.current[0]?.focus();
  }, [autoFocus]);

  // Forget the last completed code once the value becomes incomplete (e.g. the parent resets it).
  useEffect(() => {
    if (current.length < length) lastCompleteRef.current = null;
  }, [current, length]);

  const focusBox = (index: number) => {
    inputRefs.current[Math.min(Math.max(index, 0), length - 1)]?.focus();
  };

  const commit = (next: string) => {
    if (next === current) return;
    if (!isControlled) setInternalValue(next);
    onChange?.(next);
    if (next.length === length) {
      if (lastCompleteRef.current !== next) {
        lastCompleteRef.current = next;
        onComplete?.(next);
      }
    } else {
      lastCompleteRef.current = null;
    }
  };

  const removeAt = (index: number) => commit(current.slice(0, index) + current.slice(index + 1));

  /** Writes `text` starting at `index` (clamped to the first empty box) and focuses the next empty box. */
  const fillFrom = (index: number, text: string) => {
    const at = Math.min(index, current.length);
    const next = normalize(current.slice(0, at) + text + current.slice(at + text.length));
    commit(next);
    focusBox(next.length);
  };

  const handleChange = (index: number) => (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (raw === '') {
      removeAt(index);
      return;
    }
    let typed = raw;
    const previous = current[index];
    // Typing into a filled box without a selection yields the old and new character together.
    if (previous && raw.length === 2 && raw.includes(previous)) typed = raw.replace(previous, '');
    const clean = stripDisallowed(typed, type);
    if (clean === '') return;
    // Several characters at once: mobile one-time-code autofill.
    if (clean.length > 1) {
      fillFrom(index, clean);
      return;
    }
    const at = Math.min(index, current.length);
    commit(normalize(current.slice(0, at) + clean + current.slice(at + 1)));
    focusBox(at + 1);
  };

  const handlePaste = (index: number) => (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const text = stripDisallowed(event.clipboardData.getData('text'), type);
    if (text) fillFrom(index, text);
  };

  const handleKeyDown = (index: number) => (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'Backspace': {
        event.preventDefault();
        if (index < current.length) {
          removeAt(index);
        } else if (index > 0) {
          const previousIndex = Math.min(index, current.length) - 1;
          if (previousIndex >= 0) removeAt(previousIndex);
          focusBox(Math.max(previousIndex, index - 1));
        }
        break;
      }
      case 'Delete':
        if (index < current.length) {
          event.preventDefault();
          removeAt(index);
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        focusBox(index - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        focusBox(index + 1);
        break;
      case 'Home':
        event.preventDefault();
        focusBox(0);
        break;
      case 'End':
        event.preventDefault();
        focusBox(length - 1);
        break;
      default:
    }
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => event.target.select();

  const showHelper = hasContent(helperText);
  const itemName = type === 'numeric' ? 'Digit' : 'Character';

  return (
    <RdsBox
      {...rest}
      ref={ref}
      role="group"
      aria-labelledby={label ? labelId : ariaLabelledBy}
      aria-label={label ? undefined : (ariaLabel ?? (ariaLabelledBy ? undefined : 'One-time code'))}
      className={clsx(
        'rds-otp-input',
        `rds-otp-input--${size}`,
        error && 'rds-otp-input--error',
        disabled && 'rds-otp-input--disabled',
        className,
      )}
      sx={sx}
    >
      {label && (
        <RdsTypography id={labelId} component="span" variant="body2" className="rds-otp-input__label">
          {label}
        </RdsTypography>
      )}
      <RdsBox className="rds-otp-input__boxes">
        {Array.from({ length }, (_, index) => (
          <RdsTextField
            key={`box-${index}`}
            inputRef={(element: HTMLInputElement | null) => {
              inputRefs.current[index] = element;
            }}
            className={clsx('rds-otp-input__box', current[index] && 'rds-otp-input__box--filled')}
            variant="outlined"
            size={size === 'small' ? 'small' : 'medium'}
            type={mask ? 'password' : 'text'}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={current[index] ?? ''}
            disabled={disabled}
            error={error}
            slotProps={{
              htmlInput: {
                inputMode: type === 'numeric' ? 'numeric' : 'text',
                'aria-label': `${itemName} ${index + 1} of ${length}`,
                'aria-invalid': error ? true : undefined,
                'aria-describedby': showHelper ? helperId : undefined,
                className: 'rds-otp-input__input',
                onChange: handleChange(index),
                onKeyDown: handleKeyDown(index),
                onPaste: handlePaste(index),
                onFocus: handleFocus,
              },
            }}
          />
        ))}
      </RdsBox>
      {showHelper && (
        <RdsTypography
          id={helperId}
          component="span"
          variant="caption"
          className="rds-otp-input__helper-text"
        >
          {helperText}
        </RdsTypography>
      )}
    </RdsBox>
  );
};

RdsOtpInput.displayName = 'RdsOtpInput';
export default RdsOtpInput;
