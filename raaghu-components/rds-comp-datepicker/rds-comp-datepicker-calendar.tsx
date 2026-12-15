import { useState, type KeyboardEvent, type MouseEvent } from "react";
import dayjs, { type Dayjs } from "dayjs";
import clsx from "clsx";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { PickersDay, type PickersDayProps } from "@mui/x-date-pickers/PickersDay";
import type { PickersCalendarHeaderProps } from "@mui/x-date-pickers/PickersCalendarHeader";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import { DatePickerLayout, DatePickerStyleType } from "./rds-comp-datepicker.types";

interface DayExtraProps {
  rangeStart?: Dayjs | null;
  rangeEnd?: Dayjs | null;
  selectedDay?: Dayjs | null;
  isRange?: boolean;
  onPick?: (day: Dayjs) => void;
}

interface HeaderExtraProps {
  locale?: string;
}

const getShortMonths = (locale?: string) =>
  Array.from({ length: 12 }, (_, month) => new Date(2000, month, 1).toLocaleString(locale, { month: "short" }));

const DatepickerDay = (props: PickersDayProps & DayExtraProps) => {
  const { rangeStart, rangeEnd, selectedDay, isRange, onPick, onClick, onKeyDown, ...dayProps } = props;
  const day = dayProps.day as Dayjs;
  const isStart = !!rangeStart && day.isSame(rangeStart, "day");
  const isEnd = !!rangeEnd && day.isSame(rangeEnd, "day");
  const inRange = !!rangeStart && !!rangeEnd && day.isAfter(rangeStart, "day") && day.isBefore(rangeEnd, "day");
  const isSelected = isRange ? isStart || isEnd : !!selectedDay && day.isSame(selectedDay, "day");

  return (
    <PickersDay
      {...dayProps}
      selected={isSelected}
      aria-selected={isSelected || inRange}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!dayProps.disabled) onPick?.(day);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        if ((event.key === "Enter" || event.key === " ") && !dayProps.disabled) onPick?.(day);
        onKeyDown?.(event, dayProps.day);
      }}
      className={clsx(
        dayProps.className,
        isSelected && "rds-datepicker__day--selected",
        inRange && "rds-datepicker__day--in-range",
        isRange && isStart && "rds-datepicker__day--range-start",
        isRange && isEnd && "rds-datepicker__day--range-end"
      )}
    />
  );
};

const DatepickerHeader = ({
  currentMonth,
  disabled,
  locale,
  view,
  onViewChange,
}: PickersCalendarHeaderProps & HeaderExtraProps) => {
  const month = currentMonth as Dayjs;
  const toggle = (target: "month" | "year") => onViewChange?.(view === target ? "day" : target);

  return (
    <div className="rds-datepicker__custom-header">
      <div className="rds-datepicker__custom-header-controls">
        <RdsButton
          variant="outlined"
          layout="text-only"
          textCase="unset"
          className="rds-datepicker__header-select rds-datepicker__header-select--month"
          aria-label="Month"
          aria-expanded={view === "month"}
          disabled={disabled}
          onClick={() => toggle("month")}
        >
          {getShortMonths(locale)[month.month()]}
          <ArrowDropDownIcon fontSize="small" />
        </RdsButton>
        <RdsButton
          variant="outlined"
          layout="text-only"
          textCase="unset"
          className="rds-datepicker__header-select rds-datepicker__header-select--year"
          aria-label="Year"
          aria-expanded={view === "year"}
          disabled={disabled}
          onClick={() => toggle("year")}
        >
          {month.year()}
          <ArrowDropDownIcon fontSize="small" />
        </RdsButton>
      </div>
    </div>
  );
};

export interface DatepickerCalendarProps {
  mode: "single" | "range";
  start: Date | null;
  end?: Date | null;
  onSelect: (start: Date | null, end: Date | null) => void;
  layout?: string;
  datePickerStyleType?: string;
  minDate?: Date;
  maxDate?: Date;
  locale?: string;
  autoFocus?: boolean;
}

export const DatepickerCalendar = ({
  mode,
  start,
  end = null,
  onSelect,
  layout = DatePickerLayout.Default,
  datePickerStyleType = DatePickerStyleType.Selector,
  minDate,
  maxDate,
  locale,
  autoFocus,
}: DatepickerCalendarProps) => {
  const startDay = start ? dayjs(start) : null;
  const endDay = end ? dayjs(end) : null;
  const [anchor, setAnchor] = useState<Dayjs>(() => (startDay ?? dayjs()).startOf("month"));
  const startStamp = start?.getTime() ?? null;
  const [prevStamp, setPrevStamp] = useState(startStamp);
  if (startStamp !== prevStamp) {
    setPrevStamp(startStamp);
    if (startDay) setAnchor(startDay.startOf("month"));
  }

  const isRange = mode === "range";
  const multiMonth = layout === DatePickerLayout.MultiMonth;
  const pickerOnly = layout === DatePickerLayout.MonthPicker || layout === DatePickerLayout.YearPicker;
  const customHeader = !pickerOnly && (multiMonth || (layout === DatePickerLayout.Default && datePickerStyleType === DatePickerStyleType.Dropdown));
  const views: ("year" | "month" | "day")[] =
    layout === DatePickerLayout.MonthPicker ? ["month"] : layout === DatePickerLayout.YearPicker ? ["year"] : customHeader ? ["year", "month", "day"] : ["year", "day"];
  const panes = multiMonth ? 3 : 1;
  const min = minDate ? dayjs(minDate) : undefined;
  const max = maxDate ? dayjs(maxDate) : undefined;

  const pick = (day: Dayjs) => {
    if (!isRange) {
      onSelect(day.startOf("day").toDate(), null);
      return;
    }
    if (!startDay || endDay) {
      onSelect(day.startOf("day").toDate(), null);
    } else if (day.isBefore(startDay, "day")) {
      onSelect(day.startOf("day").toDate(), startDay.startOf("day").toDate());
    } else {
      onSelect(startDay.toDate(), day.startOf("day").toDate());
    }
  };

  return (
    <div className={clsx("rds-datepicker__calendar-panes", multiMonth && "rds-datepicker__calendar-panes--multi")}>
      {Array.from({ length: panes }, (_, index) => (
        <DateCalendar
          key={index}
          value={pickerOnly && !isRange ? startDay : anchor.add(index, "month")}
          onChange={(next) => {
            if (!next) return;
            if (pickerOnly) pick(next as Dayjs);
            else setAnchor((next as Dayjs).subtract(index, "month").startOf("month"));
          }}
          onMonthChange={(next) => setAnchor((next as Dayjs).subtract(index, "month").startOf("month"))}
          views={views}
          openTo={views[views.length - 1]}
          minDate={min}
          maxDate={max}
          autoFocus={autoFocus && index === 0}
          slots={{
            day: DatepickerDay,
            ...(customHeader ? { calendarHeader: DatepickerHeader } : {}),
          }}
          slotProps={{
            day: {
              rangeStart: startDay,
              rangeEnd: endDay,
              selectedDay: startDay,
              isRange,
              onPick: pick,
            } as Partial<PickersDayProps>,
            ...(customHeader ? { calendarHeader: { locale } as object } : {}),
          }}
        />
      ))}
    </div>
  );
};
