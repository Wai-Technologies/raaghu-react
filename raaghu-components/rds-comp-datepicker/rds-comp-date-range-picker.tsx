import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import dayjs, { type Dayjs } from "dayjs";
import clsx from "clsx";
import Box from "@mui/material/Box";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import { CustomInputWithClear } from "./CustomInputWithClear";
import { DATE_RANGE_DEFAULTS } from "./rds-comp-date-range-picker.constants";
import { RangePanel } from "./rds-comp-date-range-picker-panel";
import {
  buildDefaultFormat,
  createDateFormatters,
  formatRangeText,
  getDefaultDateRangePresets,
  mergeLabels,
  parseTypedRange,
  resolvePresets,
  type DateRangeDraft,
  type PanelConfig,
} from "./rds-comp-date-range-picker-helpers";
import type { RdsCompDateRangePickerProps, RdsDateRangeValue } from "./rds-comp-date-range-picker.types";
import "./rds-comp-datepicker.scss";
import "./rds-comp-date-range-picker.scss";

const BLOCK = "rds-date-range-picker";
const EMPTY: RdsDateRangeValue = { start: null, end: null };
const POPPER_MODIFIERS = [{ name: "offset", options: { offset: [0, 4] } }];
const PLACEMENT_SUFFIX = { left: "-end", right: "-start", center: "" } as const;
const toDayjs = (date: Date | null) => (date ? dayjs(date) : null);

