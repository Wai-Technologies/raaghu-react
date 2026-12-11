import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import dayjs, { type Dayjs } from "dayjs";
import clsx from "clsx";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import RdsIconButton from "../../raaghu-elements/rds-icon-button/rds-icon-button";
import RdsSelect from "../../raaghu-elements/rds-select/rds-select";
import { DATE_RANGE_GRID, DATE_RANGE_LABELS, DATE_RANGE_TIME } from "./rds-comp-date-range-picker.constants";
import {
  buildMonthGrid,
  isDayDisabled,
  keyOfDay,
  pad,
  range,
  type CalendarSide,
  type DateRangeDraft,
  type PanelConfig,
} from "./rds-comp-date-range-picker-helpers";

const BLOCK = "rds-date-range-picker";

interface NavButtonProps {
  direction: "prev" | "next";
  label: string;
  disabled?: boolean;
  hidden?: boolean;
  onClick: () => void;
}

const NavButton = ({ direction, label, disabled, hidden, onClick }: NavButtonProps) => (
  <RdsIconButton
    size="small"
    className={clsx(`${BLOCK}__nav`, hidden && `${BLOCK}__nav--hidden`)}
    aria-label={label}
    aria-hidden={hidden}
    tabIndex={hidden ? -1 : 0}
    disabled={disabled}
    onClick={onClick}
  >
    {direction === "prev" ? <ChevronLeftIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
  </RdsIconButton>
);

interface TitleButtonProps {
  label: string;
  chip?: boolean;
  onClick: () => void;
  children: ReactNode;
}

const TitleButton = ({ label, chip, onClick, children }: TitleButtonProps) => (
  <RdsButton
    variant={chip ? "outlined" : "transparent"}
    layout="text-only"
    textCase="unset"
    className={clsx(`${BLOCK}__title`, chip && `${BLOCK}__title--chip`)}
    aria-label={label}
    onClick={onClick}
  >
    {children}
    <ArrowDropDownIcon fontSize="small" />
  </RdsButton>
);

interface UnitSelectProps {
  label: string;
  value: number | string;
  options: (number | string)[];
  disabled: boolean;
  onChange: (value: string) => void;
}

const UnitSelect = ({ label, value, options, disabled, onChange }: UnitSelectProps) => (
  <RdsSelect
    className={`${BLOCK}__select`}
    size="small"
    disabled={disabled}
    value={value}
    options={options.map((option) => ({ value: option, label: typeof option === "number" ? pad(option) : option }))}
    onChange={(event) => onChange(String(event.target.value))}
    SelectDisplayProps={{ "aria-label": label }}
  />
);

interface TimeSelectProps {
  label: string;
  value: Dayjs | null;
  onChange: (next: Dayjs) => void;
  cfg: PanelConfig;
}

const TimeSelect = ({ label, value, onChange, cfg }: TimeSelectProps) => {
  const current = value ?? dayjs().startOf("day");
  const disabled = !value;
  const { hours, hours12, minutes, seconds } = DATE_RANGE_TIME;
  const hour12 = current.hour() % hours12 || hours12;
  const pm = current.hour() >= hours12;
  const minuteOptions = useMemo(() => {
    const options = range(0, minutes, cfg.increment);
    return options.includes(current.minute()) ? options : [...options, current.minute()].sort((a, b) => a - b);
  }, [cfg.increment, current, minutes]);
  const withMeridiem = (hour: number, isPm: boolean) => (hour % hours12) + (isPm ? hours12 : 0);

  return (
    <div className={`${BLOCK}__time`} role="group" aria-label={label}>
      <UnitSelect
        label={`${label} ${DATE_RANGE_LABELS.hour}`}
        value={cfg.use24 ? current.hour() : hour12}
        options={cfg.use24 ? range(0, hours) : range(1, hours12 + 1)}
        disabled={disabled}
        onChange={(v) => onChange(current.hour(cfg.use24 ? Number(v) : withMeridiem(Number(v), pm)))}
      />
      <span aria-hidden="true">:</span>
      <UnitSelect
        label={`${label} ${DATE_RANGE_LABELS.minute}`}
        value={current.minute()}
        options={minuteOptions}
        disabled={disabled}
        onChange={(v) => onChange(current.minute(Number(v)))}
      />
      {cfg.seconds && (
        <>
          <span aria-hidden="true">:</span>
          <UnitSelect
            label={`${label} ${DATE_RANGE_LABELS.second}`}
            value={current.second()}
            options={range(0, seconds)}
            disabled={disabled}
            onChange={(v) => onChange(current.second(Number(v)))}
          />
        </>
      )}
      {!cfg.use24 && (
        <UnitSelect
          label={`${label} ${DATE_RANGE_LABELS.meridiem}`}
          value={pm ? DATE_RANGE_LABELS.pm : DATE_RANGE_LABELS.am}
          options={[DATE_RANGE_LABELS.am, DATE_RANGE_LABELS.pm]}
          disabled={disabled}
          onChange={(v) => onChange(current.hour(withMeridiem(current.hour(), v === DATE_RANGE_LABELS.pm)))}
        />
      )}
    </div>
  );
};

interface PickerButtonProps {
  label?: string;
  current: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}

const PickerButton = ({ label, current, disabled, onClick, children }: PickerButtonProps) => (
  <RdsButton
    variant={current ? "filled" : "transparent"}
    layout="text-only"
    textCase="unset"
    className={`${BLOCK}__month`}
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
  >
    {children}
  </RdsButton>
);

interface YearViewProps {
  years: number[];
  selected: number;
  cfg: PanelConfig;
  onSelect: (year: number) => void;
}

const YearView = ({ years, selected, cfg, onSelect }: YearViewProps) => {
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    const current = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box && current) box.scrollTop = current.offsetTop - box.clientHeight / 2 + current.clientHeight / 2;
  }, []);

  return (
    <>
      <div className={`${BLOCK}__header`}>
        <div className={`${BLOCK}__title ${BLOCK}__title--static`}>{DATE_RANGE_LABELS.selectYear}</div>
      </div>
      <div className={`${BLOCK}__years`} role="group" aria-label={DATE_RANGE_LABELS.years} ref={boxRef}>
        {years.map((year) => (
          <PickerButton
            key={year}
            current={year === selected}
            disabled={(!!cfg.min && year < cfg.min.year()) || (!!cfg.max && year > cfg.max.year())}
            onClick={() => onSelect(year)}
          >
            {year}
          </PickerButton>
        ))}
      </div>
    </>
  );
};

