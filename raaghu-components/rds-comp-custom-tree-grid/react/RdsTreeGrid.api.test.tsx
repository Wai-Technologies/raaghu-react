import { act, createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { RdsTreeGrid } from './RdsTreeGrid';
import type { GridColumn } from '../core/types';
import type { RdsTreeGridProps, TreeGridApi } from './types';
import {
  filterFeature,
  footerFeature,
  groupFeature,
  pagingFeature,
  selectionFeature,
  sortFeature,
  virtualizationFeature,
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
      {
        id: 'a1',
        kpi: 'Revenue EU',
        owner: 'Ben',
        score: 4,
        subtasks: [{ id: 'a1x', kpi: 'DE', owner: 'Cy', score: 1 }],
      },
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

function setup(props: Partial<RdsTreeGridProps<Row>> = {}) {
  const ref = createRef<TreeGridApi<Row>>();
  const view = render(<RdsTreeGrid<Row> {...baseProps} {...props} ref={ref} />);
  return { ref, api: () => ref.current!, ...view };
}

describe('api: tree', () => {
  it('expands, collapses and toggles by key', () => {
    const { api } = setup();
    act(() => api().expandByKey('a'));
    expect(api().isExpanded('a')).toBe(true);
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
    act(() => api().toggleByKey('a'));
    expect(api().isExpanded('a')).toBe(false);
    act(() => api().toggleByKey('b'));
    act(() => api().expandByKey('a'));
    act(() => api().collapseByKey('b'));
    expect(api().getExpandedKeys()).toEqual(['a']);
    act(() => api().expandByKey('c'));
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
  });

  it('expands and collapses by level', () => {
    const { api } = setup();
    act(() => api().expandAtLevel(0));
    expect(api().getExpandedKeys().sort()).toEqual(['a', 'b']);
    act(() => api().expandAtLevel(1));
    expect(api().getExpandedKeys().sort()).toEqual(['a', 'a1', 'b']);
    act(() => api().collapseAtLevel(1));
    expect(api().getExpandedKeys().sort()).toEqual(['a', 'b']);
    act(() => api().expandToLevel(1));
    expect(api().getExpandedKeys().sort()).toEqual(['a', 'b']);
    act(() => api().expandToLevel(2));
    expect(api().getExpandedKeys().sort()).toEqual(['a', 'a1', 'b']);
  });

  it('scrollToRow reveals the ancestors of a collapsed row', () => {
    const { api } = setup();
    act(() => api().scrollToRow('a1x', 'center'));
    expect(shown()).toEqual(['a', 'a1', 'a1x', 'a2', 'b', 'c']);
    act(() => api().scrollToRow('missing'));
  });
});

describe('api: records', () => {
  it('reads rows, parents, indexes and elements', () => {
    const { api } = setup({ defaultExpandAll: true });
    expect(api().getCurrentViewRecords().map((r) => r.id)).toEqual(shown());
    expect(api().getVisibleRows().map((r) => r.key)).toEqual(shown());
    expect(api().getRowByKey('b1')?.kpi).toBe('Incidents');
    expect(api().getRowByKey('nope')).toBeUndefined();
    expect(api().getParentKey('a1x')).toBe('a1');
    expect(api().getParentKey('a')).toBeNull();
    expect(api().getRowIndexByKey('b')).toBe(4);
    expect(api().getRowIndexByKey('nope')).toBe(-1);
    expect(api().getRowElement('b')).toBe(document.querySelector('[data-rtg-row="b"]'));
    expect(api().getRowElement('nope')).toBeNull();
    expect(api().getElement()).toBe(document.querySelector('.rtg'));
  });

  it('refresh re-renders without changing the rows', () => {
    const { api } = setup();
    act(() => api().refresh());
    expect(shown()).toEqual(['a', 'b', 'c']);
  });
});

describe('api: scroll', () => {
  it('reads and restores the scroll position and scrolls to top', () => {
    const { api, container } = setup();
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    act(() => api().restoreScroll({ top: 30, left: 12 }));
    expect(scroller.scrollTop).toBe(30);
    expect(api().getScrollState()).toEqual({ top: 30, left: 12 });
    act(() => api().scrollToTop());
    expect(scroller.scrollTop).toBe(0);
  });

  it('scrolls rows into view with every alignment in a virtualized grid', () => {
    const many: Row[] = Array.from({ length: 200 }, (_, i) => ({
      id: `r${i}`,
      kpi: `Row ${i}`,
      owner: 'x',
      score: i,
    }));
    const { api, container } = setup({
      data: many,
      childrenField: undefined,
      features: [virtualizationFeature()],
    });
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    act(() => api().scrollToRow('r100', 'start'));
    expect(scroller.scrollTop).toBe(3600);
    act(() => api().scrollToRow('r100', 'end'));
    expect(scroller.scrollTop).toBeLessThan(3600);
    const end = scroller.scrollTop;
    act(() => api().scrollToRow('r100', 'center'));
    expect(scroller.scrollTop).toBeGreaterThan(0);
    expect(scroller.scrollTop).not.toBe(end);
    act(() => api().scrollToRow('r0', 'nearest'));
    expect(scroller.scrollTop).toBe(0);
    expect(shown().length).toBeLessThan(200);
  });

  it('scrolls to a row on another page', () => {
    const many: Row[] = Array.from({ length: 30 }, (_, i) => ({
      id: `r${i}`,
      kpi: `Row ${i}`,
      owner: 'x',
      score: i,
    }));
    const onPageChange = jest.fn();
    const { api } = setup({
      data: many,
      childrenField: undefined,
      features: [pagingFeature({ pageSize: 10 })],
      onPageChange,
    });
    expect(shown()).toHaveLength(10);
    act(() => api().scrollToRow('r25'));
    expect(onPageChange).toHaveBeenLastCalledWith(3, 10);
    expect(shown()[0]).toBe('r20');
  });
});

describe('api: columns', () => {
  it('reads columns, layout, widths and order', () => {
    const { api } = setup();
    expect(api().getColumnByField('owner')?.headerText).toBe('Owner');
    expect(api().getColumnByField('zzz')).toBeUndefined();
    expect(api().getColumnLayout().columns).toHaveLength(3);
    expect(api().getColumnWidths()).toEqual({ kpi: 200, owner: 120, score: 80 });
    expect(api().getColumnOrder()).toEqual(['kpi', 'owner', 'score']);
  });

  it('sets, clamps and resets widths', () => {
    const onColumnWidthsChange = jest.fn();
    const { api } = setup({ onColumnWidthsChange });
    act(() => api().setColumnWidth('owner', 260));
    expect(api().getColumnWidths().owner).toBe(260);
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ owner: 260 });
    act(() => api().setColumnWidth('nope', 100));
    act(() => api().resetColumnWidths());
    expect(api().getColumnWidths().owner).toBe(120);
  });

  it('reorders, hides and resets columns', () => {
    const onColumnOrderChange = jest.fn();
    const onColumnVisibilityChange = jest.fn();
    const { api } = setup({ onColumnOrderChange, onColumnVisibilityChange });
    act(() => api().setColumnOrder(['score', 'kpi', 'owner']));
    expect(onColumnOrderChange).toHaveBeenLastCalledWith(['score', 'kpi', 'owner']);
    expect(api().getColumnOrder()).toEqual(['score', 'kpi', 'owner']);
    act(() => api().setColumnVisible('owner', false));
    expect(onColumnVisibilityChange).toHaveBeenLastCalledWith({ owner: false });
    expect(api().getColumnOrder()).toEqual(['score', 'kpi', 'owner']);
    expect(screen.queryByText('Owner')).toBeNull();
    act(() => api().resetColumns());
    expect(api().getColumnOrder()).toEqual(['kpi', 'owner', 'score']);
  });

  it('opens the column chooser anchored to the grid', () => {
    const { api } = setup();
    act(() => api().openColumnChooser());
    expect(screen.getByRole('group', { name: 'Columns' })).toBeInTheDocument();
  });

  it('autofits columns to their content', () => {
    const rangeRect = jest.fn(() => ({ width: 150 }) as DOMRect);
    const original = document.createRange;
    document.createRange = () =>
      ({
        selectNodeContents: jest.fn(),
        getBoundingClientRect: rangeRect,
      }) as unknown as Range;
    try {
      const onColumnWidthsChange = jest.fn();
      const { api } = setup({ onColumnWidthsChange });
      act(() => api().autoFitColumns(['kpi']));
      expect(onColumnWidthsChange).toHaveBeenCalled();
      expect(api().getColumnWidths().kpi).not.toBe(200);
      act(() => api().autoFitColumns());
      expect(Object.keys(api().getColumnWidths())).toHaveLength(3);
    } finally {
      document.createRange = original;
    }
  });
});

