/**
 * Horizontal scrollbar that stays in view (`horizontalScrollbar` prop) for grids whose rows scroll
 * with the page (`externalScroll`): the grid's own horizontal scrollbar would sit at the bottom
 * of the rows, often off screen.
 *
 * It drives the element that actually scrolls horizontally — the grid's scroller, or with
 * `externalScroll.scrollX: 'parent'` the page scroller around the grid — and follows it back.
 * Horizontal wheel / trackpad gestures over the grid go through it too, so header and rows move
 * in the same frame. Rendered into `container()` when given (a slot the page reserves, e.g.
 * pinned under the scroll area), otherwise at the bottom of the grid, sticky.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';

export interface GridHScrollbarProps {
  rootRef: RefObject<HTMLElement | null>;
  scrollerRef: RefObject<HTMLElement | null>;
  /** The page scroller around the grid scrolls horizontally (`scrollX: 'parent'`). */
  parentScrollsX: boolean;
  container?: () => HTMLElement | null;
  className?: string;
  /** Changes when the column widths change (re-measure the range). */
  contentWidth: number;
}

/** Element that scrolls the grid horizontally. */
function resolveTarget(scroller: HTMLElement, parentScrollsX: boolean): HTMLElement {
  if (!parentScrollsX) return scroller;
  for (let el = scroller.parentElement; el; el = el.parentElement) {
    if (getComputedStyle(el).overflowX !== 'visible') return el;
  }
  return scroller;
}

/** A horizontally scrollable field inside a cell (e.g. textarea) keeps its own wheel. */
function hasOwnHorizontalScroll(from: Element | null, stopAt: Element): boolean {
  for (let el = from; el && el !== stopAt; el = el.parentElement) {
    if (
      el instanceof HTMLElement &&
      el.scrollWidth > el.clientWidth + 1 &&
      /(auto|scroll)/.test(getComputedStyle(el).overflowX)
    ) {
      return true;
    }
  }
  return false;
}

// million-ignore
export function GridHScrollbar({
  rootRef,
  scrollerRef,
  parentScrollsX,
  container,
  className,
  contentWidth,
}: GridHScrollbarProps) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [empty, setEmpty] = useState(true);
  const containerRef = useRef(container);
  containerRef.current = container;

  // The host's container may mount after the grid (or be replaced): look it up on every render,
  // and retry for a few frames while it is still missing.
  useLayoutEffect(() => {
    const find = () => containerRef.current?.() ?? null;
    const found = find();
    setPortalTarget((prev) => (prev === found ? prev : found));
    if (found || !containerRef.current) return;
    let frame = 0;
    let tries = 0;
    const retry = () => {
      const el = find();
      if (el) setPortalTarget(el);
      else if (++tries < 60) frame = requestAnimationFrame(retry);
    };
    frame = requestAnimationFrame(retry);
    return () => cancelAnimationFrame(frame);
  });

  useEffect(() => {
    const bar = barRef.current;
    const inner = innerRef.current;
    const scroller = scrollerRef.current;
    const root = rootRef.current;
    if (!bar || !inner || !scroller || !root) return;
    const target = resolveTarget(scroller, parentScrollsX);

    const update = () => {
      // Inline + page scrolls sideways: the bar is as wide as the page's viewport (it is sticky
      // left, so it does not move away with the columns).
      if (!portalTarget && target !== scroller) bar.style.width = `${target.clientWidth}px`;
      const range = Math.max(0, target.scrollWidth - target.clientWidth);
      inner.style.width = `${bar.clientWidth + range}px`;
      setEmpty(range <= 1);
      if (Math.abs(bar.scrollLeft - target.scrollLeft) >= 1) bar.scrollLeft = target.scrollLeft;
    };
    // Offset the bar last pushed onto the grid. The grid's `scroll` event for that write can
    // arrive after the user has dragged the bar further (a slow frame); copying that stale offset
    // back onto the bar made the thumb jump back and forth (flicker). Echoes are ignored.
    let barWrite: number | null = null;
    // Bar → grid.
    const onBarScroll = () => {
      const max = Math.max(0, target.scrollWidth - target.clientWidth);
      const left = Math.min(Math.max(0, bar.scrollLeft), max);
      if (Math.abs(target.scrollLeft - left) >= 1) {
        barWrite = left;
        target.scrollLeft = left;
      }
    };
    // Grid → bar (keyboard focus moves, wheel, programmatic scrolls) — not the bar's own echoes.
    const onTargetScroll = () => {
      if (barWrite !== null) {
        const echo = Math.abs(target.scrollLeft - barWrite) < 1;
        barWrite = null;
        if (echo) return;
      }
      if (Math.abs(bar.scrollLeft - target.scrollLeft) >= 1) bar.scrollLeft = target.scrollLeft;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented) return; // pinch-zoom / handled
      let dx = e.deltaX;
      if (dx === 0 && e.shiftKey) dx = e.deltaY;
      else if (Math.abs(dx) <= Math.abs(e.deltaY)) return;
      if (dx === 0 || target.scrollWidth - target.clientWidth <= 1) return;
      if (hasOwnHorizontalScroll(e.target instanceof Element ? e.target : null, root)) return;
      if (e.deltaMode === 1) dx *= 16;
      else if (e.deltaMode === 2) dx *= target.clientWidth;
      // Also keeps the browser's back / forward swipe from firing over the grid.
      e.preventDefault();
      target.scrollLeft += dx;
    };

    update();
    bar.addEventListener('scroll', onBarScroll, { passive: true });
    target.addEventListener('scroll', onTargetScroll, { passive: true });
    root.addEventListener('wheel', onWheel, { passive: false });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(target);
    ro?.observe(bar);
    const body = root.querySelector<HTMLElement>('.rtg__body');
    if (body) ro?.observe(body);
    return () => {
      bar.removeEventListener('scroll', onBarScroll);
      target.removeEventListener('scroll', onTargetScroll);
      root.removeEventListener('wheel', onWheel);
      ro?.disconnect();
    };
  }, [rootRef, scrollerRef, parentScrollsX, portalTarget, contentWidth]);

  const bar = (
    <div
      ref={barRef}
      className={[
        'rtg__hscrollbar',
        portalTarget ? 'rtg__hscrollbar--portal' : 'rtg__hscrollbar--sticky',
        empty && 'rtg__hscrollbar--empty',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      <div ref={innerRef} className="rtg__hscrollbar-inner" />
    </div>
  );
  return portalTarget ? createPortal(bar, portalTarget) : bar;
}
