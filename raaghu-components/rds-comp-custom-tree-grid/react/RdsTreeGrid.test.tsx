import { act, createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { RdsTreeGrid } from './RdsTreeGrid';
import type { GridColumn, RowKey } from '../core/types';
import type { TreeGridApi } from './types';
import { resizeFeature, rowDragFeature } from '../features';

interface Row {
  id: string;
  kpi: string;
  owner: string;
  subtasks?: Row[];
  hasMore?: boolean;
}

const data: Row[] = [
  {
    id: 'a',
    kpi: 'Revenue',
    owner: 'Ann',
    subtasks: [
      {
        id: 'a1',
        kpi: 'Revenue EU',
        owner: 'Ben',
        subtasks: [{ id: 'a1x', kpi: 'DE', owner: 'Cy' }],
      },
      { id: 'a2', kpi: 'Revenue US', owner: 'Di' },
    ],
  },
  { id: 'b', kpi: 'Safety', owner: 'Ed', subtasks: [{ id: 'b1', kpi: 'Incidents', owner: 'Flo' }] },
  { id: 'c', kpi: 'Quality', owner: 'Gus' },
];

const columns: GridColumn<Row>[] = [
  { field: 'kpi', headerText: 'KPI', width: 200 },
  { field: 'owner', headerText: 'Owner', width: 120 },
];

const shown = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-rtg-row]')).map(
    (el) => el.dataset.rtgRow
  );

const toggle = (kpi: string) => {
  const row = screen.getByText(kpi).closest<HTMLElement>('[data-rtg-row]')!;
  fireEvent.click(row.querySelector('.rtg__toggle')!);
};

const baseProps = { data, columns, rowKey: 'id' as const, childrenField: 'subtasks', height: 400 };

