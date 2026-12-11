import type { EventCalendarColor, EventCalendarView, RdsCompEventCalendarEvent } from './rds-comp-event-calendar.types';
import { EVENT_CALENDAR_CLASS, EVENT_CALENDAR_DEFAULTS as DEFAULTS, EVENT_CALENDAR_TIMING as TIMING } from './event-calendar-constants';

export interface CalendarEvent {
  source: RdsCompEventCalendarEvent;
  start: Date;
  end: Date;
  allDay: boolean;
  lastDay: Date;
  spansDays: boolean;
}

export interface WeekBar {
  event: CalendarEvent;
  startIndex: number;
  endIndex: number;
  lane: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
}

export interface WeekBarLayout {
  bars: WeekBar[];
  lanes: number;
  hiddenByDay: number[];
}

export interface PositionedEvent {
  event: CalendarEvent;
  top: number;
  height: number;
  column: number;
  columns: number;
}

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const addMonths = (d: Date, n: number) => {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), lastDay));
};

export const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const startOfWeek = (d: Date, weekStartsOn: 0 | 1) => {
  const day = startOfDay(d);
  return addDays(day, -((day.getDay() - weekStartsOn + TIMING.daysInWeek) % TIMING.daysInWeek));
};

export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const parseDateKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const diffDays = (a: Date, b: Date) =>
  Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / TIMING.dayMs);

const toDate = (value: Date | string | number) => (value instanceof Date ? new Date(value.getTime()) : new Date(value));

export function normalizeEvents(events: RdsCompEventCalendarEvent[]): CalendarEvent[] {
  const result: CalendarEvent[] = [];
  for (const source of events) {
    const start = toDate(source.start);
    if (Number.isNaN(start.getTime())) continue;
    const allDay = Boolean(source.allDay);
    let end = source.end === undefined ? null : toDate(source.end);
    if (!end || Number.isNaN(end.getTime()) || end.getTime() < start.getTime()) {
      end = allDay ? new Date(start.getTime()) : new Date(start.getTime() + TIMING.hourMs);
    }
    result.push(buildEvent(source, start, end, allDay));
  }
  return sortEvents(result);
}

export function buildEvent(source: RdsCompEventCalendarEvent, start: Date, end: Date, allDay: boolean): CalendarEvent {
  const lastDay = startOfDay(!allDay && end.getTime() > start.getTime() ? new Date(end.getTime() - 1) : end);
  return { source, start, end, allDay, lastDay, spansDays: lastDay.getTime() > startOfDay(start).getTime() };
}

export function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.sort(
    (a, b) =>
      Number(b.allDay) - Number(a.allDay) ||
      a.start.getTime() - b.start.getTime() ||
      b.end.getTime() - a.end.getTime(),
  );
}

export function withRange(event: CalendarEvent, start: Date, end: Date): CalendarEvent {
  return buildEvent(event.source, start, end, event.allDay);
}

export function shiftEvent(event: CalendarEvent, days: number, minutes: number): { start: Date; end: Date } {
  const move = (d: Date) => new Date(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()).getTime() + minutes * TIMING.minuteMs);
  return { start: move(event.start), end: move(event.end) };
}

export const isGridEvent = (e: CalendarEvent, mode: 'shorter-than-one-day' | 'same-day-only') =>
  !e.allDay && (mode === 'same-day-only' ? !e.spansDays : e.end.getTime() - e.start.getTime() < TIMING.dayMs);

export const colorClass = (e: CalendarEvent) => `${EVENT_CALENDAR_CLASS}__event--${e.source.color ?? DEFAULTS.color}`;

export const isBarEvent = (e: CalendarEvent) => e.allDay || e.spansDays;

export function eventsOnDay(events: CalendarEvent[], day: Date): CalendarEvent[] {
  const dayStart = startOfDay(day).getTime();
  const dayEnd = addDays(day, 1).getTime();
  return events.filter((e) => {
    if (e.allDay) return startOfDay(e.start).getTime() <= dayStart && startOfDay(e.end).getTime() >= dayStart;
    return e.start.getTime() < dayEnd && (e.end.getTime() > dayStart || e.start.getTime() >= dayStart);
  });
}

