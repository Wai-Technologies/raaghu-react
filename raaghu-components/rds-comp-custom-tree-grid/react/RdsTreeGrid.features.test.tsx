import { act, createRef } from 'react';
import { createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import { RdsTreeGrid } from './RdsTreeGrid';
import { TreeLines } from './TreeLines';
import { COLUMN_DRAG_MIME } from './menus/dnd';
import type { GridColumn } from '../core/types';
import type { RdsTreeGridProps, TreeGridApi } from './types';
import {
  columnReorderFeature,
  footerFeature,
  pagingFeature,
  resizeFeature,
  rowDragFeature,
  selectionFeature,
  sortFeature,
} from '../features';

interface Row {
  id: string;
  kpi: string;
  owner: string;
  score: number;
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
    owner: 'Ed',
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

const header = (field: string) =>
  document.querySelector<HTMLElement>(`.rtg__header-cell[data-field="${field}"]`)!;

const rowOf = (key: string) => document.querySelector<HTMLElement>(`[data-rtg-row="${key}"]`)!;

function setup(props: Partial<RdsTreeGridProps<Row>> = {}) {
  const ref = createRef<TreeGridApi<Row>>();
  const view = render(<RdsTreeGrid<Row> {...baseProps} {...props} ref={ref} />);
  return { ref, api: () => ref.current!, ...view };
}

describe('sorting by header click', () => {
  const features = [sortFeature()];

  it('cycles ascending, descending and none, and reports each change', () => {
    const onSortChange = jest.fn();
    setup({ features, onSortChange });
    fireEvent.click(header('score'));
    expect(shown()).toEqual(['a', 'b', 'c']);
    expect(header('score')).toHaveAttribute('aria-sort', 'ascending');
    expect(onSortChange).toHaveBeenLastCalledWith([{ field: 'score', direction: 'asc' }]);
    fireEvent.click(header('score'));
    expect(shown()).toEqual(['c', 'b', 'a']);
    expect(header('score')).toHaveAttribute('aria-sort', 'descending');
    fireEvent.click(header('score'));
    expect(shown()).toEqual(['a', 'b', 'c']);
    expect(onSortChange).toHaveBeenLastCalledWith([]);
    expect(header('score')).not.toHaveAttribute('aria-sort');
  });

  it('sorts several columns with Ctrl and removes one with Shift', () => {
    const onSortChange = jest.fn();
    setup({ features, onSortChange });
    fireEvent.click(header('kpi'));
    fireEvent.click(header('owner'), { ctrlKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([
      { field: 'kpi', direction: 'asc' },
      { field: 'owner', direction: 'asc' },
    ]);
    expect(document.querySelectorAll('.rtg__sort-index')).toHaveLength(2);
    fireEvent.click(header('owner'), { ctrlKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([
      { field: 'kpi', direction: 'asc' },
      { field: 'owner', direction: 'desc' },
    ]);
    fireEvent.click(header('owner'), { ctrlKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([{ field: 'kpi', direction: 'asc' }]);
    fireEvent.click(header('kpi'), { shiftKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([]);
  });

  it('single sort replaces the previous column', () => {
    const onSortChange = jest.fn();
    setup({ features: [sortFeature({ multiSort: false })], onSortChange });
    fireEvent.click(header('kpi'));
    fireEvent.click(header('owner'), { ctrlKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([{ field: 'owner', direction: 'asc' }]);
  });

  it('does not sort columns that disallow it, or without the feature', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'kpi', headerText: 'KPI', allowSorting: false },
      { field: 'owner', headerText: 'Owner' },
    ];
    const onSortChange = jest.fn();
    const { unmount } = setup({ features, columns: cols, onSortChange });
    fireEvent.click(header('kpi'));
    expect(onSortChange).not.toHaveBeenCalled();
    unmount();
    setup({ onSortChange });
    fireEvent.click(header('owner'));
    expect(onSortChange).not.toHaveBeenCalled();
  });

  it('controlled sort only changes through props', () => {
    const onSortChange = jest.fn();
    const { rerender } = render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={features}
        sort={[]}
        onSortChange={onSortChange}
      />
    );
    fireEvent.click(header('score'));
    expect(onSortChange).toHaveBeenCalledWith([{ field: 'score', direction: 'asc' }]);
    expect(header('score')).not.toHaveAttribute('aria-sort');
    rerender(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={features}
        sort={[{ field: 'score', direction: 'desc' }]}
        onSortChange={onSortChange}
      />
    );
    expect(shown()).toEqual(['c', 'b', 'a']);
  });

  it('starts from defaultSort', () => {
    setup({ features, defaultSort: [{ field: 'score', direction: 'desc' }] });
    expect(shown()).toEqual(['c', 'b', 'a']);
  });
});

describe('selection', () => {
  it('single mode replaces the selection and toggles the only selected row off', () => {
    const onSelectionChange = jest.fn();
    setup({ features: [selectionFeature({ mode: 'single' })], onSelectionChange });
    fireEvent.click(screen.getByText('Safety'));
    expect(rowOf('b')).toHaveClass('rtg__row--selected');
    fireEvent.click(screen.getByText('Quality'));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['c']));
    expect(rowOf('b')).not.toHaveClass('rtg__row--selected');
    fireEvent.click(screen.getByText('Quality'));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set());
  });

  it('multiple mode adds with Ctrl and selects ranges with Shift', () => {
    const { api } = setup({
      features: [selectionFeature({ mode: 'multiple', toggle: false })],
      defaultExpandAll: true,
    });
    fireEvent.click(screen.getByText('Revenue EU'));
    fireEvent.click(screen.getByText('Safety'), { ctrlKey: true });
    expect(api().getSelectedKeys()).toEqual(['a1', 'b']);
    fireEvent.click(screen.getByText('Safety'), { metaKey: true });
    expect(api().getSelectedKeys()).toEqual(['a1']);
    fireEvent.click(screen.getByText('Incidents'), { shiftKey: true });
    expect(api().getSelectedKeys()).toEqual(['b', 'b1']);
    fireEvent.click(screen.getByText('Quality'));
    expect(api().getSelectedKeys()).toEqual(['c']);
  });

  it('shift without an anchor selects just the row', () => {
    const { api } = setup({ features: [selectionFeature({ mode: 'multiple' })] });
    fireEvent.click(screen.getByText('Safety'), { shiftKey: true });
    expect(api().getSelectedKeys()).toEqual(['b']);
  });

  it('does not select without a selection feature', () => {
    const { api } = setup();
    fireEvent.click(screen.getByText('Safety'));
    expect(api().getSelectedKeys()).toEqual([]);
  });

  it('marks multiselectable grids', () => {
    setup({ features: [selectionFeature({ mode: 'multiple' })] });
    expect(document.querySelector('.rtg__scroller')).toHaveAttribute('aria-multiselectable', 'true');
  });

  it('drops selected keys whose rows disappear', () => {
    const onSelectionChange = jest.fn();
    const { rerender } = render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={[selectionFeature({ mode: 'multiple' })]}
        defaultSelectedKeys={['b', 'c']}
        onSelectionChange={onSelectionChange}
      />
    );
    rerender(
      <RdsTreeGrid<Row>
        {...baseProps}
        data={data.filter((r) => r.id !== 'b')}
        features={[selectionFeature({ mode: 'multiple' })]}
        defaultSelectedKeys={['b', 'c']}
        onSelectionChange={onSelectionChange}
      />
    );
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['c']));
  });

  it('controlled selection', () => {
    const onSelectionChange = jest.fn();
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={[selectionFeature({ mode: 'single' })]}
        selectedKeys={new Set(['c'])}
        onSelectionChange={onSelectionChange}
      />
    );
    expect(rowOf('c')).toHaveClass('rtg__row--selected');
    fireEvent.click(screen.getByText('Safety'));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['b']));
    expect(rowOf('b')).not.toHaveClass('rtg__row--selected');
  });
});

