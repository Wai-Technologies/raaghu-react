import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { SxProps, Theme } from "@mui/material";
import type { DateRangeLabels } from "./rds-comp-date-range-picker.constants";

export interface RdsDateRangeValue {
  start: Date | null;
  end: Date | null;
}

export interface RdsDateRangePreset {
  label: string;
  range: [Date, Date];
}

export type RdsDateRangeLabels = Partial<Omit<DateRangeLabels, "presets">> & {
  presets?: Partial<DateRangeLabels["presets"]>;
};

export interface RdsCompDateRangePickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "children" | "defaultValue"> {
  value?: RdsDateRangeValue;
  defaultValue?: RdsDateRangeValue;
  onChange?: (value: RdsDateRangeValue) => void;
  onCancel?: () => void;
  onOpenChange?: (open: boolean) => void;
  ranges?: RdsDateRangePreset[];
  showCustomRangeLabel?: boolean;
  customRangeLabel?: string;
  singleDatePicker?: boolean;
  timePicker?: boolean;
  timePicker24Hour?: boolean;
  timePickerSeconds?: boolean;
  timePickerIncrement?: number;
  autoApply?: boolean;
  showCancel?: boolean;
  showClearButton?: boolean;
  alwaysShowCalendars?: boolean;
  linkedCalendars?: boolean;
  showWeekNumbers?: boolean;
  showDropdowns?: boolean;
  minSpan?: number;
  maxSpan?: number;
  minDate?: Date;
  maxDate?: Date;
  isInvalidDate?: (date: Date) => boolean;
  firstDay?: number;
  locale?: string;
  format?: string;
  separator?: string;
  opens?: "left" | "right" | "center";
  drops?: "down" | "up";
  inline?: boolean;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  labels?: RdsDateRangeLabels;
  applyLabel?: string;
  cancelLabel?: string;
  clearLabel?: string;
  openPickerIcon?: ReactNode;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}