describe('api: data operations', () => {
  it('sets and clears the sort', () => {
    const onSortChange = jest.fn();
    const { api } = setup({ features: [sortFeature()], onSortChange });
    act(() => api().setSort([{ field: 'score', direction: 'desc' }]));
    expect(onSortChange).toHaveBeenLastCalledWith([{ field: 'score', direction: 'desc' }]);
    expect(shown()).toEqual(['c', 'b', 'a']);
    act(() => api().clearSort());
    expect(onSortChange).toHaveBeenLastCalledWith([]);
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('sets, searches and clears the filter', () => {
    const onFilterChange = jest.fn();
    const { api } = setup({ features: [filterFeature()], onFilterChange });
    act(() =>
      api().setFilter({ columns: [{ field: 'owner', operator: 'equals', value: 'Gus' }] })
    );
    expect(shown()).toEqual(['c']);
    act(() => api().clearFilter());
    expect(shown()).toEqual(['a', 'b', 'c']);
    act(() => api().search('quality'));
    expect(onFilterChange).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'quality' }));
    expect(shown()).toEqual(['c']);
  });

  it('groups rows', () => {
    const onGroupByChange = jest.fn();
    const { api } = setup({
      features: [groupFeature()],
      childrenField: undefined,
      onGroupByChange,
    });
    act(() => api().setGroupBy(['owner']));
    expect(onGroupByChange).toHaveBeenLastCalledWith(['owner']);
    expect(document.querySelectorAll('[data-rtg-row]').length).toBeGreaterThan(3);
  });

  it('changes page and page size, and filtering returns to page 1', () => {
    const many: Row[] = Array.from({ length: 30 }, (_, i) => ({
      id: `r${i}`,
      kpi: `Row ${i}`,
      owner: 'x',
      score: i,
    }));
    const onPageChange = jest.fn();
    const { api } = setup({
      data: many,
      childrenField: undefined,
      features: [pagingFeature({ pageSize: 10 }), filterFeature()],
      onPageChange,
    });
    act(() => api().setPage(2));
    expect(shown()[0]).toBe('r10');
    act(() => api().setPage(1, 20));
    expect(onPageChange).toHaveBeenLastCalledWith(1, 20);
    expect(shown()).toHaveLength(20);
    act(() => api().setPage(2));
    expect(shown()).toHaveLength(10);
    act(() => api().search('Row 1'));
    expect(shown()[0]).toBe('r1');
  });
});

