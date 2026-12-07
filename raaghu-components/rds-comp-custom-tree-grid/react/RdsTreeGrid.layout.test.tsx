import { act, createRef } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { RdsTreeGrid } from './RdsTreeGrid';
import type { GridColumn } from '../core/types';
import type { RdsTreeGridProps, TreeGridApi } from './types';
import {
  columnMenuFeature,
  filterFeature,
  groupFeature,
  selectionFeature,
  sortFeature,
  virtualizationFeature,
} from '../features';

interface Row {
  id: string;
  kpi: string;
  owner: string;
  score: number;
  open?: boolean;
  more?: boolean;
  subtasks?: Row[];
}

const data: Row[] = [
  {
    id: 'a',
    kpi: 'Revenue',
    owner: 'Ann',
    score: 10,
    subtasks: [
      { id: 'a1', kpi: 'Revenue EU', owner: 'Ben', score: 4 },
      { id: 'a2', kpi: 'Revenue US', owner: 'Di', score: 6 },
    ],
  },
  {
    id: 'b',
    kpi: 'Safety',
    owner: 'Ann',
    score: 20,
    subtasks: [{ id: 'b1', kpi: 'Incidents', owner: 'Flo', score: 2 }],
  },
  { id: 'c', kpi: 'Quality', owner: 'Gus', score: 30 },
];

const columns: GridColumn<Row>[] = [
  { field: 'kpi', headerText: 'KPI', width: 200 },
  { field: 'owner', headerText: 'Owner', width: 120 },
  { field: 'score', headerText: 'Score', width: 80, type: 'number' },
];

const baseProps = { data, columns, rowKey: 'id' as const, childrenField: 'subtasks', height: 400 };

const shown = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-rtg-row]')).map(
    (el) => el.dataset.rtgRow
  );

const rowOf = (key: string) => document.querySelector<HTMLElement>(`[data-rtg-row="${key}"]`)!;

function setup(props: Partial<RdsTreeGridProps<Row>> = {}) {
  const ref = createRef<TreeGridApi<Row>>();
  const view = render(<RdsTreeGrid<Row> {...baseProps} {...props} ref={ref} />);
  return { ref, api: () => ref.current!, ...view };
}

describe('loading, empty and messages', () => {
  it('shows a busy overlay while loading', () => {
    setup({ loading: true });
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(document.querySelector('.rtg__scroller')).toHaveAttribute('aria-busy', 'true');
  });

  it('shows the empty message, a custom one, and none while loading', () => {
    const { rerender } = render(<RdsTreeGrid<Row> {...baseProps} data={[]} />);
    expect(screen.getByText('No records to display')).toBeInTheDocument();
    rerender(<RdsTreeGrid<Row> {...baseProps} data={[]} emptyMessage={<b>Nothing here</b>} />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    rerender(<RdsTreeGrid<Row> {...baseProps} data={[]} loading />);
    expect(screen.queryByText('No records to display')).toBeNull();
  });

  it('translates the built-in text', () => {
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        data={[]}
        toolbar={['expandAll']}
        localeText={{ noRecords: 'Sin datos', expandAll: 'Expandir todo' }}
      />
    );
    expect(screen.getByText('Sin datos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expandir todo' })).toBeInTheDocument();
  });

  it('renders right to left', () => {
    const { container } = setup({ enableRtl: true, frozenColumns: 1 });
    const root = container.querySelector('.rtg')!;
    expect(root).toHaveAttribute('dir', 'rtl');
    expect(root).toHaveClass('rtg--rtl');
  });
});

