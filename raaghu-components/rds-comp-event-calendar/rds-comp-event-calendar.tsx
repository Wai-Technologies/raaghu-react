import clsx from 'clsx';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsPopover from '../../raaghu-elements/rds-popover/rds-popover';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsCompEmptyState from '../rds-comp-empty-state/rds-comp-empty-state';
import EventCalendarDetails from './event-calendar-details';
import EventCalendarForm from './event-calendar-form';
import EventCalendarToolbar from './event-calendar-toolbar';
import { extendedBreakpointTokens } from '../../raaghu-react-themes/tokens/design-tokens';
import './rds-comp-event-calendar.scss';
import type { EventCalendarView, RdsCompEventCalendarProps } from './rds-comp-event-calendar.types';
import {
  EVENT_CALENDAR_CLASS as CLS,
  EVENT_CALENDAR_DEFAULTS as DEFAULTS,
  EVENT_CALENDAR_LABELS,
  EVENT_CALENDAR_TIMING as TIMING,
  EVENT_CALENDAR_VIEWS,
} from './event-calendar-constants';
import {
  type CalendarEvent,
  type EventFormValues,
  type WeekBar,
  addDays,
  atHour,
  colorClass,
  defaultFormValues,
  dayKey,
  diffDays,
  eventToFormValues,
  eventsOnDay,
  formValuesToEvent,
  formatDateRange,
  formatHour,
  formatTime,
  formatTimeCompact,
  formatTitle,
  getMonthWeeks,
  getVisibleDays,
  isBarEvent,
  isGridEvent,
  isSameDay,
  layoutBars,
  layoutDay,
  minutesFromMidnight,
  nextFullHour,
  normalizeEvents,
  parseDateKey,
  shiftDate,
  sortEvents,
  startOfDay,
  toDateKey,
  withRange,
} from './event-calendar-helpers';
import { type DragResolver, useEventDrag } from './use-event-drag';

const COMPACT_WIDTH = parseInt(extendedBreakpointTokens.sm, 10);
const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState<T>(defaultValue);
  const current = value === undefined ? inner : value;
  const set = useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