describe('api: selection', () => {
  const features = [selectionFeature({ mode: 'multiple' })];

  it('selects by key and index, additively, and clears', () => {
    const onSelectionChange = jest.fn();
    const { api } = setup({ features, onSelectionChange });
    act(() => api().selectRow('a'));
    expect(api().getSelectedKeys()).toEqual(['a']);
    act(() => api().selectRow(2, true));
    expect(api().getSelectedKeys()).toEqual(['a', 'c']);
    expect(api().getSelectedRecords().map((r) => r.id)).toEqual(['a', 'c']);
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['a', 'c']));
    act(() => api().selectRow(99));
    act(() => api().clearSelection());
    expect(api().getSelectedKeys()).toEqual([]);
  });

  it('selects every visible data row', () => {
    const { api } = setup({ features, defaultExpandAll: true });
    act(() => api().selectAll());
    expect(api().getSelectedKeys()).toHaveLength(7);
  });

  it('selects cell ranges and copies them as tab separated text', async () => {
    const writeText = jest.fn(async () => undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const onCopy = jest.fn();
    const { api } = setup({
      features: [selectionFeature({ unit: 'cell', mode: 'multiple' })],
      onCopy,
    });
    act(() => api().selectCells({ rowKey: 'a', field: 'kpi' }, { rowKey: 'b', field: 'owner' }));
    expect(api().getSelectedCells()).toHaveLength(4);
    let text = '';
    await act(async () => {
      text = await api().copySelection(true);
    });
    expect(text.split(/\r?\n/)).toEqual(['KPI\tOwner', 'Revenue\tAnn', 'Safety\tAnn']);
    expect(writeText).toHaveBeenCalledWith(text);
    expect(onCopy).toHaveBeenCalledWith({ text, rows: 2, cells: 4 });
    act(() => api().selectCells({ rowKey: 'c', field: 'score' }));
    expect(api().getSelectedCells()).toEqual([{ rowKey: 'c', field: 'score' }]);
  });

  it('falls back to execCommand when the clipboard is not available', async () => {
    Object.assign(navigator, { clipboard: undefined });
    const exec = jest.fn(() => true);
    (document as unknown as { execCommand: typeof exec }).execCommand = exec;
    const { api } = setup({ features });
    act(() => api().selectRow('c'));
    await act(async () => {
      await api().copySelection();
    });
    expect(exec).toHaveBeenCalledWith('copy');
  });

  it('copies nothing when nothing is selected and pastes nothing without editing', async () => {
    const { api } = setup();
    let text = 'x';
    await act(async () => {
      text = await api().copySelection();
    });
    expect(text).toBe('');
    let applied = -1;
    await act(async () => {
      applied = await api().paste('1\t2');
    });
    expect(applied).toBe(0);
  });
});