interface MonthViewProps {
  year: number;
  month: Dayjs;
  cfg: PanelConfig;
  onYearChange: (year: number) => void;
  onChooseYear: () => void;
  onSelect: (month: Dayjs) => void;
}

const MonthView = ({ year, month, cfg, onYearChange, onChooseYear, onSelect }: MonthViewProps) => (
  <>
    <div className={`${BLOCK}__header`}>
      <NavButton
        direction="prev"
        label={DATE_RANGE_LABELS.previousYear}
        disabled={!!cfg.min && year <= cfg.min.year()}
        onClick={() => onYearChange(year - 1)}
      />
      <TitleButton label={DATE_RANGE_LABELS.chooseYear(year)} onClick={onChooseYear}>
        {year}
      </TitleButton>
      <NavButton
        direction="next"
        label={DATE_RANGE_LABELS.nextYear}
        disabled={!!cfg.max && year >= cfg.max.year()}
        onClick={() => onYearChange(year + 1)}
      />
    </div>
    <div className={`${BLOCK}__months`} role="group" aria-label={DATE_RANGE_LABELS.monthsOf(year)}>
      {range(0, DATE_RANGE_GRID.monthsInYear).map((index) => {
        const target = dayjs(new Date(year, index, 1));
        return (
          <PickerButton
            key={index}
            label={cfg.fmt.monthYear(target)}
            current={target.isSame(month, "month")}
            disabled={(!!cfg.min && target.endOf("month").isBefore(cfg.min, "day")) || (!!cfg.max && target.isAfter(cfg.max, "day"))}
            onClick={() => onSelect(target)}
          >
            {cfg.fmt.monthShort(target)}
          </PickerButton>
        );
      })}
    </div>
  </>
);

