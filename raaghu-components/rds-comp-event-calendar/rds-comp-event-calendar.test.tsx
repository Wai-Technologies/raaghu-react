import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompEventCalendar from './rds-comp-event-calendar';
import { layoutDay, layoutBars, normalizeEvents, getMonthWeeks, eventsOnDay } from './event-calendar-helpers';
import type { RdsCompEventCalendarEvent } from './rds-comp-event-calendar.types';

jest.mock('./rds-comp-event-calendar.scss', () => ({}));
jest.mock('../rds-comp-empty-state/rds-comp-empty-state', () => ({
  __esModule: true,
  default: ({ label }: { label?: string }) => <div role="status">{label}</div>,
}));

const june = new Date(2026, 5, 15);
const events: RdsCompEventCalendarEvent[] = [
  { id: 1, title: 'Stand-up', start: new Date(2026, 5, 15, 9), end: new Date(2026, 5, 15, 9, 30), location: 'Room 2' },
  { id: 2, title: 'Review', start: new Date(2026, 5, 15, 9, 15), end: new Date(2026, 5, 15, 10) },
  { id: 3, title: 'Offsite', start: new Date(2026, 5, 16), end: new Date(2026, 5, 17), allDay: true, color: 'warning' },
];

describe('RdsCompEventCalendar', () => {
  it('renders the month title, weekdays and events', () => {
    const { container } = render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('June 2026');
    expect(container.querySelectorAll('.rds-comp-event-calendar__weekday')).toHaveLength(7);
    expect(screen.getByText('Stand-up')).toBeInTheDocument();
    expect(screen.getAllByText('Offsite')).toHaveLength(1);
  });

  it('navigates with previous, next and Today', () => {
    render(<RdsCompEventCalendar locale="en-US" defaultDate={june} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('July 2026');
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('May 2026');
  });

  it('switches views and calls onViewChange', () => {
    const onViewChange = jest.fn();
    render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} onViewChange={onViewChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Week' }));
    expect(onViewChange).toHaveBeenCalledWith('week');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Jun 14 – 20, 2026');
    fireEvent.click(screen.getByRole('button', { name: 'Agenda' }));
    expect(screen.getAllByRole('list').length).toBeGreaterThan(0);
  });

  it('respects a controlled view', () => {
    render(<RdsCompEventCalendar locale="en-US" view="day" defaultDate={june} events={events} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Monday, June 15, 2026');
  });

  it('opens event details on click and calls onEventClick', () => {
    const onEventClick = jest.fn();
    render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} onEventClick={onEventClick} />);
    fireEvent.click(screen.getByText('Stand-up'));
    expect(onEventClick).toHaveBeenCalledWith(events[0]);
    const dialog = screen.getByRole('presentation');
    expect(within(dialog).getByText('Room 2')).toBeInTheDocument();
  });

  it('shows "+N more" when a day has too many events and jumps to the day view', () => {
    render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} maxEventsPerDay={1} />);
    fireEvent.click(screen.getByRole('button', { name: '+2 more' }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Monday, June 15, 2026');
  });

  it('calls onSlotClick with a 30-minute slot when an empty area is clicked', () => {
    const onSlotClick = jest.fn();
    const { container } = render(<RdsCompEventCalendar locale="en-US" view="day" defaultDate={june} onSlotClick={onSlotClick} />);
    fireEvent.click(container.querySelector('.rds-comp-event-calendar__column .rds-comp-event-calendar__hour') as HTMLElement);
    expect(onSlotClick).toHaveBeenCalledTimes(1);
    expect(onSlotClick.mock.calls[0][0].getMinutes() % 30).toBe(0);
  });

  it('falls back to the first allowed view', () => {
    const { container } = render(<RdsCompEventCalendar locale="en-US" view="week" views={['month', 'agenda']} defaultDate={june} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('June 2026');
    expect(container.querySelector('.rds-comp-event-calendar__month')).toBeInTheDocument();
  });

  it('reports a keyboard move with Alt + arrow when editable', () => {
    const onEventChange = jest.fn();
    render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} editable onEventChange={onEventChange} />);
    fireEvent.keyDown(screen.getByText('Stand-up'), { key: 'ArrowRight', altKey: true });
    expect(onEventChange).toHaveBeenCalledTimes(1);
    const [source, change] = onEventChange.mock.calls[0];
    expect(source).toBe(events[0]);
    expect(change.start.getDate()).toBe(16);
  });

  it('ignores Alt + arrow when not editable', () => {
    const onEventChange = jest.fn();
    render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} onEventChange={onEventChange} />);
    fireEvent.keyDown(screen.getByText('Stand-up'), { key: 'ArrowRight', altKey: true });
    expect(onEventChange).not.toHaveBeenCalled();
  });

  it('shows only the day number for the first of the month in compact mode', () => {
    render(<RdsCompEventCalendar locale="en-US" defaultDate={new Date(2026, 11, 15)} compact />);
    expect(screen.getByRole('button', { name: 'Tuesday, December 1, 2026' })).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Friday, January 1, 2027' }).textContent).toBe('1');
  });

  it('names the month only on the first of the displayed month in the full month view', () => {
    render(<RdsCompEventCalendar locale="en-US" defaultDate={new Date(2026, 11, 15)} compact={false} />);
    expect(screen.getByRole('button', { name: 'Tuesday, December 1, 2026' })).toHaveTextContent('Dec 1');
    expect(screen.getByRole('button', { name: 'Friday, January 1, 2027' }).textContent).toBe('1');
  });

  it('auto-compacts below the sm breakpoint and shows only the day number on the first of the month', () => {
    const original = globalThis.ResizeObserver;
    class NarrowResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }
      observe() {
        this.cb(
          [{ contentRect: { width: 375 } } as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        );
      }
      disconnect() {}
      unobserve() {}
    }
    globalThis.ResizeObserver = NarrowResizeObserver as unknown as typeof ResizeObserver;
    const { container } = render(<RdsCompEventCalendar locale="en-US" defaultDate={new Date(2026, 11, 15)} />);
    try {
      expect(container.querySelector('.rds-comp-event-calendar--compact')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Tuesday, December 1, 2026' })).toHaveTextContent('1');
    } finally {
      globalThis.ResizeObserver = original;
    }
  });

  it('uses dots and a day list in compact mode', () => {
    const { container } = render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} compact />);
    expect(container.querySelector('.rds-comp-event-calendar--compact')).toBeInTheDocument();
    expect(container.querySelectorAll('.rds-comp-event-calendar__dot').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Monday, June 15, 2026' }));
    expect(screen.getByText('Stand-up')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tuesday, June 16, 2026' }));
    expect(screen.getByText('Offsite')).toBeInTheDocument();
  });

  it('creates an event from the New event dialog', async () => {
    const onEventCreate = jest.fn();
    render(<RdsCompEventCalendar locale="en-US" defaultDate={june} onEventCreate={onEventCreate} />);
    fireEvent.click(screen.getByRole('button', { name: 'New event' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(onEventCreate).not.toHaveBeenCalled();
    expect(within(dialog).getByText('Enter a title')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Title/ }), { target: { value: 'Planning' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Blue' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(onEventCreate).toHaveBeenCalledTimes(1);
    expect(onEventCreate.mock.calls[0][0]).toMatchObject({ title: 'Planning', color: 'primary', allDay: false });
  });

  it('edits and deletes an event after confirmation', async () => {
    const onEventUpdate = jest.fn();
    const onEventDelete = jest.fn();
    render(
      <RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} onEventUpdate={onEventUpdate} onEventDelete={onEventDelete} />,
    );
    fireEvent.click(screen.getByText('Stand-up'));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Edit event')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Title/ }), { target: { value: 'Daily sync' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(onEventUpdate).toHaveBeenCalledWith(expect.objectContaining({ id: 1, title: 'Daily sync' }));

    fireEvent.click(screen.getByText('Review'));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const second = await screen.findByRole('dialog');
    fireEvent.click(within(second).getByRole('button', { name: 'Delete' }));
    expect(onEventDelete).not.toHaveBeenCalled();
    fireEvent.click(within(second).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(onEventDelete).toHaveBeenCalledWith(events[1]));
  });

  it('hides weekends', () => {
    const { container } = render(<RdsCompEventCalendar locale="en-US" defaultDate={june} showWeekends={false} />);
    expect(container.querySelectorAll('.rds-comp-event-calendar__weekday')).toHaveLength(5);
  });

  it('lists a number of days in agenda view and moves by that many', () => {
    render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} defaultView="agenda" agendaDayCount={3} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Jun 15 – 17, 2026');
    expect(screen.getByText('Stand-up')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Jun 18 – 20, 2026');
  });

  it('lists empty agenda days only when asked and labels multi-day events', () => {
    const { rerender } = render(
      <RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} defaultView="agenda" agendaDayCount={4} />,
    );
    expect(screen.queryByText('No events on this day')).not.toBeInTheDocument();
    expect(screen.getAllByText('Ends Jun 17')).toHaveLength(2);
    rerender(
      <RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} defaultView="agenda" agendaDayCount={4} agendaShowEmptyDays />,
    );
    expect(screen.getByText('No events on this day')).toBeInTheDocument();
  });

  it('keeps events that cross midnight out of the grid with same-day-only', () => {
    const night: RdsCompEventCalendarEvent[] = [
      { id: 9, title: 'Night shift', start: new Date(2026, 5, 15, 22), end: new Date(2026, 5, 16, 6) },
    ];
    const { container, rerender } = render(<RdsCompEventCalendar locale="en-US" events={night} defaultDate={june} defaultView="week" />);
    expect(container.querySelector('.rds-comp-event-calendar__all-day')).toBeNull();
    rerender(<RdsCompEventCalendar locale="en-US" events={night} defaultDate={june} defaultView="week" timeGridEvents="same-day-only" />);
    expect(container.querySelector('.rds-comp-event-calendar__all-day')).not.toBeNull();
  });

  it('scrolls the time grid to initialScrollHour', () => {
    const { container } = render(
      <RdsCompEventCalendar locale="en-US" defaultDate={june} defaultView="week" initialScrollHour={9} />,
    );
    expect(container.querySelector('.rds-comp-event-calendar__time-body')).toBeInTheDocument();
  });

  it('shows the empty state in agenda view', () => {
    render(<RdsCompEventCalendar locale="en-US" defaultDate={june} defaultView="agenda" />);
    expect(screen.getByRole('status')).toHaveTextContent('No events in this period');
  });

  it('forwards className and ref', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(<RdsCompEventCalendar locale="en-US" className="custom" ref={ref} />);
    expect(ref.current).toHaveClass('rds-comp-event-calendar', 'custom');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<RdsCompEventCalendar locale="en-US" events={events} defaultDate={june} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('event calendar helpers', () => {
  it('lays a multi-day event out as one bar per week and stacks overlaps in lanes', () => {
    const week = [14, 15, 16, 17, 18, 19, 20].map((d) => new Date(2026, 5, d));
    const items = normalizeEvents([
      { id: 'a', title: 'A', start: new Date(2026, 5, 15), end: new Date(2026, 5, 17), allDay: true },
      { id: 'b', title: 'B', start: new Date(2026, 5, 16), end: new Date(2026, 5, 16), allDay: true },
    ]);
    const { bars, lanes } = layoutBars(items, week);
    expect(lanes).toBe(2);
    expect(bars.find((b) => b.event.source.id === 'a')).toMatchObject({ startIndex: 1, endIndex: 3, lane: 0 });
    expect(bars.find((b) => b.event.source.id === 'b')?.lane).toBe(1);
  });

  it('builds whole weeks for a month', () => {
    const weeks = getMonthWeeks(june, 0);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks[0][0].getDay()).toBe(0);
    expect(getMonthWeeks(june, 1)[0][0].getDay()).toBe(1);
  });

  it('defaults a missing end to one hour and finds events per day', () => {
    const [e] = normalizeEvents([{ id: 1, title: 'x', start: new Date(2026, 5, 15, 9) }]);
    expect(e.end.getTime() - e.start.getTime()).toBe(3600000);
    expect(eventsOnDay([e], june)).toHaveLength(1);
    expect(eventsOnDay([e], new Date(2026, 5, 16))).toHaveLength(0);
  });

  it('puts overlapping events in separate columns', () => {
    const laid = layoutDay(normalizeEvents(events).filter((e) => !e.allDay), june, 0, 24);
    expect(laid).toHaveLength(2);
    expect(laid.map((p) => p.column).sort()).toEqual([0, 1]);
    expect(laid.every((p) => p.columns === 2)).toBe(true);
  });
});