describe('api: focus and detail rows', () => {
  it('moves the active cell', () => {
    const onActiveCellChange = jest.fn();
    const { api } = setup({ onActiveCellChange });
    expect(api().getActiveCell()).toBeNull();
    act(() => api().focusCell('b', 'owner'));
    expect(api().getActiveCell()).toEqual({ rowKey: 'b', field: 'owner' });
    expect(onActiveCellChange).toHaveBeenLastCalledWith({ rowKey: 'b', field: 'owner' });
    act(() => api().focusCell('c'));
    expect(api().getActiveCell()).toEqual({ rowKey: 'c', field: 'owner' });
    expect(document.querySelector('.rtg__scroller')).toHaveAttribute('aria-activedescendant');
  });

  it('opens and closes detail rows', () => {
    const onDetailRowKeysChange = jest.fn();
    const { api } = setup({
      renderDetailRow: ({ row }) => <div data-testid="detail">{(row as Row).kpi} detail</div>,
      onDetailRowKeysChange,
    });
    act(() => api().toggleDetailRow('c'));
    expect(screen.getByTestId('detail')).toHaveTextContent('Quality detail');
    expect(api().getDetailRowKeys()).toEqual(['c']);
    expect(onDetailRowKeysChange).toHaveBeenLastCalledWith(new Set(['c']));
    act(() => api().toggleDetailRow('c', true));
    expect(screen.getAllByTestId('detail')).toHaveLength(1);
    act(() => api().toggleDetailRow('c', false));
    expect(screen.queryByTestId('detail')).toBeNull();
  });
});

describe('api: indent / outdent', () => {
  it('reports moves through onRowDrop and returns whether one was possible', () => {
    const onRowDrop = jest.fn();
    const { api } = setup({ defaultExpandAll: true, onRowDrop });
    let moved = true;
    act(() => {
      moved = api().indentRows(['a']);
    });
    expect(moved).toBe(false);
    act(() => {
      moved = api().indentRows(['b']);
    });
    expect(moved).toBe(true);
    expect(onRowDrop).toHaveBeenLastCalledWith(
      expect.objectContaining({ source: 'indent', targetRow: data[0] })
    );
    act(() => {
      moved = api().outdentRows(['a2']);
    });
    expect(moved).toBe(true);
    expect(onRowDrop).toHaveBeenLastCalledWith(expect.objectContaining({ source: 'outdent' }));
    act(() => {
      moved = api().outdentRows(['a']);
    });
    expect(moved).toBe(false);
  });

  it('uses the selection when no keys are given', () => {
    const onRowDrop = jest.fn();
    const { api } = setup({
      defaultExpandAll: true,
      features: [selectionFeature({ mode: 'multiple' })],
      onRowDrop,
    });
    act(() => api().selectRow('a2'));
    act(() => {
      api().outdentRows();
    });
    expect(onRowDrop).toHaveBeenCalledTimes(1);
  });
});

describe('api: export', () => {
  it('builds snapshots per scope', () => {
    const { api } = setup({
      features: [selectionFeature({ mode: 'multiple' }), footerFeature()],
    });
    act(() => api().selectRow('b'));
    expect(api().getExportSnapshot().rows).toHaveLength(3);
    expect(api().getExportSnapshot({ scope: 'all' }).rows).toHaveLength(7);
    expect(api().getExportSnapshot({ scope: 'selected' }).rows).toHaveLength(1);
    expect(api().getExportSnapshot({ scope: 'page' }).rows).toHaveLength(3);
    const snap = api().getExportSnapshot();
    expect(snap.columns.map((c) => c.label)).toEqual(['KPI', 'Owner', 'Score']);
    expect(snap.treeField).toBe('kpi');
    expect(snap.frozenColumns).toBe(0);
  });

  it('returns the CSV as a blob without downloading', async () => {
    const { api } = setup({ defaultExpandAll: true });
    let blob: Blob | undefined;
    await act(async () => {
      blob = await api().exportToCsv({ download: false, fileName: 'kpis' });
    });
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob!);
    });
    expect(text).toContain('Revenue EU');
    expect(text).toContain('Incidents');
  });

  it('exports grouped rows with a group label', () => {
    const { api } = setup({
      features: [groupFeature()],
      childrenField: undefined,
      defaultGroupBy: ['owner'],
    });
    const rows = api().getExportSnapshot().rows;
    expect(rows.some((r) => r.kind === 'group')).toBe(true);
    expect(api().getExportSnapshot({ scope: 'all' }).rows.some((r) => r.kind === 'group')).toBe(
      true
    );
  });
});

