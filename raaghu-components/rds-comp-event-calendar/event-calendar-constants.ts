import type { EventCalendarColor, EventCalendarView } from './rds-comp-event-calendar.types';

export interface EventCalendarLabels {
  today: string;
  previous: string;
  next: string;
  close: string;
  allDay: string;
  viewSwitcher: string;
  empty: string;
  noEventsOnDay: string;
  more: (count: number) => string;
  endsOn: (date: string) => string;
  views: Record<EventCalendarView, string>;
  newEvent: string;
  editEvent: string;
  edit: string;
  save: string;
  cancel: string;
  delete: string;
  deleteConfirmTitle: string;
  deleteConfirmText: string;
  titleField: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  colorField: string;
  locationField: string;
  descriptionField: string;
  titleRequired: string;
  endBeforeStart: string;
  colors: Record<EventCalendarColor, string>;
}

export const EVENT_CALENDAR_LABELS: EventCalendarLabels = {
  today: 'Today',
  previous: 'Previous',
  next: 'Next',
  close: 'Close',
  allDay: 'All day',
  viewSwitcher: 'Calendar view',
  empty: 'No events in this period',
  noEventsOnDay: 'No events on this day',
  more: (count) => `+${count} more`,
  endsOn: (date) => `Ends ${date}`,
  views: { month: 'Month', week: 'Week', day: 'Day', agenda: 'Agenda' },
  newEvent: 'New event',
  editEvent: 'Edit event',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  deleteConfirmTitle: 'Delete this event?',
  deleteConfirmText: 'This cannot be undone.',
  titleField: 'Title',
  startDate: 'Start date',
  startTime: 'Start time',
  endDate: 'End date',
  endTime: 'End time',
  colorField: 'Color',
  locationField: 'Location',
  descriptionField: 'Description',
  titleRequired: 'Enter a title',
  endBeforeStart: 'End must be after the start',
  colors: {
    primary: 'Blue',
    secondary: 'Purple',
    success: 'Green',
    warning: 'Orange',
    error: 'Red',
    info: 'Sky',
  },
};

export const EVENT_CALENDAR_VIEWS: EventCalendarView[] = ['month', 'week', 'day', 'agenda'];

export const EVENT_CALENDAR_DEFAULTS = {
  view: 'month' as EventCalendarView,
  weekStartsOn: 0 as 0 | 1,
  hour24: false,
  showWeekends: true,
  dayStartHour: 0,
  dayEndHour: 24,
  maxEventsPerDay: 3,
  showEventDetails: true,
  editable: false,
  color: 'primary' as EventCalendarColor,
  newEventHour: 9,
};

export const EVENT_CALENDAR_CLASS = 'rds-comp-event-calendar';

export const EVENT_CALENDAR_TIMING = {
  minutesPerHour: 60,
  minuteMs: 60000,
  hourMs: 3600000,
  dayMs: 86400000,
  percent: 100,
  snapMinutes: 15,
  dragThreshold: 4,
  maxDots: 4,
  clockTickMs: 60000,
  slotMinutes: 30,
  initialScrollHour: 7,
  daysInWeek: 7,
  hoursInDay: 24,
};
