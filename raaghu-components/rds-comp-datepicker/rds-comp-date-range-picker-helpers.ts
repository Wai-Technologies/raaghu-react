import dayjs, { type Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat.js";
import isoWeek from "dayjs/plugin/isoWeek.js";
import { DATE_RANGE_FORMATS, DATE_RANGE_GRID, DATE_RANGE_LABELS, DATE_RANGE_TIME, type DateRangeLabels } from "./rds-comp-date-range-picker.constants";
import type { RdsDateRangeLabels, RdsDateRangePreset } from "./rds-comp-date-range-picker.types";

dayjs.extend(customParseFormat);
dayjs.extend(isoWeek);

export type CalendarSide = "left" | "right";

export interface DateRangeDraft {
  start: Dayjs | null;
  end: Dayjs | null;
}

export interface ResolvedPreset {
  label: string;
  start: Dayjs;
  end: Dayjs;
}

export interface DateFormatters {
  day: (date: Dayjs) => string;
  monthName: (month: number) => string;
  monthShort: (date: Dayjs) => string;
  monthYear: (date: Dayjs) => string;
  weekdays: string[];
}

export interface PanelConfig {
  single: boolean;
  timePicker: boolean;
  use24: boolean;
  seconds: boolean;
  increment: number;
  autoApply: boolean;
  showCancel: boolean;
  showClear: boolean;
  alwaysShowCalendars: boolean;
  linked: boolean;
  weekNumbers: boolean;
  dropdowns: boolean;
  min?: Dayjs;
  max?: Dayjs;
  minSpan?: number;
  maxSpan?: number;
  labels: DateRangeLabels;
  isInvalidDate?: (date: Date) => boolean;
  firstDay: number;
  format: string;
  separator: string;
  customRangeLabel: string;
  showCustomRange: boolean;
  applyLabel: string;
  cancelLabel: string;
  clearLabel: string;
  fmt: DateFormatters;
}

export const range = (from: number, to: number, step = 1) => {
  const out: number[] = [];
  for (let n = from; n < to; n += step) out.push(n);
  return out;
};

export const pad = (value: number) => String(value).padStart(2, "0");

export const keyOfDay = (day: Dayjs) => day.format("YYYY-MM-DD");

export const createDateFormatters = (locale: string | undefined, firstDay: number): DateFormatters => {
  const { referenceYear, referenceSundayDate, daysInWeek } = DATE_RANGE_GRID;
  const full = new Intl.DateTimeFormat(locale, { dateStyle: "full" });
  const monthLong = new Intl.DateTimeFormat(locale, { month: "long" });
  const monthShort = new Intl.DateTimeFormat(locale, { month: "short" });
  const monthYear = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  return {
    day: (date) => full.format(date.toDate()),
    monthName: (month) => monthLong.format(new Date(referenceYear, month, 1)),
    monthShort: (date) => monthShort.format(date.toDate()),
    monthYear: (date) => monthYear.format(date.toDate()),
    weekdays: range(0, daysInWeek).map((i) =>
      weekday.format(new Date(referenceYear, 0, referenceSundayDate + ((firstDay + i) % daysInWeek))),
    ),
  };
};

export const buildDefaultFormat = (timePicker: boolean, use24: boolean, seconds: boolean) => {
  if (!timePicker) return DATE_RANGE_FORMATS.date;
  const time = use24 ? DATE_RANGE_FORMATS.time24 : DATE_RANGE_FORMATS.time12;
  return `${DATE_RANGE_FORMATS.date} ${time}${seconds ? DATE_RANGE_FORMATS.seconds : ""}${use24 ? "" : DATE_RANGE_FORMATS.meridiem}`;
};

export const isDayDisabled = (day: Dayjs, cfg: Pick<PanelConfig, "min" | "max" | "isInvalidDate">) =>
  (!!cfg.min && day.isBefore(cfg.min, "day")) ||
  (!!cfg.max && day.isAfter(cfg.max, "day")) ||
  !!cfg.isInvalidDate?.(day.toDate());

export const mergeLabels = (labels?: RdsDateRangeLabels): DateRangeLabels => ({
  ...DATE_RANGE_LABELS,
  ...labels,
  presets: { ...DATE_RANGE_LABELS.presets, ...labels?.presets },
});

export const spanDays = (start: Dayjs, end: Dayjs) => end.startOf("day").diff(start.startOf("day"), "day") + 1;

const spanAllowed = (days: number, cfg: Pick<PanelConfig, "minSpan" | "maxSpan">) =>
  (!cfg.minSpan || days >= cfg.minSpan) && (!cfg.maxSpan || days <= cfg.maxSpan);

export const isSpanBlocked = (day: Dayjs, start: Dayjs | null, end: Dayjs | null, cfg: Pick<PanelConfig, "single" | "minSpan" | "maxSpan">) =>
  !cfg.single && !!start && !end && !day.isBefore(start, "day") && !spanAllowed(spanDays(start, day), cfg);

export const getDefaultDateRangePresets = (now: Date = new Date(), names: DateRangeLabels["presets"] = DATE_RANGE_LABELS.presets): RdsDateRangePreset[] => {
  const today = dayjs(now);
  const lastMonth = today.subtract(1, "month");
  const presets = names;
  const span = (start: Dayjs, end: Dayjs): [Date, Date] => [start.startOf("day").toDate(), end.endOf("day").toDate()];
  return [
    { label: presets.today, range: span(today, today) },
    { label: presets.yesterday, range: span(today.subtract(1, "day"), today.subtract(1, "day")) },
    { label: presets.last7Days, range: span(today.subtract(6, "day"), today) },
    { label: presets.last30Days, range: span(today.subtract(29, "day"), today) },
    { label: presets.thisMonth, range: span(today.startOf("month"), today.endOf("month")) },
    { label: presets.lastMonth, range: span(lastMonth.startOf("month"), lastMonth.endOf("month")) },
  ];
};

export const resolvePresets = (
  source: RdsDateRangePreset[],
  min: Dayjs | undefined,
  max: Dayjs | undefined,
  timePicker: boolean,
  span: Pick<PanelConfig, "minSpan" | "maxSpan"> = {},
): ResolvedPreset[] =>
  source.flatMap(({ label, range: [from, to] }) => {
    let start = timePicker ? dayjs(from) : dayjs(from).startOf("day");
    let end = timePicker ? dayjs(to) : dayjs(to).endOf("day");
    if (min && start.isBefore(min, "day")) start = min.startOf("day");
    if (max && end.isAfter(max, "day")) end = max.endOf("day");
    const outOfBounds = (!!min && end.isBefore(min, "day")) || (!!max && start.isAfter(max, "day"));
    return outOfBounds || start.isAfter(end) || !spanAllowed(spanDays(start, end), span) ? [] : [{ label, start, end }];
  });

export const buildMonthGrid = (month: Dayjs, firstDay: number): Dayjs[][] => {
  const { daysInWeek, weeksInGrid } = DATE_RANGE_GRID;
  const first = month.startOf("month");
  const gridStart = first.subtract((first.day() - firstDay + daysInWeek) % daysInWeek, "day");
  return range(0, weeksInGrid).map((week) => range(0, daysInWeek).map((i) => gridStart.add(week * daysInWeek + i, "day")));
};

export const monthsFor = (start: Dayjs | null, end: Dayjs | null, linked: boolean) => {
  const left = (start ?? dayjs()).startOf("month");
  const right = !linked && start && end && !end.isSame(start, "month") ? end.startOf("month") : left.add(1, "month");
  return { left, right };
};

export const applyTime = (day: Dayjs, base: Dayjs | null, isEnd: boolean, cfg: Pick<PanelConfig, "timePicker" | "seconds">) => {
  if (!cfg.timePicker) return isEnd ? day.endOf("day") : day.startOf("day");
  if (base) return day.hour(base.hour()).minute(base.minute()).second(base.second()).millisecond(0);
  if (!isEnd) return day.startOf("day");
  const { endOfDayHour, endOfDayMinute, endOfDaySecond } = DATE_RANGE_TIME;
  return day.hour(endOfDayHour).minute(endOfDayMinute).second(cfg.seconds ? endOfDaySecond : 0).millisecond(0);
};

export const parseTypedRange = (text: string, cfg: PanelConfig): DateRangeDraft | null => {
  const parts = cfg.single ? [text] : text.split(cfg.separator);
  if (parts.length !== (cfg.single ? 1 : 2)) return null;
  const parsed = parts.map((part) => dayjs(part.trim(), cfg.format, true));
  if (!parsed.every((date) => date.isValid() && !isDayDisabled(date, cfg))) return null;
  const [start, end] = parsed;
  if (end?.isBefore(start) || (end && !spanAllowed(spanDays(start, end), cfg))) return null;
  return {
    start: cfg.timePicker ? start : start.startOf("day"),
    end: cfg.single ? null : cfg.timePicker ? end : end.endOf("day"),
  };
};

export const formatRangeText = (start: Dayjs | null, end: Dayjs | null, cfg: Pick<PanelConfig, "single" | "format" | "separator">) =>
  start ? start.format(cfg.format) + (!cfg.single && end ? cfg.separator + end.format(cfg.format) : "") : "";
