import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { EVENT_CALENDAR_TIMING as TIMING } from './event-calendar-constants';
import { type CalendarEvent, shiftEvent, startOfDay } from './event-calendar-helpers';

export type DragMode = 'move' | 'resize';

export interface DragDelta {
  days: number;
  minutes: number;
}

export type DragResolver = (clientX: number, clientY: number) => DragDelta | null;

export interface DragDraft {
  id: string | number;
  start: Date;
  end: Date;
}

interface Options {
  editable: boolean;
  dayEndHour: number;
  onCommit: (event: CalendarEvent, range: { start: Date; end: Date }) => void;
}

const snap = (minutes: number) => Math.round(minutes / TIMING.snapMinutes) * TIMING.snapMinutes;

export function useEventDrag({ editable, dayEndHour, onCommit }: Options) {
  const [draft, setDraft] = useState<DragDraft | null>(null);
  const suppressClick = useRef(false);
  const cleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanup.current?.(), []);

  const begin = useCallback(
    (e: PointerEvent<HTMLElement>, event: CalendarEvent, mode: DragMode, resolve: DragResolver) => {
      if (!editable || e.button !== 0 || e.pointerType === 'touch') return;
      if (mode === 'resize') e.stopPropagation();
      const originX = e.clientX;
      const originY = e.clientY;
      let moved = false;

      const compute = (x: number, y: number) => {
        const delta = resolve(x, y);
        if (!delta) return null;
        if (mode === 'move') return shiftEvent(event, delta.days, snap(delta.minutes));
        const dayLimit = startOfDay(event.start).getTime() + dayEndHour * TIMING.hourMs;
        const wanted = event.end.getTime() + snap(delta.minutes) * TIMING.minuteMs;
        const end = Math.min(Math.max(wanted, event.start.getTime() + TIMING.snapMinutes * TIMING.minuteMs), dayLimit);
        return { start: event.start, end: new Date(end) };
      };

      const onMove = (ev: globalThis.PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - originX, ev.clientY - originY) < TIMING.dragThreshold) return;
        moved = true;
        const range = compute(ev.clientX, ev.clientY);
        if (range) setDraft({ id: event.source.id, ...range });
      };

      const stop = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        cleanup.current = null;
        setDraft(null);
      };

      const onUp = (ev: globalThis.PointerEvent) => {
        const range = moved ? compute(ev.clientX, ev.clientY) : null;
        stop();
        if (!moved) return;
        suppressClick.current = true;
        setTimeout(() => {
          suppressClick.current = false;
        }, 0);
        if (range && (range.start.getTime() !== event.start.getTime() || range.end.getTime() !== event.end.getTime())) {
          onCommit(event, range);
        }
      };

      const onCancel = () => stop();

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      cleanup.current = stop;
    },
    [editable, dayEndHour, onCommit],
  );

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>, event: CalendarEvent, vertical: 'minutes' | 'week') => {
      if (!editable || !e.altKey) return;
      const sign = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
      if (sign === 0) return;
      e.preventDefault();
      const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
      let days = 0;
      let minutes = 0;
      if (horizontal) days = sign;
      else if (vertical === 'minutes') minutes = sign * TIMING.snapMinutes;
      else days = sign * TIMING.daysInWeek;
      onCommit(event, shiftEvent(event, days, minutes));
    },
    [editable, onCommit],
  );

  return { draft, begin, onKeyDown, wasDragging: () => suppressClick.current };
}