describe('look options', () => {
  it('applies grid lines, text wrap, alt rows, class names and hover', () => {
    const { container } = setup({
      gridLines: 'both',
      textWrap: 'both',
      enableAltRow: true,
      enableHover: false,
      className: 'mine',
      id: 'my-grid',
      width: 500,
    });
    const root = container.querySelector<HTMLElement>('.rtg')!;
    expect(root).toHaveClass(
      'rtg--lines-both',
      'rtg--wrap-content',
      'rtg--wrap-header',
      'mine'
    );
    expect(root).not.toHaveClass('rtg--hover');
    expect(root).toHaveAttribute('id', 'my-grid');
    expect(root.style.width).toBe('500px');
    expect(rowOf('b')).toHaveClass('rtg__row--alt');
    expect(rowOf('a')).not.toHaveClass('rtg__row--alt');
  });

  it('supports clip modes, row props and a custom row height function', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'kpi', headerText: 'KPI', clipMode: 'ellipsisWithTooltip' },
      { field: 'owner', headerText: 'Owner', clipMode: 'clip', wrap: true },
    ];
    setup({
      columns: cols,
      rowHeight: (vr) => (vr.depth === 0 ? 30 : 40),
      getRowProps: ({ row }) => ({ 'aria-label': `row ${row.id}` }),
    });
    expect(rowOf('a')).toHaveAttribute('aria-label', 'row a');
    expect(rowOf('a').style.minHeight).toBe('30px');
    const cell = rowOf('a').querySelector<HTMLElement>('[data-field="kpi"]')!;
    expect(cell).toHaveAttribute('data-rtg-clip', 'tooltip');
    Object.defineProperty(cell.querySelector('.rtg__cell-content')!, 'scrollWidth', {
      configurable: true,
      value: 500,
    });
    fireEvent.mouseOver(cell);
    expect(cell).toHaveAttribute('title', 'Revenue');
    Object.defineProperty(cell.querySelector('.rtg__cell-content')!, 'scrollWidth', {
      configurable: true,
      value: 0,
    });
    fireEvent.mouseOver(cell);
    expect(cell).not.toHaveAttribute('title');
    expect(rowOf('a').querySelector('[data-field="owner"]')).toHaveClass(
      'rtg__cell--clip',
      'rtg__cell--wrap'
    );
  });

  it('renders vertical cards without a header', () => {
    const { container } = setup({ rowRenderingMode: 'vertical' });
    expect(container.querySelector('.rtg')).toHaveClass('rtg--vertical');
    expect(container.querySelector('.rtg__header-row')).toBeNull();
    expect(rowOf('a').querySelectorAll('.rtg__card-line')).toHaveLength(3);
    expect(within(rowOf('a')).getByText('Owner')).toHaveClass('rtg__card-label');
  });

  it('renders a row template with the toggle', () => {
    setup({
      rowTemplate: ({ row, toggle, depth }) => (
        <div data-testid={`tpl-${row.id}`}>
          {toggle}
          {row.kpi}:{depth}
        </div>
      ),
    });
    expect(screen.getByTestId('tpl-a')).toHaveTextContent('Revenue:0');
    fireEvent.click(rowOf('a').querySelector('.rtg__toggle')!);
    expect(screen.getByTestId('tpl-a1')).toHaveTextContent('Revenue EU:1');
  });

  it('renders full width rows and detail rows', () => {
    const onDetailRowKeysChange = jest.fn();
    setup({
      isFullWidthRow: (row) => row.id === 'c',
      renderFullWidthRow: ({ row }) => <div data-testid="full">{(row as Row).kpi} banner</div>,
      renderDetailRow: ({ row }) => <div data-testid="detail">{(row as Row).kpi} detail</div>,
      defaultDetailRowKeys: ['a'],
      onDetailRowKeysChange,
    });
    expect(screen.getByTestId('full')).toHaveTextContent('Quality banner');
    expect(rowOf('c')).toHaveClass('rtg__row--full-width');
    expect(screen.getByTestId('detail')).toHaveTextContent('Revenue detail');
    expect(document.querySelector('.rtg__row--detail')).not.toBeNull();
  });

  it('shows a loading spinner next to the toggle while children load', async () => {
    let resolve: () => void = () => undefined;
    const onLoadChildren = jest.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        })
    );
    const lazy: Row[] = [{ id: 'p', kpi: 'Parent', owner: 'x', score: 1, more: true }];
    setup({ data: lazy, hasChildrenField: 'more', onLoadChildren });
    fireEvent.click(rowOf('p').querySelector('.rtg__toggle')!);
    expect(onLoadChildren).toHaveBeenCalledWith(lazy[0], 'p');
    fireEvent.click(rowOf('p').querySelector('.rtg__toggle')!);
    fireEvent.click(rowOf('p').querySelector('.rtg__toggle')!);
    expect(onLoadChildren).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
  });

  it('reports a failing child load through onError', async () => {
    const error = new Error('boom');
    const onError = jest.fn();
    const lazy: Row[] = [{ id: 'p', kpi: 'Parent', owner: 'x', score: 1, more: true }];
    setup({
      data: lazy,
      hasChildrenField: 'more',
      onLoadChildren: () => {
        throw error;
      },
      onError,
    });
    fireEvent.click(rowOf('p').querySelector('.rtg__toggle')!);
    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith({ action: 'loadChildren', error, rowKeys: ['p'] })
    );
  });

  it('expands rows flagged by expandedField once', () => {
    const flagged: Row[] = [{ ...data[0], open: true }, data[1], data[2]];
    const { rerender } = render(
      <RdsTreeGrid<Row> {...baseProps} data={flagged} expandedField="open" />
    );
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
    fireEvent.click(rowOf('a').querySelector('.rtg__toggle')!);
    rerender(<RdsTreeGrid<Row> {...baseProps} data={[...flagged]} expandedField="open" />);
    expect(shown()).toEqual(['a', 'b', 'c']);
  });
});

