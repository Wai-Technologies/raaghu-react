import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import clsx from 'clsx';
import { Box } from '@mui/material';
import { useForkRef } from '@mui/material/utils';
import './rds-comp-time-picker.scss';
export { type RdsTimePickerProps } from './time-picker-types';
import { type RdsTimePickerProps } from './time-picker-types';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { warnDeprecatedProp } from '../../raaghu-elements/shared/utils/deprecation';
import { CompactTimePicker, DefaultTimePicker } from './time-picker-modes';
import {
  getButtonClasses,
  getInputBorderClass,
  parseTimeFromValue,
  getCurrentTime,
  formatTime
} from './time-picker-utils';

const FOCUSABLE_SELECTOR = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

interface PickerState {
  showPicker: boolean;
  hours: number;
  minutes: number;
  period: string;
  time: string;
  tempHour: number;
  tempMinute: number;
  tempPeriod: string;
}

const INITIAL_STATE: PickerState = {
  showPicker: false,
  hours: 12,
  minutes: 0,
  period: 'AM',
  time: '',
  tempHour: 12,
  tempMinute: 0,
  tempPeriod: 'AM',
};

const getValueUpdates = (value: string): Partial<PickerState> => {
  if (!value) return { time: value };
  const { hours, minutes, period } = parseTimeFromValue(value);
  return { time: value, hours, minutes, period, tempHour: hours, tempMinute: minutes, tempPeriod: period };
};

const getSyncUpdates = (value: string | undefined): Partial<PickerState> =>
  value === undefined
    ? { time: '', hours: 12, minutes: 0, period: 'AM', tempHour: 12, tempMinute: 0, tempPeriod: 'AM' }
    : getValueUpdates(value);

