/**
 * Measures rendered row heights (dynamic row height mode) with one shared ResizeObserver.
 * Heights are cached by row key (stable across expand/sort), and layout recomputation is
 * batched to one per animation frame.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RowKey } from '../core/types';

export interface RowMeasurer {
  heights: ReadonlyMap<RowKey, number>;
  /** Bumps when any height changes; use as a memo dependency. */
  version: number;
  getMeasureRef: (key: RowKey) => ((el: HTMLDivElement | null) => void) | undefined;
}

/**
 * @param resetKey When it changes, every cached height is dropped (zoom / density changed, so
 *   measured heights of rows off screen are stale). Rows on screen re-measure right away.
 */
export function useRowMeasurer(enabled: boolean, resetKey?: unknown): RowMeasurer {
  const heights = useRef(new Map<RowKey, number>());
  const seenResetKey = useRef(resetKey);
  if (seenResetKey.current !== resetKey) {
    seenResetKey.current = resetKey;
    heights.current = new Map();
  }
  const [version, setVersion] = useState(0);
  const frame = useRef(0);
  const observer = useRef<ResizeObserver | null>(null);
  const elements = useRef(new Map<RowKey, HTMLDivElement>());
  const refCallbacks = useRef(new Map<RowKey, (el: HTMLDivElement | null) => void>());

  const schedule = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      setVersion((v) => v + 1);
    });
  }, []);

  const record = useCallback(
    (key: RowKey, h: number) => {
      const rounded = Math.round(h);
      if (rounded > 0 && heights.current.get(key) !== rounded) {
        heights.current.set(key, rounded);
        schedule();
      }
    },
    [schedule]
  );

  useEffect(() => {
    if (!enabled || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const key = el.dataset.rtgRow;
        if (key === undefined) continue;
        const h = entry.borderBoxSize?.[0]?.blockSize ?? el.getBoundingClientRect().height;
        record(key, h);
      }
    });
    observer.current = ro;
    for (const el of elements.current.values()) ro.observe(el);
    return () => {
      ro.disconnect();
      observer.current = null;
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [enabled, record]);

  const getMeasureRef = useCallback(
    (key: RowKey) => {
      if (!enabled) return undefined;
      const existing = refCallbacks.current.get(key);
      if (existing) return existing;
      const cb = (el: HTMLDivElement | null) => {
        const prev = elements.current.get(key);
        if (prev && prev !== el) {
          observer.current?.unobserve(prev);
          elements.current.delete(key);
        }
        if (el) {
          elements.current.set(key, el);
          observer.current?.observe(el);
        } else if (refCallbacks.current.get(key) === cb) {
          // Row left the window: drop the callback so the cache cannot grow unbounded. Only our
          // own entry: StrictMode replays ref detach after a newer callback was registered.
          refCallbacks.current.delete(key);
        }
      };
      refCallbacks.current.set(key, cb);
      return cb;
    },
    [enabled]
  );

  return { heights: heights.current, version, getMeasureRef };
}