describe('RdsTreeGrid', () => {
  it('renders roots collapsed with tree ARIA', () => {
    render(<RdsTreeGrid {...baseProps} aria-label="KPIs" />);
    expect(screen.getByRole('treegrid', { name: 'KPIs' })).toBeInTheDocument();
    expect(screen.getByText('KPI')).toBeInTheDocument();
    expect(shown()).toEqual(['a', 'b', 'c']);
    const rowA = screen.getByText('Revenue').closest('[data-rtg-row]')!;
    expect(rowA).toHaveAttribute('aria-level', '1');
    expect(rowA).toHaveAttribute('aria-expanded', 'false');
  });

  it('uncontrolled: toggles rows and reports onRowExpanded / onExpandedKeysChange', () => {
    const onRowExpanded = jest.fn();
    const onExpandedKeysChange = jest.fn();
    render(
      <RdsTreeGrid
        {...baseProps}
        defaultExpandedKeys={['b']}
        onRowExpanded={onRowExpanded}
        onExpandedKeysChange={onExpandedKeysChange}
      />
    );
    expect(shown()).toEqual(['a', 'b', 'b1', 'c']);
    toggle('Revenue');
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'b1', 'c']);
    expect(onRowExpanded).toHaveBeenCalledWith(data[0], 'a');
    expect(onExpandedKeysChange).toHaveBeenLastCalledWith(['b', 'a']);
  });

  it('controlled: only expandedKeys decide what is open', () => {
    const onExpandedKeysChange = jest.fn();
    const { rerender } = render(
      <RdsTreeGrid
        {...baseProps}
        expandedKeys={['a']}
        onExpandedKeysChange={onExpandedKeysChange}
      />
    );
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);

    // A click asks the parent; nothing changes until the parent passes new keys.
    toggle('Safety');
    expect(onExpandedKeysChange).toHaveBeenLastCalledWith(['a', 'b']);
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);

    rerender(
      <RdsTreeGrid
        {...baseProps}
        expandedKeys={['a', 'a1', 'b']}
        onExpandedKeysChange={onExpandedKeysChange}
      />
    );
    expect(shown()).toEqual(['a', 'a1', 'a1x', 'a2', 'b', 'b1', 'c']);
  });

  it('controlled: keeps a key whose children arrive later', () => {
    const lazy: Row[] = [{ id: 'p', kpi: 'Parent', owner: 'X', hasMore: true }];
    const { rerender } = render(
      <RdsTreeGrid {...baseProps} data={lazy} hasChildrenField="hasMore" expandedKeys={['p']} />
    );
    expect(shown()).toEqual(['p']);
    const loaded: Row[] = [{ ...lazy[0], subtasks: [{ id: 'p1', kpi: 'Child', owner: 'Y' }] }];
    rerender(
      <RdsTreeGrid {...baseProps} data={loaded} hasChildrenField="hasMore" expandedKeys={['p']} />
    );
    expect(shown()).toEqual(['p', 'p1']);
  });

  it('controlled with state: works end to end and reports expandAll as keys', () => {
    const ref = createRef<TreeGridApi<Row>>();
    let last: RowKey[] = [];
    function Host() {
      const [keys, setKeys] = useState<RowKey[]>([]);
      return (
        <RdsTreeGrid
          {...baseProps}
          ref={ref}
          expandedKeys={keys}
          onExpandedKeysChange={(k) => {
            last = k;
            setKeys(k);
          }}
        />
      );
    }
    render(<Host />);
    toggle('Revenue');
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
    toggle('Revenue');
    expect(shown()).toEqual(['a', 'b', 'c']);

    act(() => ref.current!.expandAll());
    expect([...last].sort()).toEqual(['a', 'a1', 'b']);
    expect(shown()).toEqual(['a', 'a1', 'a1x', 'a2', 'b', 'b1', 'c']);

    act(() => ref.current!.collapseAll());
    expect(last).toEqual([]);
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('api: expandByKey composes several calls in one tick', () => {
    const ref = createRef<TreeGridApi<Row>>();
    const onExpandedKeysChange = jest.fn();
    render(<RdsTreeGrid {...baseProps} ref={ref} onExpandedKeysChange={onExpandedKeysChange} />);
    act(() => {
      ref.current!.expandByKey('a');
      ref.current!.expandByKey('a1');
    });
    expect(onExpandedKeysChange).toHaveBeenLastCalledWith(['a', 'a1']);
    expect(shown()).toEqual(['a', 'a1', 'a1x', 'a2', 'b', 'c']);
    expect(ref.current!.getCurrentViewRecords().map((r) => r.id)).toEqual(shown());
  });

  it('renders custom cells and row classes', () => {
    const custom: GridColumn<Row>[] = [
      {
        field: 'kpi',
        headerText: 'KPI',
        cell: ({ row }) => <b data-testid={`kpi-${row.id}`}>{row.kpi}!</b>,
      },
    ];
    render(
      <RdsTreeGrid
        {...baseProps}
        columns={custom}
        getRowClassName={({ row }) => (row.id === 'c' ? 'is-leaf-root' : undefined)}
      />
    );
    expect(screen.getByTestId('kpi-a')).toHaveTextContent('Revenue!');
    expect(screen.getByText('Quality!').closest('[data-rtg-row]')).toHaveClass('is-leaf-root');
  });

  it('externalScroll scrollX "parent": CSS-sticky header mode, no scroll-linked transform', () => {
    const { container } = render(
      <RdsTreeGrid {...baseProps} externalScroll={{ scrollX: 'parent', stickyTop: 12 }} />
    );
    const root = container.querySelector<HTMLElement>('.rtg')!;
    expect(root).toHaveClass('rtg--external-scroll', 'rtg--external-scroll-x-parent');
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(container.querySelector<HTMLElement>('.rtg__header')!.style.transform).toBe('');
  });

  it('marks the scroller while columns are scrolled horizontally', () => {
    const raf = jest
      .spyOn(window, 'requestAnimationFrame')
      // Run frames at once; id 0 = "no frame pending" (the callback already ran).
      .mockImplementation((cb: FrameRequestCallback) => {
        cb(0);
        return 0;
      });
    const { container } = render(<RdsTreeGrid {...baseProps} />);
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    expect(scroller).not.toHaveAttribute('data-rtg-scrolled-x');
    act(() => {
      scroller.scrollLeft = 40;
      scroller.dispatchEvent(new Event('scroll'));
    });
    expect(scroller).toHaveAttribute('data-rtg-scrolled-x');
    act(() => {
      scroller.scrollLeft = 0;
      scroller.dispatchEvent(new Event('scroll'));
    });
    expect(scroller).not.toHaveAttribute('data-rtg-scrolled-x');
    raf.mockRestore();
  });

  it('column resize: only the dragged handle is active; losing pointer capture ends the resize', () => {
    const { container } = render(<RdsTreeGrid {...baseProps} features={[resizeFeature()]} />);
    const root = container.querySelector<HTMLElement>('.rtg')!;
    const handles = Array.from(container.querySelectorAll<HTMLElement>('.rtg__resize-handle'));
    expect(handles.length).toBe(2);
    fireEvent.pointerDown(handles[0], { pointerId: 1, clientX: 200 });
    expect(root).toHaveClass('rtg--resizing');
    expect(handles[0]).toHaveAttribute('data-rtg-resize-active');
    expect(handles[1]).not.toHaveAttribute('data-rtg-resize-active');
    act(() => {
      handles[0].dispatchEvent(new Event('lostpointercapture'));
    });
    expect(root).not.toHaveClass('rtg--resizing');
    expect(handles[0]).not.toHaveAttribute('data-rtg-resize-active');
  });

  it('column resize: a full-height guide sits at the dragged column edge only while resizing', () => {
    const { container } = render(<RdsTreeGrid {...baseProps} features={[resizeFeature()]} />);
    const root = container.querySelector<HTMLElement>('.rtg')!;
    const handle = container.querySelector<HTMLElement>('.rtg__resize-handle')!;
    const rect = (left: number, width: number) =>
      ({
        left,
        right: left + width,
        width,
        top: 0,
        bottom: 40,
        height: 40,
        x: left,
        y: 0,
      }) as DOMRect;
    jest.spyOn(root, 'getBoundingClientRect').mockReturnValue(rect(100, 800));
    jest.spyOn(root, 'offsetWidth', 'get').mockReturnValue(800);
    jest.spyOn(handle, 'getBoundingClientRect').mockReturnValue(rect(292, 8));
    expect(root.querySelector('.rtg__resize-guide')).toBeNull();
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 296 });
    const guide = root.querySelector<HTMLElement>(':scope > .rtg__resize-guide');
    expect(guide).not.toBeNull();
    expect(guide).toHaveAttribute('aria-hidden', 'true');
    // Handle's right edge (300) relative to the root's left (100).
    expect(guide!.style.left).toBe('200px');
    act(() => {
      handle.dispatchEvent(new Event('pointerup'));
    });
    expect(root.querySelector('.rtg__resize-guide')).toBeNull();
  });

  it('fillWidth: stretches the columns to the scroller width; a function mode is read on measure', () => {
    const clientWidth = jest
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('rtg__scroller') ? 640 : 0;
      });
    const mode = jest.fn((): 'all' | 'center' => 'all');
    const { container } = render(<RdsTreeGrid {...baseProps} fillWidth={mode} />);
    const root = container.querySelector<HTMLElement>('.rtg')!;
    expect(mode).toHaveBeenCalled();
    // KPI 200 + Owner 120 = 320 → ×2 to fill 640.
    expect(root.style.getPropertyValue('--rtg-w-total')).toBe('640px');
    expect(root.style.getPropertyValue('--rtg-cw-0')).toBe('400px');
    clientWidth.mockRestore();
  });

  it('tooltip: grid-owned tooltip from the content callback; no native header titles', () => {
    const content = jest.fn((ctx: { kind: string; field: string; row?: Row }) =>
      ctx.kind === 'header' ? `H:${ctx.field}` : ctx.row ? `C:${ctx.row.kpi}` : null
    );
    const { container } = render(<RdsTreeGrid {...baseProps} tooltip={{ content }} />);
    const header = container.querySelector<HTMLElement>('.rtg__header-cell[data-field="kpi"]')!;
    expect(header).not.toHaveAttribute('title');
    fireEvent.pointerMove(header);
    expect(screen.getByRole('tooltip')).toHaveTextContent('H:kpi');
    const cell = screen.getByText('Safety').closest<HTMLElement>('[role="gridcell"]')!;
    fireEvent.pointerMove(cell);
    expect(screen.getByRole('tooltip')).toHaveTextContent('C:Safety');
    expect(content).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: 'cell', field: 'kpi', rowKey: 'b', truncated: false })
    );
    fireEvent.pointerLeave(container.querySelector('.rtg')!);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('column overflow: marks the cells (per row) whose content may draw over the next cells', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'kpi', headerText: 'KPI', width: 200, overflow: ({ row }) => row.id === 'c' },
      { field: 'owner', headerText: 'Owner', width: 120 },
    ];
    render(<RdsTreeGrid {...baseProps} columns={cols} />);
    const cellOf = (text: string) => screen.getByText(text).closest('[role="gridcell"]');
    expect(cellOf('Quality')).toHaveClass('rtg__cell--overflow');
    expect(cellOf('Revenue')).not.toHaveClass('rtg__cell--overflow');
    expect(cellOf('Gus')).not.toHaveClass('rtg__cell--overflow');
  });

  it('horizontalScrollbar: renders into the given container and drives the horizontal scroll', () => {
    const slot = document.createElement('div');
    document.body.appendChild(slot);
    const { container } = render(
      <RdsTreeGrid
        {...baseProps}
        externalScroll
        horizontalScrollbar={{ container: () => slot, className: 'host-rail' }}
      />
    );
    const bar = slot.querySelector<HTMLElement>('.rtg__hscrollbar')!;
    expect(bar).toHaveClass('rtg__hscrollbar--portal', 'host-rail');
    // jsdom has no layout: nothing overflows, so the bar reports empty.
    expect(bar).toHaveClass('rtg__hscrollbar--empty');
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 1000 });
    Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 400 });
    act(() => {
      bar.scrollLeft = 120;
      bar.dispatchEvent(new Event('scroll'));
    });
    expect(scroller.scrollLeft).toBe(120);
    // The grid's scroll event for that write (its echo) must not pull the bar back while the
    // user keeps dragging it further.
    act(() => {
      bar.scrollLeft = 180;
      scroller.dispatchEvent(new Event('scroll'));
    });
    expect(bar.scrollLeft).toBe(180);
    // A grid scroll the bar did not cause (wheel, keyboard) moves the bar.
    act(() => {
      scroller.scrollLeft = 60;
      scroller.dispatchEvent(new Event('scroll'));
    });
    expect(bar.scrollLeft).toBe(60);
    slot.remove();
  });

  it('rowDragFeature handleIcon / canDragRow: custom icon; no handle on rows that cannot drag', () => {
    render(
      <RdsTreeGrid
        {...baseProps}
        features={[
          rowDragFeature({
            handleIcon: <i data-testid="icon" />,
            canDragRow: (row) => (row as Row).id !== 'b',
          }),
        ]}
      />
    );
    const handleOf = (text: string) =>
      screen.getByText(text).closest('[data-rtg-row]')!.querySelector('[data-rtg-drag-handle]');
    expect(handleOf('Revenue')).not.toBeNull();
    expect(handleOf('Revenue')!.querySelector('[data-testid="icon"]')).not.toBeNull();
    expect(handleOf('Safety')).toBeNull();
    expect(handleOf('Quality')).not.toBeNull();
  });

  it('without tooltip, header cells keep their native title', () => {
    const { container } = render(<RdsTreeGrid {...baseProps} />);
    expect(container.querySelector('.rtg__header-cell[data-field="kpi"]')).toHaveAttribute(
      'title',
      'KPI'
    );
  });

  it('externalScroll true keeps the grid-owned horizontal scroll', () => {
    const { container } = render(<RdsTreeGrid {...baseProps} externalScroll />);
    const root = container.querySelector<HTMLElement>('.rtg')!;
    expect(root).toHaveClass('rtg--external-scroll');
    expect(root).not.toHaveClass('rtg--external-scroll-x-parent');
  });
});