export default function RdsCompEventCalendar({
  events = [],
  view: viewProp,
  defaultView = DEFAULTS.view,
  views = EVENT_CALENDAR_VIEWS,
  date: dateProp,
  defaultDate,
  weekStartsOn = DEFAULTS.weekStartsOn,
  locale,
  hour24 = DEFAULTS.hour24,
  showWeekends = DEFAULTS.showWeekends,
  dayStartHour = DEFAULTS.dayStartHour,
  dayEndHour = DEFAULTS.dayEndHour,
  initialScrollHour,
  timeGridEvents = 'shorter-than-one-day',
  agendaDayCount = 'month',
  agendaShowEmptyDays = false,
  maxEventsPerDay = DEFAULTS.maxEventsPerDay,
  height,
  showEventDetails = DEFAULTS.showEventDetails,
  editable = DEFAULTS.editable,
  compact: compactProp,
  labels: labelOverrides,
  onViewChange,
  onDateChange,
  onEventClick,
  onEventChange,
  onEventCreate,
  onEventUpdate,
  onEventDelete,
  onSlotClick,
  className,
  sx,
  ref,
}: RdsCompEventCalendarProps) {
  const titleId = useId();
  const labels = useMemo(() => ({ ...EVENT_CALENDAR_LABELS, ...labelOverrides }), [labelOverrides]);
  const [view, setView] = useControllable(viewProp, defaultView, onViewChange);
  const [date, setDate] = useControllable(dateProp, defaultDate ?? new Date(), onDateChange);
  const [selected, setSelected] = useState<{ event: CalendarEvent; anchor: HTMLElement } | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [dialog, setDialog] = useState<{ event?: CalendarEvent; values: EventFormValues } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [autoCompact, setAutoCompact] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const applyAutoCompact = useCallback(
    (width: number) => {
      if (compactProp !== undefined || width <= 0) return;
      setAutoCompact(width < COMPACT_WIDTH);
    },
    [compactProp],
  );

  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (node) applyAutoCompact(node.getBoundingClientRect().width);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref, applyAutoCompact],
  );

  const compact = compactProp ?? autoCompact;
  const startHour = Math.min(Math.max(Math.floor(dayStartHour), 0), TIMING.hoursInDay - 1);
  const endHour = Math.min(Math.max(Math.ceil(dayEndHour), startHour + 1), TIMING.hoursInDay);
  const visibleViews = views.length > 0 ? views : EVENT_CALENDAR_VIEWS;
  const activeView = visibleViews.includes(view) ? view : visibleViews[0];
  const timeGrid = activeView === 'week' || activeView === 'day';
  const calendarEvents = useMemo(() => normalizeEvents(events), [events]);

  const commit = useCallback(
    (event: CalendarEvent, range: { start: Date; end: Date }) => onEventChange?.(event.source, range),
    [onEventChange],
  );
  const drag = useEventDrag({ editable, dayEndHour: endHour, onCommit: commit });
  const draft = drag.draft;
  const displayEvents = useMemo(() => {
    if (!draft) return calendarEvents;
    return sortEvents(calendarEvents.map((e) => (e.source.id === draft.id ? withRange(e, draft.start, draft.end) : e)));
  }, [calendarEvents, draft]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), TIMING.clockTickMs);
    return () => clearInterval(timer);
  }, []);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined' || compactProp !== undefined) return undefined;
    applyAutoCompact(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => applyAutoCompact(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [compactProp, applyAutoCompact]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!timeGrid || !body) return;
    const hourEl = body.querySelector<HTMLElement>(`.${CLS}__hour`);
    if (!hourEl) return;
    const today = new Date();
    const days = getVisibleDays(activeView, date, weekStartsOn);
    const firstEventHour = days
      .flatMap((d) => eventsOnDay(calendarEvents, d))
      .filter((e) => !e.allDay)
      .map((e) => (e.start.getTime() < startOfDay(days[0]).getTime() ? 0 : e.start.getHours()));
    const hours = firstEventHour;
    if (days.some((d) => isSameDay(d, today))) hours.push(today.getHours() - 1);
    const focusHour =
      initialScrollHour ?? (hours.length > 0 ? Math.min(...hours) : TIMING.initialScrollHour);
    body.scrollTop = Math.max(focusHour - startHour, 0) * hourEl.offsetHeight;
  }, [timeGrid, activeView, startHour, date, weekStartsOn, calendarEvents, initialScrollHour]);

  const agendaStep = activeView === 'agenda' && typeof agendaDayCount === 'number' ? Math.max(1, Math.floor(agendaDayCount)) : 0;
  const shift = (direction: 1 | -1) =>
    agendaStep ? addDays(date, agendaStep * direction) : shiftDate(activeView, date, direction);

  const dayView = visibleViews.includes('day') ? 'day' : undefined;
  const closeDetails = () => setSelected(null);

  const canEdit = Boolean(onEventUpdate || onEventDelete);

  const openCreate = (start: Date) => {
    setSelected(null);
    setDialog({ values: defaultFormValues(start) });
  };

  const openEdit = (event: CalendarEvent) => {
    setSelected(null);
    setDialog({ event, values: eventToFormValues(event) });
  };

  const saveDialog = (values: EventFormValues) => {
    const parsed = formValuesToEvent(values);
    if (dialog?.event) onEventUpdate?.({ ...dialog.event.source, ...parsed });
    else onEventCreate?.(parsed);
    setDialog(null);
  };

  const deleteFromDialog = () => {
    if (dialog?.event) onEventDelete?.(dialog.event.source);
    setDialog(null);
  };

  const newEventStart = () => (isSameDay(date, now) ? nextFullHour(now) : atHour(date, DEFAULTS.newEventHour));

  const openEvent = (e: CalendarEvent, anchor: HTMLElement) => {
    if (drag.wasDragging()) return;
    onEventClick?.(e.source);
    if (showEventDetails) setSelected({ event: e, anchor });
  };

  const goTo = (next: Date, nextView?: EventCalendarView) => {
    closeDetails();
    setDate(next);
    if (nextView && nextView !== view) setView(nextView);
  };

  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const fullDateFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
  const monthDayFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
  const filterDays = (days: Date[]) => (showWeekends ? days : days.filter((d) => !isWeekend(d)));

  const monthResolver = (down: ReactPointerEvent<HTMLElement>): DragResolver => {
    const dateAt = (x: number, y: number) => {
      const hit = (document.elementsFromPoint?.(x, y) ?? []).find((el) => el instanceof HTMLElement && el.dataset.date);
      return hit instanceof HTMLElement && hit.dataset.date ? parseDateKey(hit.dataset.date) : null;
    };
    const origin = dateAt(down.clientX, down.clientY);
    return (x, y) => {
      const target = dateAt(x, y);
      return origin && target ? { days: diffDays(target, origin), minutes: 0 } : null;
    };
  };

  const timeResolver = (down: ReactPointerEvent<HTMLElement>, event: CalendarEvent): DragResolver => {
    const columns = Array.from(bodyRef.current?.querySelectorAll<HTMLElement>(`.${CLS}__column`) ?? []);
    if (columns.length === 0) return () => null;
    const rects = columns.map((c) => c.getBoundingClientRect());
    const dates = columns.map((c) => parseDateKey(c.dataset.date ?? ''));
    const minutesPerPixel = ((endHour - startHour) * TIMING.minutesPerHour) / Math.max(rects[0].height, 1);
    const indexAt = (x: number) => {
      const i = rects.findIndex((r) => x >= r.left && x < r.right);
      return i >= 0 ? i : x < rects[0].left ? 0 : rects.length - 1;
    };
    const originIndex = indexAt(down.clientX);
    return (x, y) => ({
      days: diffDays(dates[indexAt(x)], dates[originIndex]),
      minutes: event.allDay ? 0 : (y - down.clientY) * minutesPerPixel,
    });
  };

  const eventProps = (
    e: CalendarEvent,
    resolver: (down: ReactPointerEvent<HTMLElement>) => DragResolver,
    vertical: 'minutes' | 'week',
  ) => ({
    onClick: (ev: MouseEvent<HTMLElement>) => openEvent(e, ev.currentTarget),
    onPointerDown: editable ? (ev: ReactPointerEvent<HTMLElement>) => drag.begin(ev, e, 'move', resolver(ev)) : undefined,
    onKeyDown: (ev: ReactKeyboardEvent<HTMLElement>) => drag.onKeyDown(ev, e, vertical),
  });

  const eventClass = (e: CalendarEvent, ...extra: (string | false)[]) =>
    clsx(
      `${CLS}__event`,
      colorClass(e),
      editable && `${CLS}__event--editable`,
      draft?.id === e.source.id && `${CLS}__event--dragging`,
      ...extra,
    );

  const renderChip = (e: CalendarEvent, day: Date) => {
    const timed = !e.allDay && isSameDay(e.start, day);
    return (
      <button
        key={e.source.id}
        type="button"
        className={eventClass(e, `${CLS}__chip`)}
        {...eventProps(e, monthResolver, 'week')}
      >
        {timed && <span className={`${CLS}__chip-time`}>{formatTimeCompact(e.start, locale, hour24)}</span>}
        <span className={`${CLS}__chip-title`}>{e.source.title}</span>
      </button>
    );
  };

  const renderBar = (bar: WeekBar, columnOffset: number, rowOffset: number, resolver: (down: ReactPointerEvent<HTMLElement>, e: CalendarEvent) => DragResolver) => {
    const e = bar.event;
    return (
      <button
        key={`${e.source.id}-${bar.startIndex}`}
        type="button"
        className={eventClass(
          e,
          `${CLS}__bar`,
          bar.continuesBefore && `${CLS}__bar--before`,
          bar.continuesAfter && `${CLS}__bar--after`,
        )}
        style={{
          gridColumn: `${bar.startIndex + columnOffset} / ${bar.endIndex + columnOffset + 1}`,
          gridRow: bar.lane + 1 + rowOffset,
        }}
        {...eventProps(e, (down) => resolver(down, e), 'week')}
      >
        {!e.allDay && !bar.continuesBefore && (
          <span className={`${CLS}__chip-time`}>{formatTimeCompact(e.start, locale, hour24)}</span>
        )}
        <span className={`${CLS}__chip-title`}>{e.source.title}</span>
      </button>
    );
  };

  const renderAgendaItem = (e: CalendarEvent) => (
    <li key={e.source.id}>
      <button
        type="button"
        className={clsx(`${CLS}__event`, `${CLS}__agenda-item`, colorClass(e))}
        onClick={(ev: MouseEvent<HTMLElement>) => openEvent(e, ev.currentTarget)}
      >
        <span className={`${CLS}__agenda-time`}>{e.allDay ? labels.allDay : formatTime(e.start, locale, hour24)}</span>
        <span className={`${CLS}__agenda-title`}>{e.source.title}</span>
        {e.spansDays && <span className={`${CLS}__agenda-part`}>{labels.endsOn(monthDayFmt.format(e.lastDay))}</span>}
        {e.source.location && <span className={`${CLS}__agenda-location`}>{e.source.location}</span>}
      </button>
    </li>
  );

  const renderWeek = (week: Date[]) => {
    const layout = compact
      ? { bars: [] as WeekBar[], lanes: 0, hiddenByDay: week.map(() => 0) }
      : layoutBars(displayEvents.filter(isBarEvent), week, maxEventsPerDay);
    const slots = Math.max(maxEventsPerDay - layout.lanes, 0);
    const rows = layout.lanes > 0 ? `auto repeat(${layout.lanes}, auto) minmax(0, 1fr)` : 'auto minmax(0, 1fr)';
    const listDay = selectedDay ?? now;

    return (
      <div key={dayKey(week[0])} className={`${CLS}__week`}>
        <div className={`${CLS}__week-bg`} aria-hidden="true">
          {week.map((day) => (
            <div
              key={dayKey(day)}
              data-date={toDateKey(day)}
              className={clsx(
                `${CLS}__cell`,
                isWeekend(day) && `${CLS}__cell--weekend`,
                day.getMonth() !== date.getMonth() && `${CLS}__cell--outside`,
                isSameDay(day, now) && `${CLS}__cell--today`,
              )}
            />
          ))}
        </div>
        <div className={`${CLS}__week-grid`} style={{ gridTemplateRows: rows }}>
          {week.map((day, i) => (
            <button
              key={dayKey(day)}
              type="button"
              className={clsx(
                `${CLS}__date-button`,
                day.getMonth() !== date.getMonth() && `${CLS}__date-button--outside`,
                isSameDay(day, now) && `${CLS}__date-button--today`,
                compact && isSameDay(day, listDay) && `${CLS}__date-button--selected`,
              )}
              style={{ gridColumn: i + 1, gridRow: 1 }}
              aria-label={fullDateFmt.format(day)}
              aria-current={isSameDay(day, now) ? 'date' : undefined}
              onClick={() => {
                if (compact) {
                  setSelectedDay(day);
                  if (day.getMonth() !== date.getMonth()) goTo(day);
                } else goTo(day, dayView);
              }}
            >
              {!compact && day.getDate() === 1 && day.getMonth() === date.getMonth()
                ? monthDayFmt.format(day)
                : day.getDate()}
            </button>
          ))}
          {layout.bars.map((bar) => renderBar(bar, 1, 1, monthResolver))}
          {week.map((day, i) => {
            const dayEvents = eventsOnDay(displayEvents, day);
            if (compact) {
              return (
                <div key={dayKey(day)} className={`${CLS}__dots`} style={{ gridColumn: i + 1, gridRow: 2 }} aria-hidden="true">
                  {dayEvents.slice(0, TIMING.maxDots).map((e) => (
                    <span key={e.source.id} className={clsx(`${CLS}__dot`, colorClass(e))} />
                  ))}
                </div>
              );
            }
            const chips = dayEvents.filter((e) => !isBarEvent(e));
            const reserve = layout.hiddenByDay[i] > 0 || chips.length > slots ? 1 : 0;
            const shown = chips.slice(0, Math.max(slots - reserve, 0));
            const hidden = layout.hiddenByDay[i] + chips.length - shown.length;
            return (
              <div key={dayKey(day)} className={`${CLS}__cell-events`} style={{ gridColumn: i + 1, gridRow: layout.lanes + 2 }}>
                {shown.map((e) => renderChip(e, day))}
                {hidden > 0 && (
                  <button
                    type="button"
                    className={`${CLS}__more`}
                    onClick={() => goTo(day, dayView)}
                  >
                    {labels.more(hidden)}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMonth = () => {
    const weeks = getMonthWeeks(date, weekStartsOn).map(filterDays);
    const style = { '--rds-event-calendar-columns': weeks[0].length } as CSSProperties;
    const monthDays = weeks.flat();
    const listDay = selectedDay && monthDays.some((d) => isSameDay(d, selectedDay)) ? selectedDay : monthDays.find((d) => isSameDay(d, now)) ?? new Date(date.getFullYear(), date.getMonth(), 1);
    const listEvents = eventsOnDay(displayEvents, listDay);
    return (
      <>
        <div className={`${CLS}__month`} role="group" aria-labelledby={titleId} style={style}>
          <div className={`${CLS}__row ${CLS}__weekdays`} aria-hidden="true">
            {weeks[0].map((d) => (
              <div key={d.getDay()} className={`${CLS}__weekday`}>
                {weekdayFmt.format(d)}
              </div>
            ))}
          </div>
          {weeks.map(renderWeek)}
        </div>
        {compact && (
          <div className={`${CLS}__day-list`}>
            <RdsTypography variant="subtitle1" component="h3" className={`${CLS}__day-list-title`}>
              {fullDateFmt.format(listDay)}
            </RdsTypography>
            {listEvents.length > 0 ? (
              <ul className={`${CLS}__agenda-events`}>{listEvents.map(renderAgendaItem)}</ul>
            ) : (
              <RdsTypography variant="body1" component="p" className={`${CLS}__day-list-empty`}>
                {labels.noEventsOnDay}
              </RdsTypography>
            )}
          </div>
        )}
      </>
    );
  };

  const renderTimeGrid = () => {
    const days = filterDays(getVisibleDays(activeView, date, weekStartsOn));
    const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
    const gridEvents = displayEvents.filter((e) => isGridEvent(e, timeGridEvents));
    const allDay = layoutBars(displayEvents.filter((e) => !isGridEvent(e, timeGridEvents)), days);
    const style = { '--rds-event-calendar-columns': days.length } as CSSProperties;

    const handleSlot = (day: Date) => (ev: MouseEvent<HTMLDivElement>) => {
      if ((!onSlotClick && !onEventCreate) || (ev.target as HTMLElement).closest('button')) return;
      const rect = ev.currentTarget.getBoundingClientRect();
      const ratio = rect.height > 0 ? (ev.clientY - rect.top) / rect.height : 0;
      const minutes = Math.floor((startHour + ratio * (endHour - startHour)) * TIMING.minutesPerHour / TIMING.slotMinutes) * TIMING.slotMinutes;
      const slot = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
      onSlotClick?.(slot);
      if (onEventCreate) openCreate(slot);
    };

    return (
      <div className={`${CLS}__time-grid`} style={style}>
        <div className={`${CLS}__row ${CLS}__time-head`}>
          <div className={`${CLS}__gutter`} />
          {days.map((d) => (
            <div key={dayKey(d)} className={clsx(`${CLS}__day-head`, isSameDay(d, now) && `${CLS}__day-head--today`)}>
              <span className={`${CLS}__day-name`}>{weekdayFmt.format(d)}</span>
              <button
                type="button"
                className={`${CLS}__day-number`}
                aria-label={fullDateFmt.format(d)}
                aria-current={isSameDay(d, now) ? 'date' : undefined}
                onClick={() => activeView === 'week' && visibleViews.includes('day') && goTo(d, 'day')}
                disabled={activeView === 'day'}
              >
                {d.getDate()}
              </button>
            </div>
          ))}
        </div>
        {allDay.bars.length > 0 && (
          <div
            className={`${CLS}__row ${CLS}__all-day`}
            style={{ gridTemplateRows: `repeat(${allDay.lanes}, auto)` }}
          >
            <div className={`${CLS}__gutter ${CLS}__gutter--label`} style={{ gridColumn: 1, gridRow: `1 / span ${allDay.lanes}` }}>
              {labels.allDay}
            </div>
            {days.map((d, i) => (
              <div key={dayKey(d)} className={`${CLS}__all-day-cell`} style={{ gridColumn: i + 2, gridRow: `1 / span ${allDay.lanes}` }} />
            ))}
            {allDay.bars.map((bar) => renderBar(bar, 2, 0, timeResolver))}
          </div>
        )}
        <div ref={bodyRef} className={`${CLS}__time-body`}>
          <div className={`${CLS}__row ${CLS}__time-rows`}>
            <div className={`${CLS}__gutter`}>
              {hours.map((h) => (
                <div key={h} className={`${CLS}__hour`}>
                  {h > startHour && <span className={`${CLS}__hour-label`}>{formatHour(h, locale, hour24)}</span>}
                </div>
              ))}
            </div>
            {days.map((d) => {
              const positioned = layoutDay(eventsOnDay(gridEvents, d), d, startHour, endHour);
              const today = isSameDay(d, now);
              const nowPercent = ((minutesFromMidnight(now) - startHour * TIMING.minutesPerHour) / ((endHour - startHour) * TIMING.minutesPerHour)) * TIMING.percent;
              return (
                <div
                  key={dayKey(d)}
                  data-date={toDateKey(d)}
                  className={clsx(`${CLS}__column`, isWeekend(d) && `${CLS}__column--weekend`, today && `${CLS}__column--today`)}
                  onClick={handleSlot(d)}
                >
                  {hours.map((h) => (
                    <div key={h} className={`${CLS}__hour`} />
                  ))}
                  {positioned.map(({ event: e, top, height: blockHeight, column, columns }) => (
                    <button
                      key={e.source.id}
                      type="button"
                      className={eventClass(e, `${CLS}__block`)}
                      style={{
                        top: `${top}%`,
                        height: `${blockHeight}%`,
                        left: `${(column / columns) * TIMING.percent}%`,
                        width: `${TIMING.percent / columns}%`,
                      }}
                      {...eventProps(e, (down) => timeResolver(down, e), 'minutes')}
                    >
                      <span className={`${CLS}__block-title`}>{e.source.title}</span>
                      <span className={`${CLS}__block-time`}>
                        {formatTime(e.start, locale, hour24)} – {formatTime(e.end, locale, hour24)}
                      </span>
                      {editable && !e.spansDays && (
                        <span
                          className={`${CLS}__resize`}
                          aria-hidden="true"
                          onPointerDown={(ev) => drag.begin(ev, e, 'resize', timeResolver(ev, e))}
                        />
                      )}
                    </button>
                  ))}
                  {today && nowPercent >= 0 && nowPercent <= TIMING.percent && (
                    <div className={`${CLS}__now`} style={{ top: `${nowPercent}%` }} aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderAgenda = () => {
    const first = agendaStep ? startOfDay(date) : new Date(date.getFullYear(), date.getMonth(), 1);
    const total = agendaStep || new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const groups = Array.from({ length: total }, (_, i) => addDays(first, i)).map((day) => ({
      day,
      items: eventsOnDay(displayEvents, day),
    }));
    const hasEvents = groups.some((g) => g.items.length > 0);
    const listed = agendaShowEmptyDays ? groups : groups.filter((g) => g.items.length > 0);

    if (!hasEvents && !agendaShowEmptyDays) {
      return <RdsCompEmptyState variant="minimal" label={labels.empty} className={`${CLS}__empty`} />;
    }
    return (
      <ul className={`${CLS}__agenda`}>
        {listed.map(({ day, items }) => (
          <li key={dayKey(day)} className={`${CLS}__agenda-day`}>
            <div className={clsx(`${CLS}__agenda-date`, isSameDay(day, now) && `${CLS}__agenda-date--today`)}>
              <span className={`${CLS}__agenda-weekday`}>{weekdayFmt.format(day)}</span>
              <span className={`${CLS}__agenda-number`}>{day.getDate()}</span>
            </div>
            {items.length > 0 ? (
              <ul className={`${CLS}__agenda-events`}>{items.map(renderAgendaItem)}</ul>
            ) : (
              <RdsTypography variant="body1" component="p" className={`${CLS}__agenda-empty`}>
                {labels.noEventsOnDay}
              </RdsTypography>
            )}
          </li>
        ))}
      </ul>
    );
  };

  const rootStyle: CSSProperties | undefined = height === undefined ? undefined : { height };
  const sel = selected?.event;
  const title = agendaStep
    ? formatDateRange(startOfDay(date), addDays(date, agendaStep - 1), locale)
    : formatTitle(activeView === 'agenda' ? 'month' : activeView, date, locale, weekStartsOn);

  return (
    <RdsBox
      ref={setRoot}
      sx={sx}
      style={rootStyle}
      className={clsx(
        CLS,
        `${CLS}--${activeView}`,
        height !== undefined && `${CLS}--fixed`,
        compact && `${CLS}--compact`,
        (onEventCreate || onSlotClick) && `${CLS}--creatable`,
        draft && `${CLS}--dragging`,
        className,
      )}
    >
      <div className={`${CLS}__toolbar`}>
        <EventCalendarToolbar
          labels={labels}
          titleId={titleId}
          title={title}
          views={visibleViews}
          activeView={activeView}
          onToday={() => goTo(new Date())}
          onPrevious={() => goTo(shift(-1))}
          onNext={() => goTo(shift(1))}
          onViewChange={(v) => goTo(date, v)}
          onCreate={onEventCreate ? () => openCreate(newEventStart()) : undefined}
        />
      </div>

      <div className={`${CLS}__content`}>
        {activeView === 'month' && renderMonth()}
        {timeGrid && renderTimeGrid()}
        {activeView === 'agenda' && renderAgenda()}
      </div>

      <RdsPopover
        open={Boolean(selected)}
        anchorEl={selected?.anchor ?? null}
        onClose={closeDetails}
        placement="bottom-left"
        arrow={false}
        title={sel?.source.title}
        showCloseButton
        className={`${CLS}__popover`}
      >
        {sel && (
          <EventCalendarDetails
            event={sel}
            labels={labels}
            locale={locale}
            hour24={hour24}
            onEdit={canEdit ? () => openEdit(sel) : undefined}
          />
        )}
      </RdsPopover>
      {dialog && (
        <EventCalendarForm
          mode={dialog.event ? 'edit' : 'create'}
          initial={dialog.values}
          labels={labels}
          canDelete={Boolean(onEventDelete)}
          onSave={saveDialog}
          onDelete={deleteFromDialog}
          onClose={() => setDialog(null)}
        />
      )}
    </RdsBox>
  );
}
