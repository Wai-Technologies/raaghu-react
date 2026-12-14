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
  id: string | number;
  title: string;
  start: Date | string | number;
  end?: Date | string | number;
  allDay?: boolean;
  color?: EventCalendarColor;
  location?: string;
  description?: string;
}

export interface RdsCompEventCalendarProps {
  events?: RdsCompEventCalendarEvent[];
  view?: EventCalendarView;
  defaultView?: EventCalendarView;
  views?: EventCalendarView[];
  date?: Date;
  defaultDate?: Date;
  weekStartsOn?: 0 | 1;
  locale?: string;
  hour24?: boolean;
  showWeekends?: boolean;
  dayStartHour?: number;
  dayEndHour?: number;
  initialScrollHour?: number;
  timeGridEvents?: 'shorter-than-one-day' | 'same-day-only';
  agendaDayCount?: number | 'month';
  agendaShowEmptyDays?: boolean;
  maxEventsPerDay?: number;
  height?: number | string;
  showEventDetails?: boolean;
  labels?: Partial<EventCalendarLabels>;
  editable?: boolean;
  compact?: boolean;
  onEventChange?: (event: RdsCompEventCalendarEvent, change: { start: Date; end: Date }) => void;
  onEventCreate?: (event: Omit<RdsCompEventCalendarEvent, 'id'>) => void;
  onEventUpdate?: (event: RdsCompEventCalendarEvent) => void;
  onEventDelete?: (event: RdsCompEventCalendarEvent) => void;
  onViewChange?: (view: EventCalendarView) => void;
  onDateChange?: (date: Date) => void;
  onEventClick?: (event: RdsCompEventCalendarEvent) => void;
  onSlotClick?: (date: Date) => void;
  className?: string;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}