interface DayCellProps {
  day: Dayjs;
  month: Dayjs;
  side: CalendarSide;
  draft: DateRangeDraft;
  previewEnd: Dayjs | null;
  today: Dayjs;
  tabTarget: Dayjs;
  cfg: PanelConfig;
  onHover: (day: Dayjs | null) => void;
  onPick: (day: Dayjs) => void;
  onFocusDay: (day: Dayjs) => void;
  onDayKeyDown: (event: KeyboardEvent<HTMLButtonElement>, day: Dayjs, side: CalendarSide) => void;
}

const DayCell = ({ day, month, side, draft, previewEnd, today, tabTarget, cfg, onHover, onPick, onFocusDay, onDayKeyDown }: DayCellProps) => {
  const key = keyOfDay(day);
  if (!day.isSame(month, "month")) return <td role="gridcell" aria-hidden="true" className={`${BLOCK}__cell`} />;

  const { start, end } = draft;
  const isStart = !!start && day.isSame(start, "day");
  const isEnd = cfg.single ? isStart : !!end && day.isSame(end, "day");
  const inRange = !!start && !!previewEnd && day.isAfter(start, "day") && day.isBefore(previewEnd, "day");
  const hasBand = !!start && !!previewEnd && !start.isSame(previewEnd, "day");
  const isToday = day.isSame(today, "day");

  return (
    <td
      role="gridcell"
      aria-selected={isStart || isEnd || inRange}
      className={clsx(
        `${BLOCK}__cell`,
        inRange && `${BLOCK}__cell--in-range`,
        hasBand && isStart && `${BLOCK}__cell--band-start`,
        hasBand && !!previewEnd && day.isSame(previewEnd, "day") && `${BLOCK}__cell--band-end`,
      )}
    >
      <button
        type="button"
        data-date={key}
        className={clsx(
          `${BLOCK}__day`,
          isToday && `${BLOCK}__day--today`,
          inRange && `${BLOCK}__day--in-range`,
          isStart && `${BLOCK}__day--start`,
          isEnd && `${BLOCK}__day--end`,
        )}
        aria-label={cfg.fmt.day(day)}
        aria-current={isToday ? "date" : undefined}
        disabled={isDayDisabled(day, cfg)}
        tabIndex={day.isSame(tabTarget, "day") ? 0 : -1}
        onClick={() => onPick(day)}
        onMouseEnter={() => onHover(day)}
        onFocus={() => onFocusDay(day)}
        onKeyDown={(event) => onDayKeyDown(event, day, side)}
      >
        {day.date()}
      </button>
    </td>
  );
};

type CalendarView = "days" | "months" | "years";

export interface MonthCalendarProps {
  side: CalendarSide;
  month: Dayjs;
  draft: DateRangeDraft;
  hover: Dayjs | null;
  cfg: PanelConfig;
  showPrev: boolean;
  showNext: boolean;
  roving: Dayjs;
  onHover: (day: Dayjs | null) => void;
  onPick: (day: Dayjs) => void;
  onShift: (delta: number) => void;
  onSetMonth: (month: Dayjs) => void;
  onFocusDay: (day: Dayjs) => void;
  onDayKeyDown: (event: KeyboardEvent<HTMLButtonElement>, day: Dayjs, side: CalendarSide) => void;
  time?: { label: string; value: Dayjs | null; onChange: (next: Dayjs) => void };
}