describe('selection checkboxes', () => {
  const features = [selectionFeature({ checkbox: true })];

  it('adds a checkbox column with select all and indeterminate state', () => {
    const { api } = setup({ features, defaultExpandAll: true });
    const all = screen.getByRole('checkbox', { name: 'Select all rows' }) as HTMLInputElement;
    expect(all.checked).toBe(false);
    const rows = screen.getAllByRole('checkbox', { name: 'Select row' });
    expect(rows).toHaveLength(6);
    fireEvent.click(rows[0]);
    expect(api().getSelectedKeys().sort()).toEqual(['a', 'a1', 'a2']);
    expect(all.indeterminate).toBe(true);
    expect(all).toHaveAttribute('aria-checked', 'mixed');
    fireEvent.click(all);
    expect(api().getSelectedKeys()).toHaveLength(6);
    expect(all.checked).toBe(true);
    fireEvent.click(all);
    expect(api().getSelectedKeys()).toEqual([]);
  });

  it('checking all children checks the parent, unchecking a child clears it', () => {
    const { api } = setup({ features, defaultExpandAll: true });
    const box = (key: string) =>
      rowOf(key).querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    fireEvent.click(box('a1'));
    expect(box('a').indeterminate).toBe(true);
    fireEvent.click(box('a2'));
    expect(box('a').checked).toBe(true);
    fireEvent.click(box('a1'));
    expect(api().getSelectedKeys()).toEqual(['a2']);
  });

  it('row clicks on the checkbox cell do not select the row twice', () => {
    const { api } = setup({ features: [selectionFeature({ checkbox: true, hierarchy: false })] });
    const box = rowOf('c').querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    fireEvent.click(box);
    expect(api().getSelectedKeys()).toEqual(['c']);
    fireEvent.click(box);
    expect(api().getSelectedKeys()).toEqual([]);
  });

  it('pins the checkbox column to the left', () => {
    setup({ features, frozenColumns: 1 });
    expect(header('__rtgCheck')).toHaveClass('rtg__cell--pinned-left');
    expect(header('kpi')).toHaveClass('rtg__cell--pinned-left');
    expect(header('owner')).not.toHaveClass('rtg__cell--pinned-left');
  });
});