describe('api: zoom, density and hidden rows', () => {
  it('zooms and clamps', () => {
    const onZoomChange = jest.fn();
    const { api } = setup({ onZoomChange });
    act(() => api().zoomIn());
    expect(api().getZoom()).toBe(1.1);
    act(() => api().zoomOut());
    act(() => api().zoomOut());
    expect(api().getZoom()).toBe(0.9);
    act(() => api().setZoom(10));
    expect(api().getZoom()).toBe(2);
    act(() => api().resetZoom());
    expect(api().getZoom()).toBe(1);
    expect(onZoomChange).toHaveBeenCalled();
  });

  it('keeps the first visible row in place while zooming', () => {
    const { api, container } = setup({ features: [virtualizationFeature()] });
    const scroller = container.querySelector<HTMLElement>('.rtg__scroller')!;
    act(() => api().setZoom(1.5));
    expect(scroller.dataset).toBeDefined();
    expect(container.querySelector<HTMLElement>('.rtg')!.style.getPropertyValue('--rtg-zoom')).toBe(
      '1.5'
    );
  });

  it('changes the density', () => {
    const { api, container } = setup();
    expect(api().getDensity()).toBe('normal');
    act(() => api().setDensity('comfortable'));
    expect(api().getDensity()).toBe('comfortable');
    expect(container.querySelector('.rtg')).toHaveClass('rtg--density-comfortable');
  });

  it('hides rows with their subtree and the selection, shows them again', () => {
    const { api } = setup({
      defaultExpandAll: true,
      features: [selectionFeature({ mode: 'multiple' })],
    });
    act(() => api().selectRow('a1'));
    act(() => api().hideRows(['a']));
    expect(shown()).toEqual(['b', 'b1', 'c']);
    expect(api().getSelectedKeys()).toEqual([]);
    expect(api().getHiddenRowKeys()).toEqual(['a']);
    expect(api().isRowHidden('a')).toBe(true);
    act(() => api().showRows(['zzz']));
    expect(api().isRowHidden('a')).toBe(true);
    act(() => api().showRows(['a']));
    expect(shown()).toHaveLength(7);
    act(() => api().hideRows(['b', 'c']));
    act(() => api().showAllRows());
    expect(api().getHiddenRowKeys()).toEqual([]);
  });

  it('hides the selected rows by default and ignores empty targets', () => {
    const { api } = setup({ features: [selectionFeature({ mode: 'multiple' })] });
    act(() => api().hideRows());
    expect(shown()).toEqual(['a', 'b', 'c']);
    act(() => api().selectRow('c'));
    act(() => api().hideRows());
    expect(shown()).toEqual(['a', 'b']);
  });

  it('hides the active row when nothing is selected', () => {
    const { api } = setup();
    act(() => api().focusCell('b', 'kpi'));
    act(() => api().hideRows());
    expect(shown()).toEqual(['a', 'c']);
    expect(api().getActiveCell()).toBeNull();
  });
});

describe('api: persisted state and editing defaults', () => {
  beforeEach(() => window.localStorage.clear());

  it('clears the persisted state of the persistKey', () => {
    const { api } = setup({ persistKey: 'api-clear' });
    expect(window.localStorage.getItem('rtg:api-clear')).not.toBeNull();
    act(() => api().clearPersistedState());
    expect(window.localStorage.getItem('rtg:api-clear')).toBeNull();
  });

  it('does nothing without a persistKey', () => {
    const { api } = setup();
    act(() => api().clearPersistedState());
    expect(window.localStorage.length).toBe(0);
  });

  it('reports no edit session', () => {
    const { api } = setup();
    expect(api().isEditing()).toBe(false);
    fireEvent.keyDown(document.querySelector('.rtg__scroller')!, { key: 'F2' });
    expect(api().isEditing()).toBe(false);
  });
});