const RdsCompDateRangePicker = ({
  value,
  defaultValue,
  onChange,
  onCancel,
  onOpenChange,
  ranges,
  labels,
  minSpan,
  maxSpan,
  showCustomRangeLabel = true,
  customRangeLabel,
  singleDatePicker = false,
  timePicker = false,
  timePicker24Hour = true,
  timePickerSeconds = false,
  timePickerIncrement = DATE_RANGE_DEFAULTS.timeIncrement,
  autoApply = false,
  showCancel = false,
  showClearButton = false,
  alwaysShowCalendars = true,
  linkedCalendars = true,
  showWeekNumbers = false,
  showDropdowns = false,
  minDate,
  maxDate,
  isInvalidDate,
  firstDay = DATE_RANGE_DEFAULTS.firstDay,
  locale,
  format,
  separator = DATE_RANGE_DEFAULTS.separator,
  opens = DATE_RANGE_DEFAULTS.opens,
  drops = DATE_RANGE_DEFAULTS.drops,
  inline = false,
  label,
  placeholder,
  required,
  disabled,
  clearable = false,
  applyLabel,
  cancelLabel,
  clearLabel,
  openPickerIcon,
  className,
  sx,
  ref,
  ...restProps
}: RdsCompDateRangePickerProps) => {
  const inputId = `rds-date-range-${useId()}`;
  const panelId = `${inputId}-panel`;
  const [inner, setInner] = useState<RdsDateRangeValue>(defaultValue ?? EMPTY);
  const [open, setOpenState] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { start: rawStart, end: rawEnd } = value ?? inner;
  const committed = useMemo<DateRangeDraft>(() => ({ start: toDayjs(rawStart), end: toDayjs(rawEnd) }), [rawStart, rawEnd]);

  const min = useMemo(() => (minDate ? dayjs(minDate) : undefined), [minDate]);
  const max = useMemo(() => (maxDate ? dayjs(maxDate) : undefined), [maxDate]);
  const fmt = useMemo(() => createDateFormatters(locale, firstDay), [locale, firstDay]);
  const text = useMemo(() => mergeLabels(labels), [labels]);
  const formatString = format ?? buildDefaultFormat(timePicker, timePicker24Hour, timePickerSeconds);

  const cfg = useMemo<PanelConfig>(
    () => ({
      single: singleDatePicker,
      timePicker,
      use24: timePicker24Hour,
      seconds: timePickerSeconds,
      increment: Math.max(1, timePickerIncrement),
      autoApply,
      showCancel,
      showClear: showClearButton,
      alwaysShowCalendars,
      linked: linkedCalendars,
      weekNumbers: showWeekNumbers,
      dropdowns: showDropdowns,
      min,
      max,
      minSpan,
      maxSpan,
      labels: text,
      isInvalidDate,
      firstDay,
      format: formatString,
      separator,
      customRangeLabel: customRangeLabel ?? text.customRange,
      showCustomRange: showCustomRangeLabel,
      applyLabel: applyLabel ?? text.apply,
      cancelLabel: cancelLabel ?? text.cancel,
      clearLabel: clearLabel ?? text.clear,
      fmt,
    }),
    [
      singleDatePicker, timePicker, timePicker24Hour, timePickerSeconds, timePickerIncrement, autoApply, showCancel,
      showClearButton, alwaysShowCalendars, linkedCalendars, showWeekNumbers, showDropdowns, min, max, minSpan, maxSpan, text, isInvalidDate,
      firstDay, formatString, separator, customRangeLabel, showCustomRangeLabel, applyLabel, cancelLabel, clearLabel, fmt,
    ],
  );

  const presets = useMemo(
    () => resolvePresets(ranges ?? getDefaultDateRangePresets(new Date(), text.presets), min, max, timePicker, { minSpan, maxSpan }),
    [ranges, min, max, timePicker, minSpan, maxSpan, text],
  );

  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) setKeyboardOpen(false);
    onOpenChange?.(next);
  };

  const commit = (start: Dayjs | null, end: Dayjs | null) => {
    const next: RdsDateRangeValue = { start: start?.toDate() ?? null, end: end?.toDate() ?? null };
    if (value === undefined) setInner(next);
    setTyped(null);
    onChange?.(next);
    if (!inline) setOpen(false);
  };

  const dismiss = (restoreFocus: boolean) => {
    setOpen(false);
    onCancel?.();
    if (restoreFocus) inputRef.current?.focus();
  };

  const commitTyped = (text: string) => {
    if (text.trim() === "") return commit(null, null);
    const parsed = parseTypedRange(text, cfg);
    if (parsed) commit(parsed.start, parsed.end);
    else setTyped(null);
  };

  const openPicker = (byKeyboard: boolean) => {
    setKeyboardOpen(byKeyboard);
    setOpen(true);
  };

  const panel = (
    <RangePanel
      committed={committed}
      presets={presets}
      cfg={cfg}
      autoFocus={keyboardOpen}
      onCommit={commit}
      onCancel={() => dismiss(true)}
      panelId={panelId}
    />
  );

  const placement = `${drops === "up" ? "top" : "bottom"}${PLACEMENT_SUFFIX[opens]}` as "bottom-start" | "bottom-end" | "bottom" | "top-start" | "top-end" | "top";

  return (
    <Box {...restProps} ref={ref} className={clsx("rds-datepicker", BLOCK, inline && `${BLOCK}--inline`, className)} sx={sx}>
      {inline ? (
        <div className={`${BLOCK}__inline`}>{panel}</div>
      ) : (
        <>
          {label && (
            <label className="rds-datepicker__label" htmlFor={inputId}>
              {label}
              {required && <span className="rds-datepicker__mandatory-indicator"> *</span>}
            </label>
          )}
          <div className={`${BLOCK}__field`} ref={setAnchorEl}>
            <CustomInputWithClear
              ref={inputRef}
              id={inputId}
              value={typed ?? formatRangeText(committed.start, committed.end, cfg)}
              onChange={(event) => setTyped(event.target.value)}
              onBlur={() => typed !== null && commitTyped(typed)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  openPicker(true);
                } else if (event.key === "Enter" && typed !== null) {
                  event.preventDefault();
                  commitTyped(typed);
                } else if (event.key === "Escape" && open) dismiss(false);
              }}
              placeholder={placeholder ?? (singleDatePicker ? text.placeholderSingle : text.placeholderRange)}
              isDisabled={disabled}
              aria-required={required ? "true" : undefined}
              aria-label={label ? undefined : (placeholder ?? text.placeholderRange)}
              showClearDate={clearable}
              clearDate={() => commit(null, null)}
              openPickerIcon={openPickerIcon}
              openCustomPicker={() => (open ? dismiss(false) : openPicker(false))}
              onInputClick={() => !open && openPicker(false)}
              expanded={open}
              controlsId={panelId}
            />
            {open && !disabled && (
              <Popper open anchorEl={anchorEl} placement={placement} className="rds-datepicker__popper" modifiers={POPPER_MODIFIERS}>
                <ClickAwayListener mouseEvent="onMouseDown" onClickAway={(event) => !anchorEl?.contains(event.target as Node) && dismiss(false)}>
                  <Paper
                    elevation={0}
                    role="dialog"
                    aria-label={text.dialog}
                    className={`rds-datepicker__calendar ${BLOCK}__paper`}
                    onKeyDown={(event: KeyboardEvent) => {
                      if (event.key !== "Escape") return;
                      event.stopPropagation();
                      dismiss(true);
                    }}
                  >
                    {panel}
                  </Paper>
                </ClickAwayListener>
              </Popper>
            )}
          </div>
        </>
      )}
    </Box>
  );
};

RdsCompDateRangePicker.displayName = "RdsCompDateRangePicker";
export default RdsCompDateRangePicker;