describe('paging and pager', () => {
  const many: Row[] = Array.from({ length: 23 }, (_, i) => ({
    id: `r${i}`,
    kpi: `Row ${i}`,
    owner: 'x',
    score: i,
  }));
  const flat = { data: many, childrenField: undefined };

  it('renders the pager and walks pages', () => {
    const onPageChange = jest.fn();
    setup({
      ...flat,
      features: [pagingFeature({ pageSize: 10, pageSizes: [10, 20] })],
      onPageChange,
    });
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(nav).toHaveTextContent('1–10 of 23 rows');
    expect(shown()).toHaveLength(10);
    fireEvent.click(within(nav).getByRole('button', { name: /page 2/i }));
    expect(onPageChange).toHaveBeenLastCalledWith(2, 10);
    expect(nav).toHaveTextContent('11–20 of 23 rows');
    expect(shown()[0]).toBe('r10');
    fireEvent.click(within(nav).getByRole('button', { name: /last page/i }));
    expect(shown()).toEqual(['r20', 'r21', 'r22']);
    fireEvent.click(within(nav).getByRole('button', { name: /first page/i }));
    expect(shown()[0]).toBe('r0');
  });

  it('changes the page size from the pager and returns to page 1', () => {
    const onPageChange = jest.fn();
    setup({
      ...flat,
      features: [pagingFeature({ pageSize: 10, pageSizes: [10, 20] })],
      onPageChange,
    });
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    fireEvent.click(within(nav).getByRole('button', { name: /page 3/i }));
    fireEvent.mouseDown(within(nav).getByRole('combobox'));
    fireEvent.click(screen.getByRole('option', { name: '20' }));
    expect(onPageChange).toHaveBeenLastCalledWith(1, 20);
    expect(shown()).toHaveLength(20);
  });

  it('adds an unlisted page size to the size list', () => {
    setup({ ...flat, features: [pagingFeature({ pageSize: 7, pageSizes: [10, 20] })] });
    fireEvent.mouseDown(screen.getByRole('combobox'));
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['7', '10', '20']);
  });

  it('pages by top-level rows', () => {
    setup({
      ...baseProps,
      features: [pagingFeature({ pageSize: 2, sizeMode: 'roots' })],
      defaultExpandAll: true,
    });
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'b1']);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent(
      'top-level rows'
    );
  });

  it('hides the pager when asked and honours controlled page and pageSize', () => {
    const { rerender } = render(
      <RdsTreeGrid<Row>
        {...baseProps}
        {...flat}
        features={[pagingFeature({ showPager: false })]}
        page={2}
        pageSize={10}
      />
    );
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
    expect(shown()[0]).toBe('r10');
    rerender(
      <RdsTreeGrid<Row>
        {...baseProps}
        {...flat}
        features={[pagingFeature({ showPager: false })]}
        page={3}
        pageSize={10}
      />
    );
    expect(shown()).toHaveLength(3);
  });

  it('server paging shows the server total and only reports changes', () => {
    const onPageChange = jest.fn();
    setup({
      ...flat,
      data: many.slice(0, 10),
      features: [pagingFeature({ mode: 'server', pageSize: 10 })],
      totalCount: 95,
      onPageChange,
    });
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(nav).toHaveTextContent('of 95 rows');
    fireEvent.click(within(nav).getByRole('button', { name: /page 4/i }));
    expect(onPageChange).toHaveBeenLastCalledWith(4, 10);
  });

  it('shows an empty pager for no rows', () => {
    setup({ ...flat, data: [], features: [pagingFeature()] });
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('0–0 of 0');
  });
});

