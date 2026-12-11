import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import RdsCompEventCalendar from './rds-comp-event-calendar';
import type { RdsCompEventCalendarEvent, RdsCompEventCalendarProps } from './rds-comp-event-calendar.types';

const at = (dayOffset: number, hour: number, minutes = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayOffset, hour, minutes);
};

const sampleEvents: RdsCompEventCalendarEvent[] = [
  { id: 1, title: 'Team stand-up', start: at(0, 9), end: at(0, 9, 30), color: 'primary', location: 'Meeting room 2' },
  { id: 2, title: 'Design review', start: at(0, 9, 15), end: at(0, 10, 30), color: 'secondary', description: 'Walk through the new dashboard designs.' },
  { id: 3, title: 'Lunch with client', start: at(0, 12, 30), end: at(0, 14), color: 'success', location: 'Cafe Aroma' },
  { id: 4, title: 'Release freeze', start: at(1, 0), end: at(2, 0), allDay: true, color: 'warning' },
  { id: 5, title: 'Sprint planning', start: at(1, 11), end: at(1, 12, 30), color: 'info', location: 'Zoom' },
  { id: 6, title: 'Quarterly offsite', start: at(3, 0), end: at(5, 0), allDay: true, color: 'primary', location: 'Lonavala' },
  { id: 7, title: 'Production incident review', start: at(4, 15), end: at(4, 16, 30), color: 'error' },
  { id: 8, title: 'Product demo', start: at(-2, 14), end: at(-2, 15), color: 'info' },
  { id: 9, title: 'Retrospective', start: at(-3, 16), end: at(-3, 17), color: 'secondary' },
  { id: 10, title: '1:1 with manager', start: at(7, 10), end: at(7, 10, 45), color: 'success' },
  { id: 11, title: 'Customer call', start: at(7, 10, 30), end: at(7, 11, 30), color: 'primary' },
  { id: 12, title: 'Invoice run', start: at(7, 16), end: at(7, 17), color: 'warning' },
  { id: 13, title: 'Workshop', start: at(7, 13), end: at(7, 15), color: 'info' },
  { id: 14, title: 'Company holiday', start: at(12, 0), allDay: true, color: 'error' },
];

const meta: Meta<typeof RdsCompEventCalendar> = {
  title: 'Components/Event Calendar',
  component: RdsCompEventCalendar,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    status: { type: 'stable' },
    controls: {
      exclude: ['events', 'view', 'defaultView', 'views', 'date', 'defaultDate', 'locale', 'labels', 'className', 'sx', 'ref', 'onViewChange', 'onDateChange', 'onEventChange', 'onEventCreate', 'onEventUpdate', 'onEventDelete', 'onEventClick', 'onSlotClick'],
    },
  },
  argTypes: {
    view: { control: false, description: 'Controlled current view.' },
    defaultView: { control: false, description: 'Initial view when uncontrolled.' },
    weekStartsOn: { control: 'inline-radio', options: [0, 1], description: 'First day of the week: 0 = Sunday, 1 = Monday.' },
    hour24: { control: 'boolean', description: 'Show 24-hour times.' },
    showWeekends: { control: 'boolean', description: 'Show Saturday and Sunday columns.' },
    editable: { control: 'boolean', description: 'Allow moving events by dragging (or Alt + arrow keys) and resizing timed events by their bottom edge.' },
    compact: { control: 'boolean', description: 'Use the compact layout for narrow screens. Unset switches automatically below 600px.' },
    showEventDetails: { control: 'boolean', description: 'Open a details popover when an event is clicked.' },
    maxEventsPerDay: { control: 'number', description: 'Events listed per day in month view before "+N more".' },
    dayStartHour: { control: 'number', description: 'First hour shown in the week and day grids.' },
    dayEndHour: { control: 'number', description: 'Last hour shown in the week and day grids.' },
    height: { control: 'text', description: 'Total height of the calendar; the grids scroll inside it.' },
    labels: { control: false, description: 'Text overrides (buttons, view names, empty state, "+N more") for translation.' },
    locale: { control: false, description: 'BCP 47 locale for month, day and time names.' },
    events: { control: false, description: 'Events to display.' },
    className: { control: false, description: 'CSS class applied to the root.' },
    sx: { control: false, description: 'MUI system styles applied to the root.' },
    ref: { control: false, description: 'React ref to the root element; assign it in code.' },
    onViewChange: { control: false, description: 'Called when the view changes.' },
    onDateChange: { control: false, description: 'Called when the visible date changes.' },
    onEventChange: { control: false, description: 'Called when an event was moved or resized.' },
    initialScrollHour: { control: { type: 'number', min: 0, max: 23 } },
    timeGridEvents: { control: 'inline-radio', options: ['shorter-than-one-day', 'same-day-only'] },
    agendaDayCount: { control: 'select', options: ['month', 7, 12, 14, 30], description: "Number of days, or 'month'." },
    onEventCreate: { control: false, description: 'Called with the new event when the New event dialog is saved.' },
    onEventUpdate: { control: false, description: 'Called with the edited event when the edit dialog is saved.' },
    onEventDelete: { control: false, description: 'Called when deleting an event is confirmed.' },
    onEventClick: { control: false, description: 'Called when an event is clicked.' },
    onSlotClick: { control: false, description: 'Called when an empty time slot is clicked.' },
  },
  args: { events: sampleEvents },
};
export default meta;
type Story = StoryObj<typeof RdsCompEventCalendar>;