export function layoutBars(events: CalendarEvent[], days: Date[], maxLanes = Infinity): WeekBarLayout {
  const items: Omit<WeekBar, 'lane'>[] = [];
  for (const event of events) {
    const hits = days.flatMap((d, i) => (eventsOnDay([event], d).length > 0 ? [i] : []));
    if (hits.length === 0) continue;
    const startIndex = hits[0];
    const endIndex = hits[hits.length - 1];
    items.push({
      event,
      startIndex,
      endIndex,
      continuesBefore: startOfDay(event.start).getTime() < days[startIndex].getTime(),
      continuesAfter: event.lastDay.getTime() > days[endIndex].getTime(),
    });
  }
  items.sort((a, b) => a.startIndex - b.startIndex || b.endIndex - b.startIndex - (a.endIndex - a.startIndex));

  const laneEnds: number[] = [];
  const bars: WeekBar[] = [];
  const hiddenByDay = days.map(() => 0);
  for (const item of items) {
    let lane = laneEnds.findIndex((end) => end < item.startIndex);
    if (lane === -1) lane = laneEnds.length;
    if (lane >= maxLanes) {
      for (let i = item.startIndex; i <= item.endIndex; i++) hiddenByDay[i] += 1;
      continue;
    }
    laneEnds[lane] = item.endIndex;
    bars.push({ ...item, lane });
  }
  return { bars, lanes: laneEnds.length, hiddenByDay };
}

export function getMonthWeeks(date: Date, weekStartsOn: 0 | 1): Date[][] {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const gridStart = startOfWeek(first, weekStartsOn);
  const weeks: Date[][] = [];
  for (let cursor = gridStart; cursor.getTime() <= last.getTime(); cursor = addDays(cursor, TIMING.daysInWeek)) {
    weeks.push(Array.from({ length: TIMING.daysInWeek }, (_, i) => addDays(cursor, i)));
  }
  return weeks;
}

export function getVisibleDays(view: EventCalendarView, date: Date, weekStartsOn: 0 | 1): Date[] {
  if (view === 'day') return [startOfDay(date)];
  const start = startOfWeek(date, weekStartsOn);
  return Array.from({ length: TIMING.daysInWeek }, (_, i) => addDays(start, i));
}

export function shiftDate(view: EventCalendarView, date: Date, direction: 1 | -1): Date {
  if (view === 'day') return addDays(date, direction);
  if (view === 'week') return addDays(date, 7 * direction);
  return addMonths(date, direction);
}

/** Positions the timed events of one day in a grid that spans `startHour`..`endHour`; top and height are percentages. */
export function layoutDay(events: CalendarEvent[], day: Date, startHour: number, endHour: number): PositionedEvent[] {
  const dayStart = startOfDay(day).getTime();
  const rangeStart = dayStart + startHour * TIMING.hourMs;
  const rangeEnd = dayStart + endHour * TIMING.hourMs;
  const span = rangeEnd - rangeStart;
  const minDuration = TIMING.hourMs / 4;

  const items = events
    .filter((e) => !e.allDay)
    .map((event) => {
      const start = Math.max(event.start.getTime(), rangeStart);
      const end = Math.max(Math.min(event.end.getTime(), rangeEnd), start + minDuration);
      return { event, start, end };
    })
    .filter((item) => item.start < rangeEnd && item.end > rangeStart)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const positioned: PositionedEvent[] = [];
  let cluster: { item: (typeof items)[number]; column: number }[] = [];
  let columnEnds: number[] = [];
  let clusterEnd = 0;

  const flush = () => {
    for (const entry of cluster) {
      positioned.push({
        event: entry.item.event,
        top: ((entry.item.start - rangeStart) / span) * TIMING.percent,
        height: ((entry.item.end - entry.item.start) / span) * TIMING.percent,
        column: entry.column,
        columns: columnEnds.length,
      });
    }
    cluster = [];
    columnEnds = [];
  };

  for (const item of items) {
    if (cluster.length > 0 && item.start >= clusterEnd) flush();
    let column = columnEnds.findIndex((end) => end <= item.start);
    if (column === -1) column = columnEnds.length;
    columnEnds[column] = item.end;
    clusterEnd = cluster.length === 0 ? item.end : Math.max(clusterEnd, item.end);
    cluster.push({ item, column });
  }
  flush();
  return positioned;
}