describe('footer', () => {
  const cols: GridColumn<Row>[] = [
    { field: 'kpi', headerText: 'KPI', width: 200, footer: ({ rows }) => `${rows.length} rows` },
    { field: 'owner', headerText: 'Owner', width: 120 },
    {
      field: 'score',
      headerText: 'Score',
      width: 80,
      type: 'number',
      footerAggregate: 'sum',
      aggregate: 'sum',
      textAlign: 'right',
    },
  ];

  it('renders aggregates and footer templates under the rows', () => {
    const { container } = setup({ columns: cols, features: [footerFeature()] });
    const footer = container.querySelector<HTMLElement>('.rtg__footer')!;
    expect(within(footer).getByText('60')).toBeInTheDocument();
    expect(within(footer).getByText('3 rows')).toBeInTheDocument();
    expect(footer.querySelector('[data-field="owner"]')).toBeEmptyDOMElement();
    expect(footer.querySelector('[data-field="score"]')).toHaveClass('rtg__cell--right');
  });

  it('counts every level with the all scope', () => {
    const { container } = setup({ columns: cols, features: [footerFeature({ scope: 'all' })] });
    expect(within(container.querySelector<HTMLElement>('.rtg__footer')!).getByText('72')).toBeInTheDocument();
  });

  it('adds a summary row under expanded parents', () => {
    const { container } = setup({
      columns: cols,
      features: [footerFeature({ childSummary: true })],
      defaultExpandAll: true,
    });
    const summaries = container.querySelectorAll('.rtg__row--summary');
    expect(summaries.length).toBeGreaterThan(0);
    expect(summaries[0]).toHaveTextContent('10');
  });

  it('hides the footer in vertical mode', () => {
    const { container } = setup({
      columns: cols,
      features: [footerFeature()],
      rowRenderingMode: 'vertical',
    });
    expect(container.querySelector('.rtg__footer')).toBeNull();
  });
});

describe('row and column spans', () => {
  interface Flat {
    id: string;
    team: string;
    name: string;
    score: number;
  }
  const flatData: Flat[] = [
    { id: '1', team: 'Red', name: 'a', score: 1 },
    { id: '2', team: 'Red', name: 'b', score: 2 },
    { id: '3', team: 'Blue', name: 'c', score: 3 },
    { id: '4', team: 'Blue', name: 'd', score: 4 },
  ];

  it('spans cells over several rows and covers the cells below', () => {
    const cols: GridColumn<Flat>[] = [
      {
        field: 'team',
        headerText: 'Team',
        width: 100,
        rowSpan: ({ row, rowIndex }) => (rowIndex % 2 === 0 ? 2 : 1) * (row.team ? 1 : 1),
      },
      { field: 'name', headerText: 'Name', width: 100 },
    ];
    render(<RdsTreeGrid<Flat> data={flatData} columns={cols} rowKey="id" height={300} />);
    const first = document.querySelector('[data-rtg-row="1"] [data-field="team"]')!;
    expect(first).toHaveAttribute('aria-rowspan', '2');
    expect(first).toHaveClass('rtg__cell--span');
    expect(document.querySelector('[data-rtg-row="2"] .rtg__cell--covered')).not.toBeNull();
    expect(document.querySelector('[data-rtg-row="2"] [data-field="team"]')).toBeNull();
    expect(document.querySelector('[data-rtg-row="3"] [data-field="team"]')).toHaveAttribute(
      'aria-rowspan',
      '2'
    );
  });

  it('spans cells over several columns', () => {
    const cols: GridColumn<Flat>[] = [
      {
        field: 'team',
        headerText: 'Team',
        width: 100,
        colSpan: ({ row }) => (row.id === '3' ? 2 : 1),
      },
      { field: 'name', headerText: 'Name', width: 100 },
      { field: 'score', headerText: 'Score', width: 100 },
    ];
    render(<RdsTreeGrid<Flat> data={flatData} columns={cols} rowKey="id" height={300} />);
    const wide = document.querySelector('[data-rtg-row="3"] [data-field="team"]')!;
    expect(wide).toHaveAttribute('aria-colspan', '2');
    expect(document.querySelector('[data-rtg-row="3"] [data-field="name"]')).toBeNull();
    expect(document.querySelector('[data-rtg-row="3"] [data-field="score"]')).not.toBeNull();
    expect(document.querySelector('[data-rtg-row="1"] [data-field="name"]')).not.toBeNull();
  });

  it('keeps both spans together', () => {
    const cols: GridColumn<Flat>[] = [
      {
        field: 'team',
        headerText: 'Team',
        width: 100,
        rowSpan: ({ row }) => (row.id === '1' ? 2 : 1),
        colSpan: ({ row }) => (row.id === '1' ? 2 : 1),
      },
      { field: 'name', headerText: 'Name', width: 100 },
    ];
    render(<RdsTreeGrid<Flat> data={flatData} columns={cols} rowKey="id" height={300} />);
    expect(document.querySelector('[data-rtg-row="1"] [data-field="team"]')).toHaveAttribute(
      'aria-colspan',
      '2'
    );
    expect(document.querySelector('[data-rtg-row="2"] .rtg__cell--covered')).not.toBeNull();
  });
});

