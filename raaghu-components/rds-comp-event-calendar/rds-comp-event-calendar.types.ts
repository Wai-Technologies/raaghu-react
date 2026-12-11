import type { Ref } from 'react';
import type { SxProps, Theme } from '@mui/material';
import type { EventCalendarLabels } from './event-calendar-constants';

export const EventCalendarView = {
  Month: 'month',
  Week: 'week',
  Day: 'day',
  Agenda: 'agenda',
} as const;
export type EventCalendarView = (typeof EventCalendarView)[keyof typeof EventCalendarView];

export const EventCalendarColor = {
  Primary: 'primary',
  Secondary: 'secondary',
  Success: 'success',
  Warning: 'warning',
  Error: 'error',
  Info: 'info',
} as const;
export type EventCalendarColor = (typeof EventCalendarColor)[keyof typeof EventCalendarColor];

export interface RdsCompEventCalendarEvent {
  /** Unique id of the event. */
  id: string | number;
  /** Title shown on the event. */
  title: string;
  /** Start of the event: a `Date` or anything `new Date()` accepts. */
  start: Date | string | number;
  /** End of the event. Defaults to one hour after `start`; all-day events include their end day. */
  end?: Date | string | number;
  /** All-day event: shown in the all-day row and ignores the time of day. */
  allDay?: boolean;
  /** Semantic color of the event. @default 'primary' */
  color?: EventCalendarColor;
  /** Place of the event, shown in the details popover. */
  location?: string;
  /** Longer text shown in the details popover. */
  description?: string;
}

export interface RdsCompEventCalendarProps {
  /** Events to display. */
  events?: RdsCompEventCalendarEvent[];
  /** Controlled current view. */
  view?: EventCalendarView;
  /** Initial view when uncontrolled. @default 'month' */
  defaultView?: EventCalendarView;
  /** Views offered in the switcher, in order. @default ['month', 'week', 'day', 'agenda'] */
  views?: EventCalendarView[];
  /** Controlled visible date: any day inside the period shown. */
  date?: Date;
  /** Initial visible date when uncontrolled. @default today */
  defaultDate?: Date;
  /** First day of the week: 0 = Sunday, 1 = Monday. @default 0 */
  weekStartsOn?: 0 | 1;
  /** BCP 47 locale for month, day and time names. @default the browser locale */
  locale?: string;
  /** Show 24-hour times. @default false */
  hour24?: boolean;
  /** Show Saturday and Sunday columns. @default true */
  showWeekends?: boolean;
  /** First hour (0-23) shown in the week and day grids. @default 0 */
  dayStartHour?: number;
  /** Last hour (1-24) shown in the week and day grids. @default 24 */
  dayEndHour?: number;
  /** Hour (0-23) the week and day grids scroll to when they open. Leave unset to scroll to the first event, or an hour before now when today is visible. */
  initialScrollHour?: number;
  /** Which timed events are drawn in the week and day time grid. `'shorter-than-one-day'` also keeps events that cross midnight (split across the days); `'same-day-only'` keeps only events that start and end on the same day. All other events are drawn in the all-day row above the grid. @default 'shorter-than-one-day' */
  timeGridEvents?: 'shorter-than-one-day' | 'same-day-only';
  /** Days listed in agenda view, starting at the visible date, or `'month'` for the whole visible month. Previous and Next move by the same amount. @default 'month' */
  agendaDayCount?: number | 'month';
  /** List days without events in agenda view. @default false */
  agendaShowEmptyDays?: boolean;
  /** Events listed per day in month view before "+N more". @default 3 */
  maxEventsPerDay?: number;
  /** Total height of the calendar; the grids scroll inside it. Leave unset to size to the content. */
  height?: number | string;
  /** Open a details popover when an event is clicked. @default true */
  showEventDetails?: boolean;
  /** Text overrides (buttons, view names, empty state, "+N more") for translation. Merged over the English defaults. */
  labels?: Partial<EventCalendarLabels>;
  /** Allow moving events by dragging (or Alt + arrow keys) and resizing timed events by their bottom edge. Report changes with `onEventChange`. @default false */
  editable?: boolean;
  /** Use the compact layout for narrow screens. Leave unset to switch automatically below 600px of width. */
  compact?: boolean;
  /** Called when an event was moved or resized. Update your `events` to apply it. */
  onEventChange?: (event: RdsCompEventCalendarEvent, change: { start: Date; end: Date }) => void;
  /** Called with the new event when the user saves the "New event" dialog. Setting it adds a "New event" button and opens the dialog when an empty time slot is clicked. */
  onEventCreate?: (event: Omit<RdsCompEventCalendarEvent, 'id'>) => void;
  /** Called with the edited event (same `id`) when the user saves the edit dialog. Setting it adds an Edit button to the event details. */
  onEventUpdate?: (event: RdsCompEventCalendarEvent) => void;
  /** Called when the user confirms deleting an event in the edit dialog. */
  onEventDelete?: (event: RdsCompEventCalendarEvent) => void;
  /** Called when the view changes. */
  onViewChange?: (view: EventCalendarView) => void;
  /** Called when the visible date changes (navigation, "Today", or a day was picked). */
  onDateChange?: (date: Date) => void;
  /** Called when an event is clicked. */
  onEventClick?: (event: RdsCompEventCalendarEvent) => void;
  /** Called when an empty time slot in week or day view is clicked. Receives the slot start rounded to 30 minutes. */
  onSlotClick?: (date: Date) => void;
  /** CSS class applied to the root. */
  className?: string;
  /** MUI system styles applied to the root. */
  sx?: SxProps<Theme>;
  /** React ref to the root element. */
  ref?: Ref<HTMLDivElement>;
}