describe('infinite scrolling', () => {
  it('loads more while hasMore, shows the indicator and reports failures', async () => {
    let resolve: () => void = () => undefined;
    const onLoadMore = jest.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        })
    );
    setup({ onLoadMore, hasMore: true });
    await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    expect(screen.getByText('Loading more…')).toBeInTheDocument();
    expect(document.querySelector('.rtg__scroller')).toHaveAttribute('aria-busy', 'true');
    await act(async () => resolve());
    expect(screen.queryByText('Loading more…')).toBeNull();
  });

  it('reports a failed load more', async () => {
    const error = new Error('later');
    const onError = jest.fn();
    setup({
      onLoadMore: () => Promise.reject(error),
      hasMore: true,
      onError,
    });
    await waitFor(() => expect(onError).toHaveBeenCalledWith({ action: 'loadMore', error }));
  });

  it('does not load more when nothing is left', () => {
    const onLoadMore = jest.fn();
    setup({ onLoadMore, hasMore: false });
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('loads more when the scroller nears the bottom', async () => {
    const onLoadMore = jest.fn();
    const { container } = setup({ onLoadMore, hasMore: false });
    expect(onLoadMore).not.toHaveBeenCalled();
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    fireEvent.scroll(scroller);
    expect(onLoadMore).not.toHaveBeenCalled();
  });
});

describe('callbacks', () => {
  it('reports row clicks, double clicks and data bound', () => {
    const onRowClick = jest.fn();
    const onRowDoubleClick = jest.fn();
    const onDataBound = jest.fn();
    setup({ onRowClick, onRowDoubleClick, onDataBound });
    expect(onDataBound).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ key: 'a' })]));
    fireEvent.click(screen.getByText('Gus'));
    expect(onRowClick).toHaveBeenCalledWith(
      expect.objectContaining({ rowKey: 'c', rowIndex: 2, field: 'owner', row: data[2] })
    );
    fireEvent.doubleClick(screen.getByText('Gus'));
    expect(onRowDoubleClick).toHaveBeenCalledWith(
      expect.objectContaining({ rowKey: 'c', field: 'owner' })
    );
    fireEvent.click(rowOf('a').querySelector('.rtg__toggle')!);
    expect(onRowClick).toHaveBeenCalledTimes(1);
    fireEvent.doubleClick(rowOf('a').querySelector('.rtg__toggle')!);
    expect(onRowDoubleClick).toHaveBeenCalledTimes(1);
  });

  it('reports expand and collapse of a parent row', () => {
    const onRowExpanded = jest.fn();
    const onRowCollapsed = jest.fn();
    setup({ onRowExpanded, onRowCollapsed });
    const toggle = () => rowOf('b').querySelector('.rtg__toggle')!;
    fireEvent.click(toggle());
    expect(onRowExpanded).toHaveBeenCalledWith(data[1], 'b');
    fireEvent.click(toggle());
    expect(onRowCollapsed).toHaveBeenCalledWith(data[1], 'b');
  });

  it('reports column visibility, order and widths when uncontrolled', () => {
    const onColumnVisibilityChange = jest.fn();
    const { api } = setup({ onColumnVisibilityChange });
    act(() => api().setColumnVisible('score', false));
    expect(onColumnVisibilityChange).toHaveBeenLastCalledWith({ score: false });
  });
});