export const Month: Story = {
  args: { defaultView: 'month' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { level: 2 })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Week' }));
    await expect(canvas.getByRole('button', { name: 'Week' })).toHaveAttribute('aria-pressed', 'true');
  },
};

export const Week: Story = { args: { defaultView: 'week', height: '40rem' } };

export const Day: Story = { args: { defaultView: 'day', height: '40rem' } };

export const Agenda: Story = { args: { defaultView: 'agenda' } };

export const AgendaTwoWeeks: Story = {
  args: { defaultView: 'agenda', agendaDayCount: 14, agendaShowEmptyDays: true },
};

const shiftEvents: RdsCompEventCalendarEvent[] = [
  { id: 101, title: 'Morning shift', start: at(0, 6), end: at(0, 14), color: 'success' },
  { id: 102, title: 'Evening shift', start: at(0, 14), end: at(0, 22), color: 'info' },
  { id: 103, title: 'Night shift', start: at(0, 22), end: at(1, 6), color: 'secondary' },
  { id: 104, title: 'Line maintenance', start: at(1, 0), end: at(3, 0), allDay: true, color: 'warning' },
];

export const NightShifts: Story = {
  args: { defaultView: 'week', events: shiftEvents, timeGridEvents: 'same-day-only', initialScrollHour: 5 },
};

export const MondayStartNoWeekends: Story = {
  args: { defaultView: 'week', weekStartsOn: 1, showWeekends: false, hour24: true, dayStartHour: 7, dayEndHour: 20 },
};

export const Empty: Story = { args: { events: [], defaultView: 'agenda' } };

export const ViewsLimited: Story = { args: { views: ['month', 'agenda'] } };

function EditableDemo(args: RdsCompEventCalendarProps) {
  const [items, setItems] = useState(args.events ?? []);
  return (
    <RdsCompEventCalendar
      {...args}
      events={items}
      editable
      onEventChange={(event, { start, end }) =>
        setItems((prev) => prev.map((e) => (e.id === event.id ? { ...e, start, end } : e)))
      }
    />
  );
}

function ManageDemo(args: RdsCompEventCalendarProps) {
  const [items, setItems] = useState(args.events ?? []);
  return (
    <RdsCompEventCalendar
      {...args}
      events={items}
      editable
      onEventChange={(event, { start, end }) =>
        setItems((prev) => prev.map((e) => (e.id === event.id ? { ...e, start, end } : e)))
      }
      onEventCreate={(event) => setItems((prev) => [...prev, { ...event, id: Date.now() }])}
      onEventUpdate={(event) => setItems((prev) => prev.map((e) => (e.id === event.id ? event : e)))}
      onEventDelete={(event) => setItems((prev) => prev.filter((e) => e.id !== event.id))}
    />
  );
}

export const ManageEvents: Story = {
  args: { defaultView: 'week', height: '40rem' },
  render: (args) => <ManageDemo {...args} />,
};

export const Editable: Story = {
  args: { defaultView: 'week', height: '40rem' },
  render: (args) => <EditableDemo {...args} />,
};

export const EditableMonth: Story = {
  args: { defaultView: 'month' },
  render: (args) => <EditableDemo {...args} />,
};

export const Compact: Story = {
  args: { defaultView: 'month', compact: true },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '24rem' }}>
        <Story />
      </div>
    ),
  ],
};