export const MonthCalendar = ({
  side,
  month,
  draft,
  hover,
  cfg,
  showPrev,
  showNext,
  roving,
  onHover,
  onPick,
  onShift,
  onSetMonth,
  onFocusDay,
  onDayKeyDown,
  time,
}: MonthCalendarProps) => {
  const [view, setView] = useState<CalendarView>("days");
  const [pickYear, setPickYear] = useState(month.year());
  const [yearReturn, setYearReturn] = useState<Exclude<CalendarView, "years">>("months");
  const weeks = useMemo(() => buildMonthGrid(month, cfg.firstDay), [month, cfg.firstDay]);
  const years = useMemo(() => {
    const nowYear = dayjs().year();
    const from = cfg.min ? cfg.min.year() : nowYear - DATE_RANGE_GRID.yearSpan;
    const to = cfg.max ? cfg.max.year() : nowYear + DATE_RANGE_GRID.yearSpan;
    return range(Math.min(from, month.year()), Math.max(to, month.year()) + 1);
  }, [cfg.min, cfg.max, month]);

  const title = cfg.fmt.monthYear(month);
  const today = dayjs();
  const tabTarget = roving.isSame(month, "month") ? roving : month.startOf("month");
  const { start, end } = draft;
  const previewEnd = end ?? (start && hover && !hover.isBefore(start, "day") ? hover : null);
  const prevDisabled = !!cfg.min && !month.startOf("month").isAfter(cfg.min, "month");
  const nextDisabled = !!cfg.max && !month.startOf("month").isBefore(cfg.max, "month");

  const openMonths = () => {
    setPickYear(month.year());
    setView("months");
  };
  const openYears = (from: Exclude<CalendarView, "years">) => {
    setYearReturn(from);
    setView("years");
  };

  const renderDays = () => (
    <>
      <div className={`${BLOCK}__header`}>
        <NavButton direction="prev" label={DATE_RANGE_LABELS.previousMonth} disabled={prevDisabled} hidden={!showPrev} onClick={() => onShift(-1)} />
        {cfg.dropdowns ? (
          <div className={`${BLOCK}__dropdowns`}>
            <TitleButton chip label={DATE_RANGE_LABELS.chooseMonth(cfg.fmt.monthName(month.month()))} onClick={openMonths}>
              {cfg.fmt.monthName(month.month())}
            </TitleButton>
            <TitleButton chip label={DATE_RANGE_LABELS.chooseYear(month.year())} onClick={() => openYears("days")}>
              {month.year()}
            </TitleButton>
          </div>
        ) : (
          <TitleButton label={DATE_RANGE_LABELS.chooseMonth(title)} onClick={openMonths}>
            {title}
          </TitleButton>
        )}
        <NavButton direction="next" label={DATE_RANGE_LABELS.nextMonth} disabled={nextDisabled} hidden={!showNext} onClick={() => onShift(1)} />
      </div>
      <table
        className={clsx(`${BLOCK}__grid`, cfg.weekNumbers && `${BLOCK}__grid--weeks`)}
        role="grid"
        aria-label={title}
        onMouseLeave={() => onHover(null)}
      >
        <thead>
          <tr>
            {cfg.weekNumbers && <th scope="col" className={`${BLOCK}__week-head`} aria-label={DATE_RANGE_LABELS.week} />}
            {cfg.fmt.weekdays.map((name, index) => (
              <th key={index} scope="col" className={`${BLOCK}__weekday`}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={keyOfDay(week[0])}>
              {cfg.weekNumbers && (
                <th scope="row" className={`${BLOCK}__week-number`}>
                  {week[DATE_RANGE_GRID.weekNumberDayIndex].isoWeek()}
                </th>
              )}
              {week.map((day) => (
                <DayCell
                  key={keyOfDay(day)}
                  day={day}
                  month={month}
                  side={side}
                  draft={draft}
                  previewEnd={previewEnd}
                  today={today}
                  tabTarget={tabTarget}
                  cfg={cfg}
                  onHover={onHover}
                  onPick={onPick}
                  onFocusDay={onFocusDay}
                  onDayKeyDown={onDayKeyDown}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );

  return (
    <div className={`${BLOCK}__calendar`} data-side={side}>
      {view === "years" && (
        <YearView
          years={years}
          selected={yearReturn === "days" ? month.year() : pickYear}
          cfg={cfg}
          onSelect={(year) => {
            if (yearReturn === "days") {
              onSetMonth(month.year(year));
              setView("days");
            } else {
              setPickYear(year);
              setView("months");
            }
          }}
        />
      )}
      {view === "months" && (
        <MonthView
          year={pickYear}
          month={month}
          cfg={cfg}
          onYearChange={setPickYear}
          onChooseYear={() => openYears("months")}
          onSelect={(target) => {
            onSetMonth(target);
            setView("days");
          }}
        />
      )}
      {view === "days" && renderDays()}
      {time && <TimeSelect {...time} cfg={cfg} />}
    </div>
  );
};