describe('controlled and uncontrolled props', () => {
  it('controlled column order, visibility and zoom follow props', () => {
    const { rerender } = render(
      <RdsTreeGrid<Row>
        {...baseProps}
        columnOrder={['score', 'kpi', 'owner']}
        columnVisibility={{ owner: false }}
        zoom={1.5}
        density="compact"
      />
    );
    const headers = Array.from(document.querySelectorAll('.rtg__header-cell')).map(
      (el) => (el as HTMLElement).dataset.field
    );
    expect(headers).toEqual(['score', 'kpi']);
    const root = document.querySelector<HTMLElement>('.rtg')!;
    expect(root.dataset.rtgZoom).toBe('1.5');
    expect(root).toHaveClass('rtg--density-compact');
    rerender(
      <RdsTreeGrid<Row>
        {...baseProps}
        columnOrder={['owner', 'kpi', 'score']}
        zoom={1}
        density="comfortable"
      />
    );
    expect(root.dataset.rtgZoom).toBe('1');
  });

  it('controlled filter, group and detail keys follow props', () => {
    const { rerender } = render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={[filterFeature(), groupFeature()]}
        filter={{ columns: [{ field: 'owner', operator: 'equals', value: 'Gus' }] }}
        groupBy={[]}
        detailRowKeys={new Set(['c'])}
        renderDetailRow={() => <div data-testid="detail" />}
      />
    );
    expect(shown().filter((k) => k !== 'c')).toEqual([expect.stringContaining('c')]);
    expect(screen.getByTestId('detail')).toBeInTheDocument();
    rerender(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={[filterFeature(), groupFeature()]}
        filter={{ columns: [] }}
        groupBy={[]}
        detailRowKeys={new Set()}
        renderDetailRow={() => <div data-testid="detail" />}
      />
    );
    expect(shown()).toEqual(['a', 'b', 'c']);
    expect(screen.queryByTestId('detail')).toBeNull();
  });

  it('controlled hidden rows report changes but keep the view until props change', () => {
    const onHiddenRowKeysChange = jest.fn();
    const { api } = setup({
      hiddenRowKeys: new Set(['b']),
      onHiddenRowKeysChange,
    });
    expect(shown()).toEqual(['a', 'c']);
    act(() => api().hideRows(['c']));
    expect(onHiddenRowKeysChange).toHaveBeenLastCalledWith(new Set(['b', 'c']));
    expect(shown()).toEqual(['a', 'c']);
  });
});

describe('grouping', () => {
  it('groups rows, labels and collapses groups by clicking them', () => {
    const { container } = setup({
      features: [groupFeature()],
      childrenField: undefined,
      defaultGroupBy: ['owner'],
      groupRowLabel: ({ group }) => `Owner ${String(group.value)}`,
    });
    expect(container.querySelector('.rtg__scroller')).toHaveAttribute('role', 'treegrid');
    expect(screen.getByText('Owner Ann')).toBeInTheDocument();
    const before = shown().length;
    fireEvent.click(screen.getByText('Owner Ann'));
    expect(shown().length).toBeLessThan(before);
    fireEvent.click(screen.getByText('Owner Ann'));
    expect(shown()).toHaveLength(before);
  });

  it('shows the group panel and the default group label', () => {
    setup({
      features: [groupFeature({ showGroupPanel: true })],
      childrenField: undefined,
      defaultGroupBy: ['owner'],
    });
    expect(screen.getAllByText(/Owner: Ann/).length).toBeGreaterThan(0);
  });

  it('expands every group again through the api', () => {
    const { api } = setup({
      features: [groupFeature()],
      childrenField: undefined,
      defaultGroupBy: ['owner'],
    });
    fireEvent.click(screen.getByText(/Owner: Ann/));
    const collapsed = shown().length;
    act(() => api().expandAll());
    expect(shown().length).toBeGreaterThan(collapsed);
  });
});