export const minutesFromMidnight = (d: Date) => d.getHours() * TIMING.minutesPerHour + d.getMinutes();

export function formatHour(hour: number, locale: string | undefined, hour24: boolean) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: !hour24 }).format(new Date(2000, 0, 1, hour % TIMING.hoursInDay));
}

export function formatTime(d: Date, locale: string | undefined, hour24: boolean) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: !hour24 }).format(d);
}

export function formatTimeCompact(d: Date, locale: string | undefined, hour24: boolean) {
  const options: Intl.DateTimeFormatOptions = d.getMinutes() === 0 ? { hour: 'numeric' } : { hour: 'numeric', minute: '2-digit' };
  return new Intl.DateTimeFormat(locale, { ...options, hour12: !hour24 }).format(d);
}

export const formatDateRange = (start: Date, end: Date, locale?: string) =>
  new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }).formatRange(start, end);

export function formatTitle(view: EventCalendarView, date: Date, locale: string | undefined, weekStartsOn: 0 | 1) {
  if (view === 'day') {
    return new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(date);
  }
  if (view === 'week') {
    const start = startOfWeek(date, weekStartsOn);
    const end = addDays(start, TIMING.daysInWeek - 1);
    return formatDateRange(start, end, locale);
  }
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);
}

export function formatEventRange(e: CalendarEvent, locale: string | undefined, hour24: boolean, allDayLabel: string) {
  const dateFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' });
  if (e.allDay) {
    return isSameDay(e.start, e.end)
      ? `${dateFmt.format(e.start)} · ${allDayLabel}`
      : `${dateFmt.format(e.start)} – ${dateFmt.format(e.end)}`;
  }
  if (isSameDay(e.start, e.end)) {
    return `${dateFmt.format(e.start)} · ${formatTime(e.start, locale, hour24)} – ${formatTime(e.end, locale, hour24)}`;
  }
  return `${dateFmt.format(e.start)} ${formatTime(e.start, locale, hour24)} – ${dateFmt.format(e.end)} ${formatTime(e.end, locale, hour24)}`;
}

export interface EventFormValues {
  title: string;
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  color: EventCalendarColor;
  location: string;
  description: string;
}

export const toTimeKey = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const combine = (dateKey: string, time: string) => {
  const day = parseDateKey(dateKey);
  const [hours, minutes] = (time || '00:00').split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours || 0, minutes || 0);
};

export function defaultFormValues(start: Date): EventFormValues {
  const end = new Date(start.getTime() + TIMING.hourMs);
  return {
    title: '',
    allDay: false,
    startDate: toDateKey(start),
    startTime: toTimeKey(start),
    endDate: toDateKey(end),
    endTime: toTimeKey(end),
    color: DEFAULTS.color,
    location: '',
    description: '',
  };
}

export function eventToFormValues(e: CalendarEvent): EventFormValues {
  return {
    title: e.source.title,
    allDay: e.allDay,
    startDate: toDateKey(e.start),
    startTime: toTimeKey(e.start),
    endDate: toDateKey(e.allDay ? e.lastDay : e.end),
    endTime: toTimeKey(e.end),
    color: e.source.color ?? DEFAULTS.color,
    location: e.source.location ?? '',
    description: e.source.description ?? '',
  };
}

export function formValuesToEvent(v: EventFormValues): Omit<RdsCompEventCalendarEvent, 'id'> {
  const start = combine(v.startDate, v.allDay ? '00:00' : v.startTime);
  const end = combine(v.endDate, v.allDay ? '00:00' : v.endTime);
  return {
    title: v.title.trim(),
    start,
    end,
    allDay: v.allDay,
    color: v.color,
    location: v.location.trim() || undefined,
    description: v.description.trim() || undefined,
  };
}

export const nextFullHour = (from: Date) =>
  new Date(from.getFullYear(), from.getMonth(), from.getDate(), from.getHours() + 1);

export const atHour = (day: Date, hour: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
