import { act } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { RdsTreeGrid } from '../RdsTreeGrid';
import { rowDragFeature } from '../../features';
import type { GridColumn } from '../../core/types';
import type { DragPreviewContext } from './RowDragProvider';
import { findVerticalScrollContainer } from './scroll-container';

// jsdom has no PointerEvent: dnd-kit's PointerSensor needs `isPrimary` / `button` / `pointerId`.
if (typeof window.PointerEvent === 'undefined') {
  class PointerEventPolyfill extends MouseEvent {
    pointerId: number;
    isPrimary: boolean;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.isPrimary = init.isPrimary ?? true;
    }
  }
  (window as unknown as { PointerEvent: unknown }).PointerEvent = PointerEventPolyfill;
}

interface Row {
  id: string;
  kpi: string;
}

const data: Row[] = [
  { id: 'a', kpi: 'Revenue' },
  { id: 'b', kpi: 'Safety' },
  { id: 'c', kpi: 'Quality' },
];
const columns: GridColumn<Row>[] = [{ field: 'kpi', headerText: 'KPI', width: 200 }];

/** Starts a dnd-kit pointer drag on the first row's handle, then moves to `to`. */
function startDrag(container: HTMLElement, to: { x: number; y: number }) {
  const handle = container.querySelector<HTMLElement>('[data-rtg-drag-handle]')!;
  act(() => {
    fireEvent.pointerDown(handle, {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      clientX: 10,
      clientY: 10,
    });
  });
  act(() => {
    fireEvent.pointerMove(document, { isPrimary: true, pointerId: 1, clientX: 30, clientY: 10 });
  });
  act(() => {
    fireEvent.pointerMove(document, {
      isPrimary: true,
      pointerId: 1,
      clientX: to.x,
      clientY: to.y,
    });
  });
}

function endDrag() {
  act(() => {
    fireEvent.pointerUp(document, { isPrimary: true, pointerId: 1 });
  });
}