describe('tree lines', () => {
  it('draws connector lines in the tree column', () => {
    const { container } = setup({ treeLines: true, defaultExpandAll: true });
    expect(container.querySelector('[data-rtg-row="a1"] .rtg-tree-lines--dashed')).not.toBeNull();
    expect(container.querySelector('[data-rtg-row="a"] .rtg-tree-lines')).not.toBeNull();
    expect(container.querySelector('[data-rtg-row="c"] .rtg-tree-lines')).toBeNull();
  });

  it('supports the solid variant', () => {
    const { container } = setup({ treeLines: 'solid', defaultExpandAll: true });
    expect(container.querySelector('.rtg-tree-lines--solid')).not.toBeNull();
  });

  it('TreeLines draws guides, an elbow and a drop line', () => {
    const { container, rerender } = render(
      <TreeLines depth={3} isLastSibling={false} treeGuides={0b11} hasChildren expanded />
    );
    expect(container.querySelectorAll('.rtg-tree-lines__v').length).toBe(3);
    expect(container.querySelector('.rtg-tree-lines__drop')).not.toBeNull();
    expect(container.querySelector('.rtg-tree-lines__h')).toHaveStyle({
      width: 'calc(16px - 10px)',
    });
    rerender(
      <TreeLines
        depth={1}
        isLastSibling
        treeGuides={0}
        variant="solid"
        origin="4px"
        className="mine"
        step={20}
        leafReach={4}
      />
    );
    expect(container.querySelector('.rtg-tree-lines')).toHaveClass('rtg-tree-lines--solid', 'mine');
    expect(container.querySelector('.rtg-tree-lines__v--half')).not.toBeNull();
    expect(container.querySelector('.rtg-tree-lines__h')).toHaveStyle({ width: '24px' });
    rerender(<TreeLines depth={0} isLastSibling={false} treeGuides={0} />);
    expect(container.firstChild).toBeNull();
  });
});

describe('frozen columns and rows', () => {
  it('pins the first columns left and the last to the right', () => {
    const cols: GridColumn<Row>[] = [
      ...columns.slice(0, 2),
      { field: 'score', headerText: 'Score', width: 80, frozen: 'right' },
    ];
    setup({ columns: cols, frozenColumns: 1 });
    expect(header('kpi')).toHaveClass('rtg__cell--pinned-left');
    expect(header('owner')).not.toHaveClass('rtg__cell--pinned-left');
    expect(header('score')).toHaveClass('rtg__cell--pinned-right');
  });

  it('keeps the first rows fixed under the header', () => {
    const { container } = setup({ frozenRows: 1 });
    const frozen = container.querySelector('.rtg__frozen-rows')!;
    expect(frozen.querySelector('[data-rtg-row="a"]')).not.toBeNull();
    expect(container.querySelector('.rtg__body [data-rtg-row="a"]')).toBeNull();
    expect(container.querySelector('.rtg__body [data-rtg-row="b"]')).not.toBeNull();
    fireEvent.click(within(frozen as HTMLElement).getByText('Revenue').closest('[data-rtg-row]')!.querySelector('.rtg__toggle')!);
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
  });
});