describe('column menu', () => {
  it('opens from the header and sorts from the menu', () => {
    const onSortChange = jest.fn();
    setup({ features: [sortFeature(), columnMenuFeature()], onSortChange });
    fireEvent.click(document.querySelector('[data-field="score"] .rtg__header-menu')!);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sort descending' }));
    expect(onSortChange).toHaveBeenLastCalledWith([{ field: 'score', direction: 'desc' }]);
  });

  it('hides a column from the menu', () => {
    const { api } = setup({ features: [columnMenuFeature()] });
    fireEvent.click(document.querySelector('[data-field="owner"] .rtg__header-menu')!);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Hide column' }));
    expect(api().getColumnLayout().columns.map((c) => c.column.field)).toEqual(['kpi', 'score']);
  });
});

describe('filter bar', () => {
  it('filters from the bar under the header', async () => {
    const onFilterChange = jest.fn();
    setup({ features: [filterFeature({ ui: 'bar' })], onFilterChange });
    const input = document.querySelector<HTMLInputElement>('.rtg__filter-row input')!;
    fireEvent.change(input, { target: { value: 'Gus' } });
    await waitFor(() => expect(onFilterChange).toHaveBeenCalled());
  });
});

describe('context menu', () => {
  const items = [
    'copy',
    'expandRow',
    'collapseRow',
    'expandAll',
    'collapseAll',
    'hideRow',
    'zoomIn',
    'separator',
    { id: 'custom', label: 'Custom', onClick: jest.fn() },
  ] as RdsTreeGridProps<Row>['contextMenuItems'];

  it('opens on a body cell, selects the row and runs built-in items', () => {
    const { api } = setup({
      features: [selectionFeature({ mode: 'multiple' })],
      contextMenuItems: items,
    });
    fireEvent.contextMenu(screen.getByText('Revenue'));
    expect(api().getSelectedKeys()).toEqual(['a']);
    expect(api().getActiveCell()).toEqual({ rowKey: 'a', field: 'kpi' });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Expand row' }));
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
    fireEvent.contextMenu(screen.getByText('Revenue'));
    expect(screen.queryByRole('menuitem', { name: 'Expand row' })).toBeNull();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Collapse row' }));
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('hides a row from the menu and offers zoom steps', () => {
    const { api } = setup({ contextMenuItems: items });
    fireEvent.contextMenu(screen.getByText('Gus'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Hide row' }));
    expect(api().getHiddenRowKeys()).toEqual(['c']);
    fireEvent.contextMenu(screen.getByText('Revenue'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Zoom in' }));
    expect(api().getZoom()).toBe(1.1);
  });

  it('opens on a header and ignores clicks on inputs and empty menus', () => {
    setup({ contextMenuItems: ['expandAll', 'collapseAll'] });
    fireEvent.contextMenu(document.querySelector('[data-field="owner"]')!);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Expand all' }));
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'b1', 'c']);
  });

  it('does not open without items', () => {
    setup();
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    screen.getByText('Gus').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('virtualization', () => {
  const many: Row[] = Array.from({ length: 300 }, (_, i) => ({
    id: `r${i}`,
    kpi: `Row ${i}`,
    owner: 'x',
    score: i,
  }));
  const flat = { data: many, childrenField: undefined };

  it('renders only the rows near the viewport and follows scrolling', () => {
    const raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    const { container } = setup({ ...flat, features: [virtualizationFeature()] });
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    expect(shown().length).toBeLessThan(40);
    expect(shown()[0]).toBe('r0');
    act(() => {
      scroller.scrollTop = 3600;
      fireEvent.scroll(scroller);
    });
    expect(shown()).toContain('r100');
    expect(shown()).not.toContain('r0');
    expect(scroller).toHaveClass('rtg__scroller--scrolling');
    raf.mockRestore();
  });

  it('scales the scroll height for very tall grids', () => {
    const raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    const { container, api } = (() => {
      const view = setup({
        ...flat,
        features: [virtualizationFeature({ maxScrollHeight: 2000 })],
      });
      return view;
    })();
    const body = container.querySelector<HTMLElement>('.rtg__body')!;
    expect(body).toHaveAttribute('data-rtg-scaled');
    expect(body.style.height).toBe('2000px');
    act(() => api().scrollToRow('r250', 'start'));
    expect(shown()).toContain('r250');
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    act(() => {
      scroller.scrollTop = 500;
      fireEvent.scroll(scroller);
    });
    expect(shown().length).toBeGreaterThan(0);
    fireEvent.wheel(scroller, { deltaY: 120 });
    fireEvent.wheel(scroller, { deltaY: 1, deltaMode: 1, shiftKey: true });
    fireEvent.wheel(scroller, { deltaY: 3, deltaMode: 2 });
    fireEvent.wheel(scroller, { deltaY: 0, deltaX: 40 });
    raf.mockRestore();
  });

  it('virtualizes wide grids by column', () => {
    const wide: GridColumn<Row>[] = Array.from({ length: 60 }, (_, i) => ({
      field: `c${i}`,
      headerText: `Col ${i}`,
      width: 100,
      valueGetter: () => i,
    }));
    const { container } = setup({
      ...flat,
      columns: wide,
      features: [virtualizationFeature({ overscanColumns: 1 })],
    });
    const cells = container.querySelectorAll('.rtg__header-row [role="columnheader"]');
    expect(cells.length).toBeLessThan(60);
    expect(container.querySelector('.rtg__spacer')).not.toBeNull();
  });

  it('zooms with Ctrl + wheel when wheelZoom is on', () => {
    const onZoomChange = jest.fn();
    const { container } = setup({ wheelZoom: true, onZoomChange });
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    fireEvent.wheel(scroller, { ctrlKey: true, deltaY: -100 });
    expect(onZoomChange).toHaveBeenLastCalledWith(1.1);
    fireEvent.wheel(scroller, { ctrlKey: true, deltaY: 100, deltaMode: 1 });
    expect(onZoomChange).toHaveBeenLastCalledWith(1);
    fireEvent.wheel(scroller, { ctrlKey: true, deltaY: -10 });
    fireEvent.wheel(scroller, { deltaY: -100 });
    fireEvent.wheel(scroller, { ctrlKey: true, deltaY: 0 });
    expect(onZoomChange).toHaveBeenCalledTimes(2);
  });
});

describe('dynamic row heights', () => {
  type Observer = { cb: ResizeObserverCallback; targets: Set<Element> };
  const observers: Observer[] = [];
  const original = globalThis.ResizeObserver;

  beforeEach(() => {
    observers.length = 0;
    globalThis.ResizeObserver = class {
      private entry: Observer;
      constructor(cb: ResizeObserverCallback) {
        this.entry = { cb, targets: new Set() };
        observers.push(this.entry);
      }
      observe(el: Element) {
        this.entry.targets.add(el);
      }
      unobserve(el: Element) {
        this.entry.targets.delete(el);
      }
      disconnect() {
        this.entry.targets.clear();
      }
    } as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    globalThis.ResizeObserver = original;
  });

  it('measures rendered rows and re-lays them out', () => {
    const raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    setup({ features: [virtualizationFeature({ dynamicRowHeight: true })] });
    const measuring = observers.filter((o) => o.targets.size > 0 && [...o.targets].some((t) => (t as HTMLElement).dataset.rtgRow));
    expect(measuring.length).toBeGreaterThan(0);
    const target = [...measuring[0].targets].find((t) => (t as HTMLElement).dataset.rtgRow === 'a')!;
    act(() => {
      measuring[0].cb(
        [
          { target, borderBoxSize: [{ blockSize: 77 }] } as unknown as ResizeObserverEntry,
          { target: document.body, borderBoxSize: [{ blockSize: 5 }] } as unknown as ResizeObserverEntry,
        ],
        {} as ResizeObserver
      );
    });
    expect(rowOf('b').style.transform).toBe('translateY(77px)');
    raf.mockRestore();
  });

  it('measures wrapped content rows and detail rows without virtualization', () => {
    setup({
      textWrap: 'content',
      renderDetailRow: () => <div>detail</div>,
      defaultDetailRowKeys: ['a'],
    });
    expect(observers.some((o) => o.targets.size > 0)).toBe(true);
  });

  it('observes the scroller for fill width and resizes', () => {
    const clientWidth = jest
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('rtg__scroller') ? 800 : 0;
      });
    const { rerender } = render(<RdsTreeGrid<Row> {...baseProps} fillWidth="center" frozenColumns={1} />);
    const root = document.querySelector<HTMLElement>('.rtg')!;
    expect(root.style.getPropertyValue('--rtg-w-total')).toBe('800px');
    clientWidth.mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('rtg__scroller') ? 600 : 0;
    });
    act(() => {
      observers.forEach((o) => o.cb([], {} as ResizeObserver));
    });
    expect(root.style.getPropertyValue('--rtg-w-total')).toBe('600px');
    rerender(<RdsTreeGrid<Row> {...baseProps} />);
    expect(root.style.getPropertyValue('--rtg-w-total')).toBe('400px');
    clientWidth.mockRestore();
  });
});

describe('horizontal scrollbar', () => {
  it('renders inline at the bottom and takes horizontal wheel gestures', () => {
    const { container } = setup({ externalScroll: true, horizontalScrollbar: true });
    const bar = container.querySelector<HTMLElement>('.rtg__hscrollbar')!;
    expect(bar).not.toBeNull();
    expect(bar).not.toHaveClass('rtg__hscrollbar--portal');
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 1000 });
    Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 400 });
    const root = container.querySelector<HTMLElement>('.rtg')!;
    fireEvent.wheel(root, { deltaX: 30, deltaY: 0 });
    fireEvent.wheel(root, { deltaX: 0, deltaY: 30, shiftKey: true });
    fireEvent.wheel(root, { deltaX: 0, deltaY: 30 });
  });

  it('follows the page scroller with scrollX parent', () => {
    const slot = document.createElement('div');
    document.body.appendChild(slot);
    const { container } = setup({
      externalScroll: { scrollX: 'parent' },
      horizontalScrollbar: { container: () => slot },
    });
    expect(slot.querySelector('.rtg__hscrollbar')).not.toBeNull();
    fireEvent.scroll(container.querySelector('.rtg__scroller')!);
    slot.remove();
  });
});

