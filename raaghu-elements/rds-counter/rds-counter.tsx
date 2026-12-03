import { forwardRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from 'react';
import { Box, IconButton, InputBase, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import clsx from 'clsx';
import type { RdsStylingProps } from '../shared/utils/styling-props';
import "./rds-counter.scss";

export interface RdsCounterProps extends RdsStylingProps {
  value?: number;
  onChange?: (value: number) => void;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
  showInput?: boolean;
  titleText?: string;
  variant?: 'default' | 'compact';
  layout?: 'right-side' | 'side-to-side' | 'bottom';
  placeholder?: string;
  controlsClassName?: string;
  showTitle?: boolean;
  isMandatory?: boolean;
  selected?: boolean;
  state?: 'default' | 'selected' | 'disabled';
}

const canReachRange = (n: number, min: number, max: number): boolean => {
  if (n >= min && n <= max) return true;
  const positive = n >= 0;
  if (positive ? max === Infinity : min === -Infinity) return true;
  for (let k = 1; k <= 15; k++) {
    const scale = 10 ** k;
    const lo = positive ? n * scale : n * scale - (scale - 1);
    const hi = positive ? n * scale + (scale - 1) : n * scale;
    if (hi >= min && lo <= max) return true;
    if (positive ? lo > max : hi < min) return false;
  }
  return false;
};

const RdsCounter = forwardRef<HTMLDivElement, RdsCounterProps>(function RdsCounter({
  value,
  onChange,
  defaultValue,
  min = 0,
  max: maxProp = Infinity,
  step: stepProp = 1,
  disabled = false,
  size = 'medium',
  showInput = true,
  titleText,
  variant = 'default',
  layout = 'side-to-side',
  placeholder='00',
  controlsClassName,
  showTitle = true,
  isMandatory = false,
  selected = false,
  state = 'default',
  className,
  sx,
  style,
}, ref) {
  const max = maxProp < min ? min : maxProp;
  const step = stepProp > 0 ? stepProp : 1;
  const isControlled = typeof value === 'number' && typeof onChange === 'function';
  const [internalValue, setInternalValue] = useState<number | undefined>(
    typeof defaultValue === 'number' ? defaultValue : undefined
  );
  const [draft, setDraft] = useState<string | null>(null);
  const currentValue = isControlled ? value : internalValue;

  const updateValue = (newValue: number | undefined) => {
    if (isControlled) {
      if (typeof newValue === 'number') onChange && onChange(newValue);
    } else {
      setInternalValue(newValue);
    }
  };

  const handleIncrement = () => {
    setDraft(null);
    const base = typeof currentValue === 'number' ? currentValue : min;
    const newValue = Math.min(base + step, max);
    updateValue(newValue);
  };

  const handleDecrement = () => {
    setDraft(null);
    const base = typeof currentValue === 'number' ? currentValue : min;
    const newValue = Math.max(base - step, min);
    updateValue(newValue);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.trim();
    if (raw === '') {
      setDraft(null);
      updateValue(undefined);
      return;
    }
    if (raw === '-' && min < 0) {
      setDraft('-');
      return;
    }
    if (!/^-?\d+$/.test(raw)) return;
    const newValue = parseInt(raw, 10);
    if (newValue >= min && newValue <= max) {
      setDraft(null);
      updateValue(newValue);
    } else if (canReachRange(newValue, min, max)) {
      setDraft(String(newValue));
    }
  };

  const atMin = typeof currentValue === 'number' && currentValue <= min;
  const atMax = typeof currentValue === 'number' && currentValue >= max;

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!atMax) handleIncrement();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!atMin) handleDecrement();
    }
  };

  const handleInputBlur = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (draft === null) return;
    setDraft(null);
    const parsed = parseInt(draft, 10);
    if (isNaN(parsed)) return;
    const clamped = Math.min(Math.max(parsed, min), max);
    if (clamped !== currentValue) updateValue(clamped);
  };

  const demoSelected = state === 'selected' || selected;
  const demoDisabled = state === 'disabled' || disabled;
  const effectiveDisabled = demoDisabled;

  const containerClasses = clsx(
    'rds-counter',
    `rds-counter--${variant}`,
    `rds-counter--${size}`,
    demoSelected && 'rds-counter--selected',
    demoDisabled && 'rds-counter--disabled',
    `rds-counter--layout-${layout}`,
    className,
  );

  const buildValue = (valueVariant: 'compact' | 'default') => (
    showInput ? (
      <InputBase
        value={draft ?? (typeof currentValue === 'number' ? currentValue : '')}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onKeyDown={handleInputKeyDown}
        disabled={effectiveDisabled}
        className={clsx(
          'rds-counter__input',
          `rds-counter__input--${valueVariant}`,
          `rds-counter__input--${size}`,
          effectiveDisabled && 'rds-counter__input--disabled',
        )}
        inputProps={{
          inputMode: 'numeric',
          pattern: min < 0 ? '-?[0-9]*' : '[0-9]*',
          min,
          max,
          'aria-label': titleText ? `${titleText} value` : 'counter value',
          placeholder: placeholder,
          style: { textAlign: 'center' }
        }}
      />
    ) : (
      <Typography className={clsx(
        'rds-counter__value',
        `rds-counter__value--${valueVariant}`,
        `rds-counter__value--${size}`,
        effectiveDisabled && 'rds-counter__value--disabled',
      )}>
        {typeof currentValue === 'number' ? currentValue : placeholder}
      </Typography>
    )
  );

  const decButton = (
    <IconButton
      aria-label="Decrease value"
      onClick={atMin ? undefined : handleDecrement}
      disabled={effectiveDisabled}
      aria-disabled={atMin || effectiveDisabled ? true : undefined}
      disableRipple={atMin}
      size={size === 'small' ? 'small' : 'medium'}
      className={clsx(
        'rds-counter__button',
        'rds-counter__button--decrement',
        `rds-counter__button--${variant}`,
        `rds-counter__button--${size}`,
        (effectiveDisabled || atMin) && 'rds-counter__button--disabled',
      )}
    >
      <RemoveIcon className={`rds-counter__icon rds-counter__icon--${variant} rds-counter__icon--${size}`} />
    </IconButton>
  );
  const incButton = (
    <IconButton
      aria-label="Increase value"
      onClick={atMax ? undefined : handleIncrement}
      disabled={effectiveDisabled}
      aria-disabled={atMax || effectiveDisabled ? true : undefined}
      disableRipple={atMax}
      size={size === 'small' ? 'small' : 'medium'}
      className={clsx(
        'rds-counter__button',
        'rds-counter__button--increment',
        `rds-counter__button--${variant}`,
        `rds-counter__button--${size}`,
        (effectiveDisabled || atMax) && 'rds-counter__button--disabled',
      )}
    >
      <AddIcon className={`rds-counter__icon rds-counter__icon--${variant} rds-counter__icon--${size}`} />
    </IconButton>
  );

  const renderControls = () => {
    const base = clsx(
      'rds-counter__controls',
      `rds-counter__controls--${variant}`,
      `rds-counter__controls--${size}`,
      `rds-counter__controls--layout-${layout}`,
      controlsClassName,
    );
    const valueNode = buildValue(variant === 'compact' ? 'compact' : 'default');
    if (layout === 'right-side') {
      return <Box className={base}>{valueNode}{decButton}{incButton}</Box>;
    }
    if (layout === 'bottom') {
      return (
        <Box className={base}>
          <Box className="rds-counter__value-wrapper">{valueNode}</Box>
            <Box className="rds-counter__button-group">{decButton}{incButton}</Box>
        </Box>
      );
    }
    
    return <Box className={base}>{decButton}{valueNode}{incButton}</Box>;
  };

  const controlsElement = renderControls();

  return (
    <Box ref={ref} className={containerClasses} sx={sx} style={style}>
      {showTitle && typeof titleText === 'string' && titleText && (
        <Typography className={clsx(
          'rds-counter__label',
          variant === 'compact' && 'rds-counter__label--compact',
          `rds-counter__label--${size}`,
        )}>
          {titleText}
          <span className="rds-counter__mandatory" style={{ visibility: isMandatory ? 'visible' : 'hidden' }}>*</span>
        </Typography>
      )}
      {controlsElement}
    </Box>
  );
});

RdsCounter.displayName = 'RdsCounter';
export default RdsCounter;