describe('column resize', () => {
  let raf: jest.SpyInstance;
  beforeEach(() => {
    raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
  });
  afterEach(() => raf.mockRestore());

  it('drags a handle, previews, and commits the width on release', () => {
    const onStart = jest.fn();
    const onResize = jest.fn();
    const onEnd = jest.fn();
    const onWidths = jest.fn();
    const { api } = setup({
      features: [resizeFeature()],
      onColumnResizeStart: onStart,
      onColumnResize: onResize,
      onColumnResizeEnd: onEnd,
      onColumnWidthsChange: onWidths,
    });
    const handle = header('kpi').querySelector<HTMLElement>('.rtg__resize-handle')!;
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 200 });
    expect(onStart).toHaveBeenCalledWith({ field: 'kpi', width: 200 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 260 });
    expect(onResize).toHaveBeenLastCalledWith({ field: 'kpi', width: 260 });
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(onEnd).toHaveBeenCalledWith({ field: 'kpi', width: 260 });
    expect(onWidths).toHaveBeenLastCalledWith({ kpi: 260 });
    expect(api().getColumnWidths().kpi).toBe(260);
  });

  it('clamps to the minimum width and mirrors the drag in RTL', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'kpi', headerText: 'KPI', width: 200, minWidth: 150, maxWidth: 220 },
      columns[1],
    ];
    const { api } = setup({ features: [resizeFeature()], columns: cols, enableRtl: true });
    const handle = header('kpi').querySelector<HTMLElement>('.rtg__resize-handle')!;
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 200 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 300 });
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(api().getColumnWidths().kpi).toBe(150);
  });

  it('a release without movement keeps the width, and a header click right after a resize is ignored', () => {
    const onSortChange = jest.fn();
    const { api } = setup({ features: [resizeFeature(), sortFeature()], onSortChange });
    const handle = header('kpi').querySelector<HTMLElement>('.rtg__resize-handle')!;
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 200 });
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(api().getColumnWidths().kpi).toBe(200);
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 200 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 230 });
    fireEvent.pointerUp(handle, { pointerId: 1 });
    fireEvent.click(header('kpi'));
    expect(onSortChange).not.toHaveBeenCalled();
    fireEvent.click(header('kpi'));
    expect(onSortChange).toHaveBeenCalledTimes(1);
  });

  it('a click on the resize handle does not sort', () => {
    const onSortChange = jest.fn();
    setup({ features: [resizeFeature(), sortFeature()], onSortChange });
    fireEvent.click(header('kpi').querySelector('.rtg__resize-handle')!);
    expect(onSortChange).not.toHaveBeenCalled();
  });

  it('double click on the handle autofits the column', () => {
    const original = document.createRange;
    document.createRange = () =>
      ({
        selectNodeContents: jest.fn(),
        getBoundingClientRect: () => ({ width: 90 }) as DOMRect,
      }) as unknown as Range;
    try {
      const onWidths = jest.fn();
      setup({ features: [resizeFeature()], onColumnWidthsChange: onWidths });
      fireEvent.doubleClick(header('kpi').querySelector('.rtg__resize-handle')!);
      expect(onWidths).toHaveBeenCalled();
    } finally {
      document.createRange = original;
    }
  });

  it('respects allowResizing false', () => {
    const cols: GridColumn<Row>[] = [{ ...columns[0], allowResizing: false }, columns[1]];
    setup({ features: [resizeFeature()], columns: cols });
    expect(header('kpi').querySelector('.rtg__resize-handle')).toBeNull();
    expect(header('owner').querySelector('.rtg__resize-handle')).not.toBeNull();
  });

  it('controlled widths', () => {
    const onWidths = jest.fn();
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={[resizeFeature()]}
        columnWidths={{ kpi: 300 }}
        onColumnWidthsChange={onWidths}
      />
    );
    const root = document.querySelector<HTMLElement>('.rtg')!;
    expect(root.style.getPropertyValue('--rtg-cw-0')).toBe('300px');
  });
});

const dragAt = (
  el: HTMLElement,
  type: 'dragOver' | 'drop',
  dataTransfer: unknown,
  clientX: number
) => {
  const event = createEvent[type](el, { dataTransfer });
  Object.defineProperty(event, 'clientX', { value: clientX });
  fireEvent(el, event);
};