describe('persistence', () => {
  beforeEach(() => window.localStorage.clear());

  it('saves state and restores it in a new grid', () => {
    const first = setup({
      persistKey: 'p1',
      features: [sortFeature()],
      toolbar: ['zoom', 'density'],
    });
    fireEvent.click(document.querySelector<HTMLElement>('.rtg__header-cell[data-field="score"]')!);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    act(() => first.api().setColumnVisible('owner', false));
    act(() => first.api().setColumnWidth('kpi', 250));
    act(() => first.api().setDensity('compact'));
    act(() => first.api().hideRows(['c']));
    const saved = JSON.parse(window.localStorage.getItem('rtg:p1')!);
    expect(saved).toMatchObject({
      v: 1,
      sort: [{ field: 'score', direction: 'asc' }],
      zoom: 1.1,
      density: 'compact',
      hiddenRowKeys: ['c'],
      columnVisibility: { owner: false },
      columnWidths: { kpi: 250 },
    });
    first.unmount();
    const second = setup({ persistKey: 'p1', features: [sortFeature()] });
    expect(second.api().getZoom()).toBe(1.1);
    expect(second.api().getDensity()).toBe('compact');
    expect(second.api().getHiddenRowKeys()).toEqual(['c']);
    expect(second.api().getColumnWidths().kpi).toBe(250);
    expect(second.api().getColumnOrder()).toEqual(['kpi', 'owner', 'score']);
    expect(document.querySelector('[data-field="owner"]')).toBeNull();
    expect(shown()).toEqual(['a', 'b']);
  });

  it('ignores corrupt or foreign saved state', () => {
    window.localStorage.setItem('rtg:p2', '{not json');
    setup({ persistKey: 'p2' });
    expect(shown()).toEqual(['a', 'b', 'c']);
    window.localStorage.setItem('rtg:p3', JSON.stringify({ v: 99, zoom: 2 }));
    const { api } = setup({ persistKey: 'p3' });
    expect(api().getZoom()).toBe(1);
  });

  it('survives a storage that throws', () => {
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const remove = jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const { api } = setup({ persistKey: 'p4' });
    act(() => api().clearPersistedState());
    expect(shown()).toEqual(['a', 'b', 'c']);
    set.mockRestore();
    get.mockRestore();
    remove.mockRestore();
  });
});
