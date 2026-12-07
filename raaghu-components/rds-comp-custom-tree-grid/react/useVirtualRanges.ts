import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from 'react';
import { getVisibleColumnRange, type ColumnLayout } from '../core/column-layout';
import { createScrollScale, type ScrollScale } from '../core/scroll-scale';
import {
  getVisibleRange,
  rangesEqual,
  type RowLayout,
  type VisibleRange,
} from '../core/virtualizer';
import type { GridRowData } from '../core/types';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface VirtualRangeOptions {
  enabled: boolean;
  columnVirtualization: boolean;
  overscanRows: number;
  overscanColumns: number;
  maxScrollHeight?: number;
}

export interface VirtualRanges {
  rows: VisibleRange;
  cols: VisibleRange;
}

export interface ScrollMetrics {
  top: number;
  physicalTop: number;
  left: number;
  viewportWidth: number;
  viewportHeight: number;
  headerHeight: number;
  footerHeight: number;
}

export interface VirtualScroll {
  scale: ScrollScale;
  getTop: () => number;
  scrollTo: (top: number) => void;
  windowRef: RefObject<HTMLDivElement>;
  windowBase: { current: number };
  windowOffset: () => number;
}

export function useVirtualRanges<T extends GridRowData>(
  scrollerRef: RefObject<HTMLDivElement | null>,
  headerRef: RefObject<HTMLDivElement | null>,
  rowLayout: RowLayout,
  colLayout: ColumnLayout<T>,
  options: VirtualRangeOptions
): { ranges: VirtualRanges; metrics: MutableRefObject<ScrollMetrics>; scroll: VirtualScroll } {
  const metrics = useRef<ScrollMetrics>({
    top: 0,
    physicalTop: 0,
    left: 0,
    viewportWidth: 1200,
    viewportHeight: 600,
    headerHeight: 0,
    footerHeight: 0,
  });

  const scale = useMemo(
    () =>
      options.enabled
        ? createScrollScale(rowLayout.totalSize, options.maxScrollHeight)
        : createScrollScale(rowLayout.totalSize, Number.POSITIVE_INFINITY),
    [options.enabled, rowLayout.totalSize, options.maxScrollHeight]
  );
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const windowRef = useRef<HTMLDivElement | null>(null);
  const windowBase = useRef(0);
  const expectedPhysical = useRef<number | null>(null);

  const bodyViewport = () =>
    Math.max(
      0,
      metrics.current.viewportHeight - metrics.current.headerHeight - metrics.current.footerHeight
    );

  const compute = useCallback((): VirtualRanges => {
    const m = metrics.current;
    const rows = options.enabled
      ? getVisibleRange(
          rowLayout,
          m.top,
          Math.max(0, m.viewportHeight - m.headerHeight - m.footerHeight),
          options.overscanRows
        )
      : { start: 0, end: rowLayout.count };
    const cols = options.columnVirtualization
      ? getVisibleColumnRange(colLayout, m.left, m.viewportWidth, options.overscanColumns)
      : { start: 0, end: colLayout.center.length };
    return { rows, cols };
  }, [
    rowLayout,
    colLayout,
    options.enabled,
    options.columnVirtualization,
    options.overscanRows,
    options.overscanColumns,
  ]);

  const [ranges, setRanges] = useState<VirtualRanges>(compute);
  const computeRef = useRef(compute);
  computeRef.current = compute;

  const update = useCallback(() => {
    const next = computeRef.current();
    setRanges((prev) => {
      const rowsSame = rangesEqual(prev.rows, next.rows);
      const colsSame = rangesEqual(prev.cols, next.cols);
      if (rowsSame && colsSame) return prev;
      return { rows: rowsSame ? prev.rows : next.rows, cols: colsSame ? prev.cols : next.cols };
    });
  }, []);

  const windowOffset = useCallback(
    () => metrics.current.physicalTop + windowBase.current - metrics.current.top,
    []
  );
  const positionWindow = useCallback(() => {
    const el = windowRef.current;
    if (el && scaleRef.current.scaled) el.style.transform = `translateY(${windowOffset()}px)`;
  }, [windowOffset]);

  const scrollTo = useCallback(
    (top: number) => {
      const scroller = scrollerRef.current;
      const s = scaleRef.current;
      if (!scroller) return;
      if (!s.scaled) {
        scroller.scrollTop = Math.max(0, top);
        return;
      }
      const vh = bodyViewport();
      const m = metrics.current;
      m.top = Math.min(s.maxVirtual(vh), Math.max(0, top));
      const physical = s.toPhysical(m.top, vh);
      expectedPhysical.current = physical;
      scroller.scrollTop = physical;
      m.physicalTop = scroller.scrollTop;
      positionWindow();
      update();
    },
    [scrollerRef, positionWindow, update]
  );

  const prevScale = useRef(scale);
  useIsoLayoutEffect(() => {
    const before = prevScale.current;
    prevScale.current = scale;
    if (before === scale || (!before.scaled && !scale.scaled)) return;
    scrollTo(metrics.current.top);
  }, [scale, scrollTo]);

  useIsoLayoutEffect(() => {
    update();
  }, [compute, update]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    let frame = 0;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      const m = metrics.current;
      const physical = scroller.scrollTop;
      const s = scaleRef.current;
      if (!s.scaled) m.top = physical;
      else if (
        expectedPhysical.current === null ||
        Math.abs(physical - expectedPhysical.current) > 1
      )
        m.top = s.toVirtual(physical, bodyViewport());
      expectedPhysical.current = null;
      m.physicalTop = physical;
      m.left = Math.abs(scroller.scrollLeft);
      positionWindow();
    };
    const onScroll = () => {
      read();
      if (!idleTimer) scroller.classList.add('rtg__scroller--scrolling');
      else clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        idleTimer = undefined;
        scroller.classList.remove('rtg__scroller--scrolling');
      }, 120);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    const onWheel = (e: WheelEvent) => {
      if (!scaleRef.current.scaled || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const inner = (e.target as Element | null)?.closest?.('.rtg__scroller');
      if (inner && inner !== scroller) return;
      let dy = e.shiftKey ? 0 : e.deltaY;
      let dx = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? bodyViewport() : 1;
      dy *= unit;
      dx *= unit;
      if (!dy) return;
      e.preventDefault();
      if (dx) scroller.scrollLeft += dx;
      scrollTo(metrics.current.top + dy);
    };
    const measure = () => {
      if (scroller.clientHeight > 0) metrics.current.viewportHeight = scroller.clientHeight;
      if (scroller.clientWidth > 0) metrics.current.viewportWidth = scroller.clientWidth;
      metrics.current.headerHeight = headerRef.current?.offsetHeight ?? 0;
      metrics.current.footerHeight =
        scroller.querySelector<HTMLElement>(':scope > .rtg__footer')?.offsetHeight ?? 0;
      read();
      update();
    };
    measure();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    scroller.addEventListener('wheel', onWheel, { passive: false });
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(scroller);
      if (headerRef.current) ro.observe(headerRef.current);
    }
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      scroller.removeEventListener('wheel', onWheel);
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      if (idleTimer) clearTimeout(idleTimer);
      scroller.classList.remove('rtg__scroller--scrolling');
    };
  }, [scrollerRef, headerRef, update, positionWindow, scrollTo]);

  const scroll = useMemo<VirtualScroll>(
    () => ({
      scale,
      getTop: () => metrics.current.top,
      scrollTo,
      windowRef,
      windowBase,
      windowOffset,
    }),
    [scale, scrollTo, windowOffset]
  );

  return { ranges, metrics, scroll };
}