describe('column reorder by dragging headers', () => {
  const dataTransfer = () => {
    const store: Record<string, string> = {};
    return {
      store,
      types: [COLUMN_DRAG_MIME],
      effectAllowed: '',
      dropEffect: '',
      setData: (k: string, v: string) => {
        store[k] = v;
      },
      getData: (k: string) => store[k] ?? '',
    };
  };

  it('moves a column before the one it is dropped on', () => {
    const onColumnOrderChange = jest.fn();
    const { api } = setup({ features: [columnReorderFeature()], onColumnOrderChange });
    const dt = dataTransfer();
    fireEvent.dragStart(header('score'), { dataTransfer: dt });
    expect(dt.store[COLUMN_DRAG_MIME]).toBe('score');
    jest.spyOn(header('kpi'), 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 100,
      right: 100,
      top: 0,
      bottom: 30,
      height: 30,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    dragAt(header('kpi'), 'dragOver', dt, 10);
    expect(header('kpi')).toHaveClass('rtg__header-cell--drop-before');
    dragAt(header('kpi'), 'drop', dt, 10);
    expect(onColumnOrderChange).toHaveBeenLastCalledWith(['score', 'kpi', 'owner']);
    expect(api().getColumnOrder()).toEqual(['score', 'kpi', 'owner']);
  });

  it('drops after the target when the pointer is in its second half', () => {
    const { api } = setup({ features: [columnReorderFeature()] });
    const dt = dataTransfer();
    fireEvent.dragStart(header('kpi'), { dataTransfer: dt });
    jest.spyOn(header('owner'), 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 100,
      right: 100,
      top: 0,
      bottom: 30,
      height: 30,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    dragAt(header('owner'), 'dragOver', dt, 90);
    expect(header('owner')).toHaveClass('rtg__header-cell--drop-after');
    fireEvent.dragLeave(header('owner'));
    expect(header('owner')).not.toHaveClass('rtg__header-cell--drop-after');
    dragAt(header('owner'), 'dragOver', dt, 90);
    dragAt(header('owner'), 'drop', dt, 90);
    expect(api().getColumnOrder()).toEqual(['owner', 'kpi', 'score']);
    fireEvent.dragEnd(header('kpi'));
  });

  it('ignores drops onto itself and foreign drags', () => {
    const onColumnOrderChange = jest.fn();
    setup({ features: [columnReorderFeature()], onColumnOrderChange });
    const dt = dataTransfer();
    fireEvent.dragStart(header('kpi'), { dataTransfer: dt });
    fireEvent.drop(header('kpi'), { dataTransfer: dt });
    fireEvent.dragOver(header('owner'), { dataTransfer: { ...dt, types: ['text/plain'] } });
    fireEvent.drop(header('owner'), { dataTransfer: { ...dt, getData: () => '' } });
    expect(onColumnOrderChange).not.toHaveBeenCalled();
  });

  it('does not start a drag from the resize handle', () => {
    setup({ features: [columnReorderFeature(), resizeFeature()] });
    const dt = dataTransfer();
    fireEvent.dragStart(header('kpi').querySelector('.rtg__resize-handle')!, { dataTransfer: dt });
    expect(dt.store[COLUMN_DRAG_MIME]).toBeUndefined();
  });

  it('keeps synthetic columns where they are', () => {
    const { api } = setup({
      features: [columnReorderFeature(), selectionFeature({ checkbox: true })],
    });
    expect(api().getColumnOrder()).toEqual(['kpi', 'owner', 'score']);
    const dt = dataTransfer();
    fireEvent.dragStart(header('score'), { dataTransfer: dt });
    jest.spyOn(header('kpi'), 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 100,
      right: 100,
      top: 0,
      bottom: 30,
      height: 30,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    dragAt(header('kpi'), 'dragOver', dt, 5);
    dragAt(header('kpi'), 'drop', dt, 5);
    expect(api().getColumnOrder()).toEqual(['score', 'kpi', 'owner']);
  });
});

describe('row drag handle column', () => {
  it('adds a handle column and keeps it out of the navigation fields', () => {
    const { api } = setup({ features: [rowDragFeature()] });
    expect(document.querySelectorAll('[data-rtg-drag-handle]').length).toBe(3);
    act(() => api().focusCell('b'));
    expect(api().getActiveCell()).toEqual({ rowKey: 'b', field: 'kpi' });
  });
});