describe('RowDragProvider', () => {
  it('renderDragPreview gets ctx.invalid (false at drag start, true over no target)', () => {
    const calls: DragPreviewContext[] = [];
    const renderDragPreview = jest.fn((rows: Row[], ctx: DragPreviewContext) => {
      calls.push(ctx);
      return <span className="custom-preview">{rows[0].kpi}</span>;
    });
    const { container } = render(
      <RdsTreeGrid<Row>
        data={data}
        columns={columns}
        rowKey="id"
        height={300}
        features={[rowDragFeature({ preview: 'row' })]}
        renderDragPreview={renderDragPreview}
      />
    );
    startDrag(container, { x: 5000, y: 5000 });
    expect(calls[0]).toEqual({ invalid: false });
    // jsdom has no layout: the pointer is over no row → invalid.
    expect(calls[calls.length - 1]).toEqual({ invalid: true });
    const preview = document.querySelector('.rtg__drag-preview')!;
    expect(preview.querySelector('.custom-preview')).toHaveTextContent('Revenue');
    // preview: 'row' → unstyled container even for custom content.
    expect(preview).toHaveClass('rtg__drag-preview--row');
    expect(preview).toHaveClass('rtg__drag-preview--invalid');
    endDrag();
  });

  it('renderDragPreview returning undefined falls back to the built-in preview', () => {
    const { container } = render(
      <RdsTreeGrid<Row>
        data={data}
        columns={columns}
        rowKey="id"
        height={300}
        features={[rowDragFeature()]}
        renderDragPreview={() => undefined}
      />
    );
    startDrag(container, { x: 50, y: 50 });
    expect(document.querySelector('.rtg__drag-preview-label')).toHaveTextContent('Revenue');
    endDrag();
  });

  it('onDragValidityChange reports the verdict during a drag (false first, true over no target)', () => {
    const onDragValidityChange = jest.fn();
    const { container } = render(
      <RdsTreeGrid<Row>
        data={data}
        columns={columns}
        rowKey="id"
        height={300}
        features={[rowDragFeature()]}
        onDragValidityChange={onDragValidityChange}
      />
    );
    expect(onDragValidityChange).not.toHaveBeenCalled();
    startDrag(container, { x: 5000, y: 5000 });
    expect(onDragValidityChange.mock.calls[0]).toEqual([false]);
    expect(onDragValidityChange).toHaveBeenLastCalledWith(true);
    const calls = onDragValidityChange.mock.calls.length;
    endDrag();
    // Not called after the drag ended.
    expect(onDragValidityChange).toHaveBeenCalledTimes(calls);
  });

  it('release over no valid target ends with reason "invalid" (1.8.1)', () => {
    const onRowDragEnd = jest.fn();
    const onRowDrop = jest.fn();
    const { container } = render(
      <RdsTreeGrid<Row>
        data={data}
        columns={columns}
        rowKey="id"
        height={300}
        features={[rowDragFeature()]}
        onRowDragEnd={onRowDragEnd}
        onRowDrop={onRowDrop}
      />
    );
    startDrag(container, { x: 5000, y: 5000 });
    endDrag();
    expect(onRowDrop).not.toHaveBeenCalled();
    expect(onRowDragEnd).toHaveBeenLastCalledWith({ reason: 'invalid' });
  });

  describe('with row layout (getBoundingClientRect stubbed: 20px rows from y=0)', () => {
    let spy: jest.SpyInstance;
    /** Bottom edge of `.rtg__header` (a sticky header covering the top rows when > 0). */
    let headerBottom = -1;
    beforeEach(() => {
      headerBottom = -1;
      const original = Element.prototype.getBoundingClientRect;
      spy = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: Element
      ) {
        if (this.classList?.contains('rtg__header')) {
          return { top: headerBottom - 36, bottom: headerBottom, left: 0, right: 200 } as DOMRect;
        }
        const key = (this as HTMLElement).dataset?.rtgRow;
        const idx = key ? data.findIndex((r) => r.id === key) : -1;
        if (idx < 0) return original.call(this);
        const top = idx * 20;
        return {
          top,
          bottom: top + 20,
          left: 0,
          right: 200,
          width: 200,
          height: 20,
          x: 0,
          y: top,
          toJSON: () => ({}),
        } as DOMRect;
      });
    });
    afterEach(() => spy.mockRestore());

    it('keepHoverOverSource: releasing over the dragged row does not apply the previous target', () => {
      const onRowDragEnd = jest.fn();
      const onRowDrop = jest.fn();
      const { container } = render(
        <RdsTreeGrid<Row>
          data={data}
          columns={columns}
          rowKey="id"
          height={300}
          features={[rowDragFeature({ keepHoverOverSource: true })]}
          onRowDragEnd={onRowDragEnd}
          onRowDrop={onRowDrop}
        />
      );
      // Over row 'c' (valid target), then back over the dragged row 'a', then release.
      startDrag(container, { x: 50, y: 55 });
      act(() => {
        fireEvent.pointerMove(document, { isPrimary: true, pointerId: 1, clientX: 50, clientY: 5 });
      });
      expect(document.querySelector('.rtg__drop-indicator')).toBeNull();
      expect(document.querySelector('.rtg__drag-preview--invalid')).toBeNull();
      endDrag();
      expect(onRowDrop).not.toHaveBeenCalled();
      expect(onRowDragEnd).toHaveBeenLastCalledWith({ reason: 'none' });
    });

    it('a row scrolled under the sticky header is not a drop target (1.8.1)', () => {
      headerBottom = 50; // covers rows a (0–20), b (20–40) and the top of c (40–60)
      const onRowDrop = jest.fn();
      const onRowDragEnd = jest.fn();
      const { container } = render(
        <RdsTreeGrid<Row>
          data={data}
          columns={columns}
          rowKey="id"
          height={300}
          features={[rowDragFeature({ keepHoverOverSource: true })]}
          onRowDrop={onRowDrop}
          onRowDragEnd={onRowDragEnd}
        />
      );
      startDrag(container, { x: 50, y: 45 });
      expect(document.querySelector('.rtg__drop-indicator')).toBeNull();
      endDrag();
      expect(onRowDrop).not.toHaveBeenCalled();
      expect(onRowDragEnd).toHaveBeenLastCalledWith({ reason: 'invalid' });
    });

    it('a valid row target still drops', () => {
      const onRowDrop = jest.fn();
      const { container } = render(
        <RdsTreeGrid<Row>
          data={data}
          columns={columns}
          rowKey="id"
          height={300}
          features={[rowDragFeature({ keepHoverOverSource: true })]}
          onRowDrop={onRowDrop}
        />
      );
      startDrag(container, { x: 50, y: 55 });
      endDrag();
      expect(onRowDrop).toHaveBeenCalledTimes(1);
    });
  });

  it('autoScroll: steps the scroll parent by ceil(maxSpeed * depth / edge) per frame', () => {
    const frames: FrameRequestCallback[] = [];
    const raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    const caf = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const scrollHeight = jest
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testScroll ? 2000 : 0;
      });
    const clientHeight = jest
      .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testScroll ? 500 : 0;
      });
    const rect = jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return (
          this.dataset.testScroll
            ? { top: 100, bottom: 600, left: 0, right: 800, width: 800, height: 500, x: 0, y: 100 }
            : { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 }
        ) as DOMRect;
      });
    const { container } = render(
      <div data-test-scroll="1" style={{ overflowY: 'auto' }}>
        <RdsTreeGrid<Row>
          data={data}
          columns={columns}
          rowKey="id"
          height={300}
          features={[rowDragFeature({ autoScroll: { edgePx: 72, maxSpeedPx: 18 } })]}
        />
      </div>
    );
    const scroll = container.querySelector<HTMLElement>('[data-test-scroll]')!;
    // 36px into the bottom edge zone (bottom 600 − 72 = 528 → y 564): ceil(18 × 36/72) = 9.
    startDrag(container, { x: 50, y: 564 });
    const runFrame = () =>
      act(() => {
        const cb = frames.shift();
        cb?.(0);
      });
    // Skip frames queued before the auto-scroll loop (other effects), then step it.
    const before = scroll.scrollTop;
    for (let i = 0; i < 10 && scroll.scrollTop === before; i += 1) runFrame();
    expect(scroll.scrollTop).toBe(9);
    runFrame();
    expect(scroll.scrollTop).toBe(18);
    endDrag();
    raf.mockRestore();
    caf.mockRestore();
    scrollHeight.mockRestore();
    clientHeight.mockRestore();
    rect.mockRestore();
  });

  it('findVerticalScrollContainer: nearest scrollable ancestor, else the document scroller', () => {
    const outer = document.createElement('div');
    outer.style.overflowY = 'auto';
    const inner = document.createElement('div');
    outer.appendChild(inner);
    document.body.appendChild(outer);
    const sh = jest.spyOn(outer, 'scrollHeight', 'get').mockReturnValue(900);
    const ch = jest.spyOn(outer, 'clientHeight', 'get').mockReturnValue(300);
    expect(findVerticalScrollContainer(inner)).toBe(outer);
    sh.mockReturnValue(300);
    expect(findVerticalScrollContainer(inner)).toBe(document.scrollingElement);
    sh.mockRestore();
    ch.mockRestore();
    outer.remove();
  });

  it('rowDragFeature autoScroll defaults (72px edge, 18px/frame); off by default', () => {
    expect(rowDragFeature().autoScroll).toBeUndefined();
    expect(rowDragFeature({ autoScroll: {} }).autoScroll).toEqual({ edgePx: 72, maxSpeedPx: 18 });
    expect(rowDragFeature({ autoScroll: { maxSpeedPx: 10 } }).autoScroll).toEqual({
      edgePx: 72,
      maxSpeedPx: 10,
    });
  });
});