const RdsCompTimePicker = (props: RdsTimePickerProps) => {
  const {
    style,
    variant,
    onChange: onChangeProp,
    onOpen,
    onClose,
    colorVariant,
    color,
    disabled,
    value: valueProp,
    selected = false,
    open: openProp,
    defaultOpen,
    localeText,
    className,
    sx,
    ref,
    ...rest
  } = props;
  if (colorVariant !== undefined) warnDeprecatedProp('RdsCompTimePicker', 'colorVariant', '`color`');
  const legacyStyle = typeof style === 'string' ? style : undefined;
  if (legacyStyle !== undefined) warnDeprecatedProp('RdsCompTimePicker', 'style', '`variant`');
  const pickerStyle = variant ?? legacyStyle ?? 'default';
  const rawColor = color ?? colorVariant;
  if (rawColor === 'info') warnDeprecatedProp('RdsCompTimePicker', 'color="info"', '`color="primary"`');
  const resolvedColor = rawColor === 'info' ? 'primary' : rawColor;
  const nowText = localeText?.now ?? 'NOW';
  const cancelText = localeText?.cancel ?? 'Cancel';
  const clearText = localeText?.clear ?? 'Clear';
  const setTimeText = localeText?.setTime ?? 'Set Time';
  const placeholderText = localeText?.placeholder ?? '12:00 AM';

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const rootRef = useForkRef(containerRef, ref);
  const [pickerState, setPickerState] = useState<PickerState>(() => ({
    ...INITIAL_STATE,
    ...getSyncUpdates(valueProp),
    ...(defaultOpen !== undefined && { showPicker: defaultOpen }),
  }));
  const committedRef = useRef<Partial<PickerState>>(getSyncUpdates(valueProp));
  const { showPicker: innerOpen, hours, minutes, period, time, tempHour, tempMinute, tempPeriod } = pickerState;
  const showPicker = openProp ?? innerOpen;
  const updatePickerState = useCallback((updates: Partial<PickerState> | ((prev: PickerState) => Partial<PickerState>)) => {
    setPickerState((prev) => ({
      ...prev,
      ...(typeof updates === 'function' ? updates(prev) : updates),
    }));
  }, []);

  const [prevValueProp, setPrevValueProp] = useState(valueProp);

  if (valueProp !== prevValueProp) {
    setPrevValueProp(valueProp);
    const synced = getSyncUpdates(valueProp);
    committedRef.current = synced;
    setPickerState({ ...pickerState, ...synced });
  }

  const setOpen = useCallback((next: boolean) => {
    updatePickerState({ showPicker: next });
    if (next !== showPicker) {
      if (next) onOpen?.();
      else onClose?.();
    }
  }, [showPicker, onOpen, onClose, updatePickerState]);

  const togglePicker = useCallback(() => {
    if (!showPicker && pickerStyle === 'compact') {
      if (!time) {
        updatePickerState({ tempHour: 12, tempMinute: 0, tempPeriod: 'AM' });
      } else {
        updatePickerState({ tempHour: hours, tempMinute: minutes, tempPeriod: period });
      }
    }
    setOpen(!showPicker);
  }, [showPicker, pickerStyle, time, hours, minutes, period, updatePickerState, setOpen]);

  const handleSetTime = useCallback((e?: ReactMouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const committed = pickerStyle === 'compact'
      ? { hours: tempHour, minutes: tempMinute, period: tempPeriod, time: formatTime(tempHour, tempMinute, tempPeriod), tempHour, tempMinute, tempPeriod }
      : { hours, minutes, period, time: formatTime(hours, minutes, period), tempHour: hours, tempMinute: minutes, tempPeriod: period };
    committedRef.current = committed;
    updatePickerState(committed);
    onChangeProp?.(committed.time);

    setOpen(false);
  }, [pickerStyle, tempHour, tempMinute, tempPeriod, onChangeProp, hours, minutes, period, updatePickerState, setOpen]);

  const handleCancel = useCallback(() => {
    updatePickerState({ ...committedRef.current, showPicker: false });
    setOpen(false);
  }, [updatePickerState, setOpen]);

  const handleClear = useCallback(() => {
    const cleared = {
      time: '',
      hours: 12,
      minutes: 0,
      period: 'AM',
      tempHour: 12,
      tempMinute: 0,
      tempPeriod: 'AM',
    };
    committedRef.current = cleared;
    updatePickerState(cleared);
    onChangeProp?.('');
    setOpen(false);
  }, [onChangeProp, updatePickerState, setOpen]);

  useEffect(() => {
    if (!showPicker) return undefined;
    const popup = popupRef.current;
    const input = inputRef.current;
    const focusables = () =>
      popup ? Array.from(popup.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute('disabled') && el.tabIndex !== -1,
      ) : [];

    const first = focusables()[0];
    (first ?? popup)?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !popup) return;
      const nodes = focusables();
      if (nodes.length === 0) {
        event.preventDefault();
        popup.focus({ preventScroll: true });
        return;
      }
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === firstNode) {
        event.preventDefault();
        lastNode.focus();
      } else if (!event.shiftKey && document.activeElement === lastNode) {
        event.preventDefault();
        firstNode.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      const active = document.activeElement;
      if (!active || active === document.body || !active.isConnected || popup?.contains(active)) input?.focus({ preventScroll: true });
    };
  }, [showPicker, setOpen]);

  const setCurrentTime = useCallback(() => {
    const { hours: currentHours, minutes: currentMinutes, period: currentPeriod } = getCurrentTime();

    if (pickerStyle === 'compact') {
      updatePickerState({ tempHour: currentHours, tempMinute: currentMinutes, tempPeriod: currentPeriod });
    } else {
      updatePickerState({
        hours: currentHours,
        minutes: currentMinutes,
        period: currentPeriod,
      });
    }
  }, [pickerStyle, updatePickerState]);

  const incrementHour = useCallback(() => updatePickerState((prev) => ({ hours: (prev.hours % 12) + 1 })), [updatePickerState]);
  const decrementHour = useCallback(() => updatePickerState((prev) => ({ hours: prev.hours - 1 <= 0 ? 12 : prev.hours - 1 })), [updatePickerState]);
  const incrementMinute = useCallback(() => updatePickerState((prev) => ({ minutes: (prev.minutes + 1) % 60 })), [updatePickerState]);
  const decrementMinute = useCallback(() => updatePickerState((prev) => ({ minutes: prev.minutes - 1 < 0 ? 59 : prev.minutes - 1 })), [updatePickerState]);
  const togglePeriod = useCallback(() => updatePickerState((prev) => ({ period: prev.period === 'AM' ? 'PM' : 'AM' })), [updatePickerState]);
  const setTempHour = useCallback((hour: number) => updatePickerState({ tempHour: hour }), [updatePickerState]);
  const setTempMinute = useCallback((minute: number) => updatePickerState({ tempMinute: minute }), [updatePickerState]);
  const setTempPeriod = useCallback((p: string) => updatePickerState({ tempPeriod: p }), [updatePickerState]);

  const variantClass = `time-picker-variant-${resolvedColor || 'primary'}`;
  const inputBorderClass = getInputBorderClass(resolvedColor);
  const buttonClasses = getButtonClasses(resolvedColor);

  return (
    <Box {...rest} ref={rootRef} className={clsx(`time-picker-container ${variantClass}`, className)} sx={sx} style={typeof style === 'object' ? style : undefined}>
      <div
        className={clsx("time-input-container", disabled && "disabled")}
      >
        <input
          ref={inputRef}
          type="text"
          className={clsx("time-input", inputBorderClass, selected && "selected")}
          value={valueProp !== undefined ? valueProp : time}
          readOnly
          disabled={disabled}
          placeholder={placeholderText}
          aria-label="Selected time"
          aria-haspopup="dialog"
          onClick={!disabled ? togglePicker : undefined}
          onKeyDown={!disabled ? (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              togglePicker();
            }
          } : undefined}
        />
        <button
          type="button"
          className="time-icon"
          onClick={!disabled ? togglePicker : undefined}
          disabled={disabled}
          aria-label="Toggle time picker"
          aria-haspopup="dialog"
          aria-expanded={showPicker}
        >
          <AccessTimeIcon fontSize="small" />
        </button>
      </div>

      {showPicker && (
        <div
          ref={popupRef}
          role="dialog"
          aria-label="Time picker"
          tabIndex={-1}
          className={clsx(
            "time-picker",
            pickerStyle === 'compact' ? "time-picker-compact" : "time-picker",
            inputBorderClass
          )}>
          <div className="time-picker__header">
            <div className={clsx("time-display", pickerStyle === 'compact' ? "time-display-compact" : "time-display")}>
              {pickerStyle === 'compact'
                ? formatTime(tempHour, tempMinute, tempPeriod || 'AM')
                : (time || '')}
            </div>
            <button type="button" className="now-button" onClick={setCurrentTime}>
              {nowText}
            </button>
          </div>
          <hr className="time-divider" aria-hidden="true" />

          <div className="time-values-container">
            {pickerStyle === 'compact'
              ? <CompactTimePicker
                  tempHour={tempHour}
                  setTempHour={setTempHour}
                  tempMinute={tempMinute}
                  setTempMinute={setTempMinute}
                  tempPeriod={tempPeriod}
                  setTempPeriod={setTempPeriod}
                />
              : <DefaultTimePicker
                  hours={hours}
                  minutes={minutes}
                  period={period}
                  onIncrementHour={incrementHour}
                  onDecrementHour={decrementHour}
                  onIncrementMinute={incrementMinute}
                  onDecrementMinute={decrementMinute}
                  onTogglePeriod={togglePeriod}
                />
            }
          </div>
          <hr className="time-divider" aria-hidden="true" />

          <div className={clsx("buttons", pickerStyle === "compact" ? "buttons-compact" : "buttons")}>
            <button type="button" className={buttonClasses.cancel} onClick={handleCancel}>{cancelText}</button>
            <button type="button" className={buttonClasses.cancel} onClick={handleClear}>{clearText}</button>
            <button
              type="button"
              className={buttonClasses.setTime}
              onClick={handleSetTime}
            >
              {setTimeText}
            </button>
          </div>
        </div>
      )}
    </Box>
  );
};
RdsCompTimePicker.displayName = "RdsCompTimePicker";
export default RdsCompTimePicker;
