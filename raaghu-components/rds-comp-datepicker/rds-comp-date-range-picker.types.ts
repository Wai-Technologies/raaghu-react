import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { SxProps, Theme } from "@mui/material";
import type { DateRangeLabels } from "./rds-comp-date-range-picker.constants";

/** A selected date range. `end` is `null` while only the start is picked; both are `null` when empty. */
export interface RdsDateRangeValue {
  start: Date | null;
  end: Date | null;
}

/** A named range shown in the quick-select list. */
export interface RdsDateRangePreset {
  /** Text shown in the list. */
  label: string;
  /** Inclusive `[start, end]` of the range. */
  range: [Date, Date];
}

/** Overrides for the built-in texts. Any key you leave out keeps its English default. */
export type RdsDateRangeLabels = Partial<Omit<DateRangeLabels, "presets">> & {
  /** Names of the default quick-select ranges. */
  presets?: Partial<DateRangeLabels["presets"]>;
};

export interface RdsCompDateRangePickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "children" | "defaultValue"> {
  /** Selected range; the picker re-syncs whenever it changes. */
  value?: RdsDateRangeValue;
  /** Initial range for uncontrolled use. */
  defaultValue?: RdsDateRangeValue;
  /** Fires when a range is committed (Apply, auto-apply, typed input or clear). */
  onChange?: (value: RdsDateRangeValue) => void;
  /** Fires when the user cancels or dismisses the picker without applying. */
  onCancel?: () => void;
  /** Fires when the calendar opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Quick-select ranges. Pass `[]` to hide the list. Defaults to `getDefaultDateRangePresets()`. */
  ranges?: RdsDateRangePreset[];
  /** Shows the "Custom Range" entry after the quick-select ranges. @default true */
  showCustomRangeLabel?: boolean;
  /** Text of the "Custom Range" entry. @default 'Custom Range' */
  customRangeLabel?: string;
  /** Selects a single date instead of a range. @default false */
  singleDatePicker?: boolean;
  /** Adds hour and minute selectors to the start and end date. @default false */
  timePicker?: boolean;
  /** Uses a 24 hour clock for the time selectors. @default true */
  timePicker24Hour?: boolean;
  /** Adds a seconds selector. @default false */
  timePickerSeconds?: boolean;
  /** Minute step of the time selector. @default 1 */
  timePickerIncrement?: number;
  /** Applies as soon as a range is picked, without Apply. Ignored when `timePicker` is on. @default false */
  autoApply?: boolean;
  /** Shows the Cancel button. @default false */
  showCancel?: boolean;
  /** Shows the Clear button. @default false */
  showClearButton?: boolean;
  /** Keeps the calendars visible next to the quick-select ranges. When false they appear only after "Custom Range" is chosen. @default true */
  alwaysShowCalendars?: boolean;
  /** Moves both calendars together; the right one always shows the month after the left. @default true */
  linkedCalendars?: boolean;
  /** Shows ISO week numbers. @default false */
  showWeekNumbers?: boolean;
  /** Replaces the month title with month and year dropdowns. @default false */
  showDropdowns?: boolean;
  /** Fewest days a range may cover, counting both ends. Ignored in single-date mode. */
  minSpan?: number;
  /** Most days a range may cover, counting both ends. Days past the limit are disabled once the start is picked. Ignored in single-date mode. */
  maxSpan?: number;
  /** Earliest selectable date. */
  minDate?: Date;
  /** Latest selectable date. */
  maxDate?: Date;
  /** Marks a day as unselectable. */
  isInvalidDate?: (date: Date) => boolean;
  /** First day of the week, 0 (Sunday) to 6 (Saturday). @default 0 */
  firstDay?: number;
  /** Locale for month and weekday names, e.g. `de`. Defaults to the browser locale. */
  locale?: string;
  /** dayjs format of the field and the selection summary. Defaults to `MM/DD/YYYY`, plus the time when `timePicker` is on. */
  format?: string;
  /** Text between start and end in the field. @default ' - ' */
  separator?: string;
  /** Where the panel opens relative to the field. @default 'right' */
  opens?: "left" | "right" | "center";
  /** Whether the panel opens below or above the field. @default 'down' */
  drops?: "down" | "up";
  /** Renders the panel in place, with no field or popup. @default false */
  inline?: boolean;
  /** Label above the field. */
  label?: string;
  /** Placeholder of the field. */
  placeholder?: string;
  /** Marks the field as required. */
  required?: boolean;
  /** Disables the picker. */
  disabled?: boolean;
  /** Shows the clear button inside the field when a value is set. @default false */
  clearable?: boolean;
  /** Overrides for the built-in texts, such as month and year labels, time labels and screen reader text. */
  labels?: RdsDateRangeLabels;
  /** Text of the Apply button. @default 'Apply' */
  applyLabel?: string;
  /** Text of the Cancel button. @default 'Cancel' */
  cancelLabel?: string;
  /** Text of the Clear button. @default 'Clear' */
  clearLabel?: string;
  /** Icon of the open-calendar button. */
  openPickerIcon?: ReactNode;
  /** MUI system styles applied to the root element. */
  sx?: SxProps<Theme>;
  /** Ref forwarded to the root element. */
  ref?: Ref<HTMLDivElement>;
}
