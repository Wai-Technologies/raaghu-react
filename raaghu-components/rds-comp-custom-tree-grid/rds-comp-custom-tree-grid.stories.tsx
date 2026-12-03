import React, { useMemo, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  RdsTreeGrid,
  sortFeature,
  filterFeature,
  columnMenuFeature,
  columnReorderFeature,
  groupFeature,
  pagingFeature,
  resizeFeature,
  selectionFeature,
  editingFeature,
  rowDragFeature,
  footerFeature,
  virtualizationFeature,
  commandColumn,
  clearGridState,
  moveRows,
  type EditMode,
  type GridColumn,
  type RowKey,
  type ToolbarItem,
  type TreeGridApi,
  type ContextMenuEntry,
} from './index';

interface KpiRow {
  id: string;
  parentId: string | null;
  kpi: string;
  owner: string;
  jop: number;
  goal: number;
  ytd: number;
  pspCriteria: string;
}

const KPI_ROWS: KpiRow[] = [
  {
    id: 'CRT',
    parentId: null,
    kpi: 'Customer Resolution Time',
    owner: 'A. Patel',
    jop: -17.3,
    goal: 5.4,
    ytd: -2.3,
    pspCriteria: 'Red 2 in a row',
  },
  {
    id: 'RES_NA',
    parentId: 'CRT',
    kpi: 'Resolution Time CS NA',
    owner: 'B. Chen',
    jop: -12.1,
    goal: 4.8,
    ytd: -1.9,
    pspCriteria: 'Red 2 in a row',
  },
  {
    id: 'CCI',
    parentId: 'RES_NA',
    kpi: 'Case Complexity Index',
    owner: 'C. Gomez',
    jop: -8.4,
    goal: 3.2,
    ytd: 1.1,
    pspCriteria: 'Red 3 in a row',
  },
  {
    id: 'TRS',
    parentId: 'CCI',
    kpi: 'Technical Resolution Score',
    owner: 'D. Singh',
    jop: -15.2,
    goal: 6.1,
    ytd: -3.1,
    pspCriteria: 'Red 2 in a row',
  },
  {
    id: 'FCR',
    parentId: 'RES_NA',
    kpi: 'First Contact Resolution Rate',
    owner: 'E. Novak',
    jop: 4.7,
    goal: 5.0,
    ytd: 2.6,
    pspCriteria: 'Red 2 in a row',
  },
  {
    id: 'RES_EU',
    parentId: 'CRT',
    kpi: 'Resolution Time CS EU',
    owner: 'F. Müller',
    jop: -6.0,
    goal: 4.0,
    ytd: 0.4,
    pspCriteria: 'Red 3 in a row',
  },
  {
    id: 'BACKLOG',
    parentId: null,
    kpi: 'Case Backlog',
    owner: 'G. Rossi',
    jop: 9.8,
    goal: 7.5,
    ytd: 6.2,
    pspCriteria: 'Red 2 in a row',
  },
  {
    id: 'BACKLOG_AGE',
    parentId: 'BACKLOG',
    kpi: 'Backlog Age > 30 days',
    owner: 'H. Kim',
    jop: 2.2,
    goal: 3.0,
    ytd: 2.9,
    pspCriteria: 'Red 3 in a row',
  },
  {
    id: 'OTD',
    parentId: null,
    kpi: 'On-Time Delivery',
    owner: 'I. Okafor',
    jop: 92.4,
    goal: 95.0,
    ytd: 93.1,
    pspCriteria: 'Red 2 in a row',
  },
  {
    id: 'OTD_PLANT1',
    parentId: 'OTD',
    kpi: 'OTD Plant 1',
    owner: 'J. Silva',
    jop: 94.0,
    goal: 95.0,
    ytd: 94.6,
    pspCriteria: 'Red 2 in a row',
  },
  {
    id: 'OTD_PLANT2',
    parentId: 'OTD',
    kpi: 'OTD Plant 2',
    owner: 'K. Larsen',
    jop: 89.7,
    goal: 95.0,
    ytd: 90.2,
    pspCriteria: 'Red 2 in a row',
  },
];

const MAPPING = { rowKey: 'id' as const, parentIdField: 'parentId' };

/** Story grids are only as wide as their columns (plus the border), up to the available width. */
const FIT_WIDTH = 'min(100%, calc(var(--rtg-w-total) + 2 * var(--rds-border-width-thin)))';

const COLUMNS: GridColumn<KpiRow>[] = [
  { field: 'kpi', headerText: 'KPI', width: 280 },
  { field: 'owner', headerText: 'Owner', width: 140 },
  { field: 'jop', headerText: 'JOP', type: 'number', textAlign: 'right', width: 100 },
  { field: 'goal', headerText: 'Goal', type: 'number', textAlign: 'right', width: 100 },
  { field: 'ytd', headerText: 'YTD', type: 'number', textAlign: 'right', width: 100 },
  { field: 'pspCriteria', headerText: 'PSP Criteria', width: 160 },
];

const meta: Meta<typeof RdsTreeGrid> = {
  title: 'Components/Tree Grid',
  component: RdsTreeGrid,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "RdsTreeGrid (v1.8.1): virtualized tree data grid with opt-in features (sort, filter, group, paging, selection, editing, row drag, export). Import from `@waiin/raaghu-react/treegrid`. Every feature is a factory passed in `features`; keep `columns` and `features` memoized. Colours follow the active Raaghu theme, including dark mode. Full API: README.md in `raaghu-components/rds-comp-custom-tree-grid`.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof RdsTreeGrid>;

/** Plain tree: flat data with `parentIdField`, expand/collapse only. */
export const Basic: Story = {
  render: () => (
    <RdsTreeGrid<KpiRow>
      width={FIT_WIDTH}
      data={KPI_ROWS}
      columns={COLUMNS}
      rowKey="id"
      parentIdField="parentId"
      treeColumnField="kpi"
    />
  ),
};

/** Tree lines, frozen first column, zebra rows and grid lines. */
export const TreeLinesAndFrozen: Story = {
  render: () => (
    <RdsTreeGrid<KpiRow>
      width={FIT_WIDTH}
      data={KPI_ROWS}
      columns={COLUMNS}
      rowKey="id"
      parentIdField="parentId"
      treeColumnField="kpi"
      frozenColumns={1}
      treeLines
      enableAltRow
      gridLines="both"
    />
  ),
};

const ALL_FEATURES = [
  sortFeature({ multiSort: true }),
  filterFeature({ ui: 'bar' }),
  columnMenuFeature(),
  columnReorderFeature(),
  resizeFeature(),
  selectionFeature({ mode: 'multiple', checkbox: true, hierarchy: true }),
  editingFeature({ mode: 'row', allowAdding: true, allowDeleting: true, confirmDelete: true }),
  rowDragFeature({ allowReparent: true }),
  footerFeature({ scope: 'roots' }),
];

const ALL_TOOLBAR: ToolbarItem[] = [
  'search',
  'expandAll',
  'collapseAll',
  'add',
  'edit',
  'delete',
  'update',
  'cancel',
  'columnChooser',
  'density',
  'zoom',
  'excelExport',
  'pdfExport',
  'csvExport',
  'print',
];

const showcaseColumn = (field: string) => SHOWCASE_COLUMNS.find((c) => c.field === field)!;

/**
 * Every feature that can run together in one grid: sort, filter bar, column menu, column reorder
 * and resize, frozen tree column with tree lines, checkbox selection, row editing with a command
 * column, row drag and drop, totals footer, toolbar with exports, right-click menu, detail rows
 * and cell templates. Right-click a row and choose "Toggle details" to open its detail row.
 * The toolbar is icon-only (`toolbarVariant="icon"`): hover or focus a button to see its name;
 * switch it to `text` in the controls.
 *
 * Shown in their own stories because they replace or conflict with something here: Grouping
 * (replaces the tree), Paging and Infinite Scroll (replace virtual scrolling), Cell, Batch and
 * Dialog Editing (one edit mode at a time), Cell Range and Clipboard (cell-level selection),
 * Vertical Rows and RTL (change the whole layout), Merged Cells, Persisted State and Imperative API.
 */
export const AllFeatures: Story = {
  args: { toolbarVariant: 'icon' },
  argTypes: { toolbarVariant: { control: 'inline-radio', options: ['icon', 'text'] } },
  render: ({ toolbarVariant }) => {
    const ref = useRef<TreeGridApi<KpiRow>>(null);
    const [data, setData] = useState(KPI_ROWS);
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () => [
        { field: 'kpi', headerText: 'KPI', width: 280, required: true },
        showcaseColumn('owner'),
        { field: 'jop', headerText: 'JOP', type: 'number', textAlign: 'right', width: 100, numberFormat: 'N1', footerAggregate: 'sum' },
        {
          field: 'goal',
          headerText: 'Goal',
          type: 'number',
          textAlign: 'right',
          width: 100,
          numberFormat: 'N1',
          footerAggregate: 'sum',
          validate: (v: unknown) => (Number(v) < 0 ? 'Must be 0 or more' : null),
        },
        { ...showcaseColumn('ytd'), numberFormat: 'N1', footerAggregate: 'sum' },
        { ...showcaseColumn('progress'), allowEditing: false },
        { ...showcaseColumn('status'), allowEditing: false },
        { field: 'pspCriteria', headerText: 'PSP Criteria', width: 160, editOptions: PSP_OPTIONS },
        commandColumn<KpiRow>({ buttons: ['edit', 'delete', 'save', 'cancel'] }),
      ],
      []
    );
    const menu = useMemo<ContextMenuEntry<KpiRow>[]>(
      () => [
        'copy',
        'separator',
        'expandRow',
        'collapseRow',
        {
          id: 'details',
          label: 'Toggle details',
          onClick: ({ rowKey }) => rowKey !== undefined && ref.current?.toggleDetailRow(rowKey),
        },
        'separator',
        { id: 'export', label: 'Export', items: ['excelExport', 'pdfExport', 'csvExport'] },
      ],
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        ref={ref}
        {...TREE}
        data={data}
        columns={columns}
        features={ALL_FEATURES}
        toolbar={ALL_TOOLBAR}
        toolbarVariant={toolbarVariant}
        contextMenuItems={menu}
        exportOptions={{ fileName: 'kpis', title: 'KPI overview' }}
        frozenColumns={1}
        treeLines
        defaultExpandAll
        enableHover
        detailRowHeight={72}
        renderDetailRow={({ row }) => (
          <div style={{ padding: 'var(--rds-spacing-3)' }}>
            <strong>{row.kpi}</strong> is owned by {row.owner}. Goal {row.goal}, YTD {row.ytd} ({row.pspCriteria}).
          </div>
        )}
        onRowSave={({ rowKey, newRow, isNew, parentKey }) =>
          setData((d) =>
            isNew
              ? [...d, { ...newRow, id: newRow.id || `NEW_${Date.now()}`, parentId: (parentKey as string) ?? null }]
              : d.map((r) => (r.id === rowKey ? { ...r, ...newRow } : r))
          )
        }
        onRowDelete={({ rowKeys }) => setData((d) => d.filter((r) => !rowKeys.includes(r.id)))}
        onRowDrop={(args) => setData((d) => moveRows(d, args, MAPPING))}
      />
    );
  },
};

export const Editing: Story = {
  render: () => {
    const [data, setData] = useState(KPI_ROWS);
    const features = useMemo(
      () => [
        selectionFeature({ mode: 'single' }),
        editingFeature({
          mode: 'row',
          allowAdding: true,
          allowDeleting: true,
          confirmDelete: true,
        }),
      ],
      []
    );
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () => COLUMNS.map((c) => (c.field === 'kpi' ? { ...c, required: true } : c)),
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        data={data}
        columns={columns}
        rowKey="id"
        parentIdField="parentId"
        treeColumnField="kpi"
        features={features}
        toolbar={['add', 'edit', 'delete', 'update', 'cancel']}
        toolbarVariant="icon"
        onRowSave={({ rowKey, newRow, isNew, parentKey }) =>
          setData((d) =>
            isNew
              ? [
                  ...d,
                  {
                    ...newRow,
                    id: newRow.id || `NEW_${Date.now()}`,
                    parentId: (parentKey as string) ?? null,
                  },
                ]
              : d.map((r) => (r.id === rowKey ? { ...r, ...newRow } : r))
          )
        }
        onRowDelete={({ rowKeys }) => setData((d) => d.filter((r) => !rowKeys.includes(r.id)))}
      />
    );
  },
};

/** Drag rows to reorder or reparent (drop on the middle of a row = make it a child). */
export const RowDragAndDrop: Story = {
  render: () => {
    const [data, setData] = useState(KPI_ROWS);
    const features = useMemo(
      () => [rowDragFeature({ allowReparent: true }), selectionFeature({ mode: 'multiple' })],
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        data={data}
        columns={COLUMNS}
        rowKey="id"
        parentIdField="parentId"
        treeColumnField="kpi"
        features={features}
        onRowDrop={(args) => setData((d) => moveRows(d, args, MAPPING))}
      />
    );
  },
};

type LazyKpiRow = KpiRow & { hasMore?: boolean };

/** Two children appended for a lazy row once its "fetch" finishes. */
const lazyChildrenOf = (parent: LazyKpiRow): LazyKpiRow[] =>
  [1, 2].map((n) => ({
    ...parent,
    id: `${parent.id}_${n}`,
    parentId: parent.id,
    kpi: `${parent.kpi} · child ${n}`,
    hasMore: false,
  }));

/**
 * Controlled expansion (`expandedKeys` + `onExpandedKeysChange`), the way the Bowler Chart owns
 * its expanded KPIs. The page holds the key list, the buttons change it from outside the grid,
 * and "Supplier Quality" loads its children 800 ms after it is expanded: its key is in the list
 * straight away and the row opens when the children arrive.
 */
export const ControlledExpansion: Story = {
  render: () => {
    const [data, setData] = useState<LazyKpiRow[]>(() => [
      ...KPI_ROWS,
      {
        id: 'SQ',
        parentId: null,
        kpi: 'Supplier Quality (loads children)',
        owner: 'L. Dubois',
        jop: 1.4,
        goal: 2.0,
        ytd: 1.7,
        pspCriteria: 'Red 2 in a row',
        hasMore: true,
      },
    ]);
    const [expandedKeys, setExpandedKeys] = useState<string[]>(['CRT']);
    const loadChildren = (row: LazyKpiRow) =>
      new Promise<void>((resolve) => {
        setTimeout(() => {
          setData((d) => [
            ...d.map((r) => (r.id === row.id ? { ...r, hasMore: false } : r)),
            ...lazyChildrenOf(row),
          ]);
          resolve();
        }, 800);
      });
    const button = (label: string, keys: string[]) => (
      <button type="button" onClick={() => setExpandedKeys(keys)} style={{ marginRight: 8 }}>
        {label}
      </button>
    );
    return (
      <div>
        <div style={{ marginBottom: 8 }}>
          {button('Collapse all', [])}
          {button('Open CRT path', ['CRT', 'RES_NA', 'CCI'])}
          {button('Open roots', ['CRT', 'BACKLOG', 'OTD', 'SQ'])}
        </div>
        <div style={{ marginBottom: 8, fontFamily: 'monospace', fontSize: 12 }}>
          expandedKeys = {JSON.stringify(expandedKeys)}
        </div>
        <RdsTreeGrid<LazyKpiRow>
          width={FIT_WIDTH}
          data={data}
          columns={COLUMNS}
          rowKey="id"
          parentIdField="parentId"
          hasChildrenField="hasMore"
          treeColumnField="kpi"
          expandedKeys={expandedKeys}
          onExpandedKeysChange={setExpandedKeys}
          onLoadChildren={loadChildren}
          toolbar={['expandAll', 'collapseAll']}
          toolbarVariant="icon"
        />
      </div>
    );
  },
};

function buildLargeData(roots: number, childrenPerRoot: number): KpiRow[] {
  const rows: KpiRow[] = [];
  for (let r = 0; r < roots; r++) {
    const rootId = `R${r}`;
    rows.push({
      id: rootId,
      parentId: null,
      kpi: `KPI group ${r + 1}`,
      owner: `Owner ${r % 25}`,
      jop: r % 50,
      goal: 50,
      ytd: (r * 7) % 100,
      pspCriteria: 'Red 2 in a row',
    });
    for (let c = 0; c < childrenPerRoot; c++) {
      rows.push({
        id: `${rootId}_${c}`,
        parentId: rootId,
        kpi: `KPI ${r + 1}.${c + 1}`,
        owner: `Owner ${(r + c) % 25}`,
        jop: (r + c) % 60,
        goal: 50,
        ytd: (r * c) % 100,
        pspCriteria: 'Red 3 in a row',
      });
    }
  }
  return rows;
}

/** 10,000 rows with row virtualization. */
export const LargeDataVirtualized: Story = {
  render: () => {
    const data = useMemo(() => buildLargeData(1000, 9), []);
    const features = useMemo(() => [virtualizationFeature(), sortFeature(), resizeFeature()], []);
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        data={data}
        columns={COLUMNS}
        rowKey="id"
        parentIdField="parentId"
        treeColumnField="kpi"
        features={features}
        toolbar={['expandAll', 'collapseAll', 'search']}
        toolbarVariant="icon"
        height={560}
      />
    );
  },
};

const TREE = { rowKey: 'id', parentIdField: 'parentId', treeColumnField: 'kpi' } as const;

const NUMBER_COLUMNS: GridColumn<KpiRow>[] = COLUMNS.map((c) =>
  c.type === 'number' ? { ...c, numberFormat: 'N1' } : c
);

/** Header-click sort (Shift/Ctrl+click = multi-sort), filter row (`>5`, `1..9`, `=x`, `!x`) and search. */
export const SortingAndFiltering: Story = {
  render: () => {
    const features = useMemo(
      () => [sortFeature({ multiSort: true }), filterFeature({ ui: 'bar', treeMode: 'ancestors' })],
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        {...TREE}
        data={KPI_ROWS}
        columns={NUMBER_COLUMNS}
        features={features}
        defaultSort={[{ field: 'ytd', direction: 'desc' }]}
        defaultExpandAll
        toolbar={['search', 'expandAll', 'collapseAll']}
        toolbarVariant="icon"
      />
    );
  },
};

/** Column menu, column chooser, drag-to-reorder headers, resize and auto-fit. */
export const ColumnMenuAndChooser: Story = {
  render: () => {
    const features = useMemo(
      () => [sortFeature(), filterFeature(), columnMenuFeature(), columnReorderFeature(), resizeFeature()],
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        {...TREE}
        data={KPI_ROWS}
        columns={COLUMNS}
        features={features}
        toolbar={['columnChooser']}
        toolbarVariant="icon"
        contextMenuItems={['autoFit', 'autoFitAll', 'separator', 'sortAscending', 'sortDescending', 'clearSort']}
      />
    );
  },
};

/** Stacked headers, number formats, a cell template and conditional cell styles. */
export const StackedHeadersAndTemplates: Story = {
  render: () => {
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () => [
        { field: 'kpi', headerText: 'KPI', width: 280 },
        { field: 'owner', headerText: 'Owner', width: 150, cell: ({ value }) => <strong>{String(value)}</strong> },
        {
          field: 'performance',
          headerText: 'Performance',
          columns: [
            { field: 'jop', headerText: 'JOP', type: 'number', textAlign: 'right', width: 100, numberFormat: 'N1' },
            { field: 'goal', headerText: 'Goal', type: 'number', textAlign: 'right', width: 100, numberFormat: 'N2' },
            {
              field: 'ytd',
              headerText: 'YTD',
              type: 'number',
              textAlign: 'right',
              width: 100,
              numberFormat: { signDisplay: 'always', maximumFractionDigits: 1 },
              cellStyle: ({ value }) => ({
                color: Number(value) < 0 ? 'var(--rds-error-main)' : 'var(--rds-success-main)',
              }),
            },
          ],
        },
        { field: 'pspCriteria', headerText: 'PSP Criteria', width: 160 },
      ],
      []
    );
    return <RdsTreeGrid<KpiRow> width={FIT_WIDTH} {...TREE} data={KPI_ROWS} columns={columns} defaultExpandAll gridLines="both" />;
  },
};

/** Flat data grouped by PSP criteria. Drag headers into the group panel; group rows show averages. */
export const Grouping: Story = {
  render: () => {
    const features = useMemo(() => [groupFeature({ showGroupPanel: true }), sortFeature()], []);
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () => NUMBER_COLUMNS.map((c) => (c.type === 'number' ? { ...c, aggregate: 'avg' } : c)),
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        rowKey="id"
        treeColumnField={null}
        data={KPI_ROWS}
        columns={columns}
        features={features}
        defaultGroupBy={['pspCriteria']}
      />
    );
  },
};

/** Client paging by root rows: a root and its children stay on one page. */
export const Paging: Story = {
  render: () => {
    const data = useMemo(() => buildLargeData(60, 3), []);
    const features = useMemo(
      () => [pagingFeature({ pageSize: 10, pageSizes: [5, 10, 20], sizeMode: 'roots' }), sortFeature()],
      []
    );
    return <RdsTreeGrid<KpiRow> width={FIT_WIDTH} {...TREE} data={data} columns={COLUMNS} features={features} />;
  },
};

/** Checkbox selection, tri-state through the tree, with a header select-all. */
export const CheckboxSelection: Story = {
  render: () => {
    const [selected, setSelected] = useState<Set<RowKey>>(() => new Set(['FCR']));
    const features = useMemo(() => [selectionFeature({ mode: 'multiple', checkbox: true, hierarchy: true })], []);
    return (
      <div>
        <div style={{ marginBottom: 8, fontFamily: 'monospace', fontSize: 12 }}>
          selected = {JSON.stringify([...selected])}
        </div>
        <RdsTreeGrid<KpiRow>
          width={FIT_WIDTH}
          {...TREE}
          data={KPI_ROWS}
          columns={COLUMNS}
          features={features}
          selectedKeys={selected}
          onSelectionChange={setSelected}
          defaultExpandAll
        />
      </div>
    );
  },
};

/** Cell-range selection by drag, Shift+click or Shift+arrows. Ctrl+C copies the range as TSV. */
export const CellRangeAndClipboard: Story = {
  render: () => {
    const [copied, setCopied] = useState('');
    const features = useMemo(() => [selectionFeature({ mode: 'multiple', unit: 'cell' })], []);
    return (
      <div>
        <RdsTreeGrid<KpiRow>
          width={FIT_WIDTH}
          {...TREE}
          data={KPI_ROWS}
          columns={COLUMNS}
          features={features}
          copyHeaders
          onCopy={({ text }) => setCopied(text)}
          contextMenuItems={['copy', 'copyWithHeaders']}
          defaultExpandAll
        />
        <pre style={{ marginTop: 8, fontSize: 12 }}>{copied || 'Select cells and press Ctrl+C'}</pre>
      </div>
    );
  },
};

const PSP_OPTIONS = [
  { value: 'Red 2 in a row', label: 'Red 2 in a row' },
  { value: 'Red 3 in a row', label: 'Red 3 in a row' },
];

function EditableGrid({ mode }: { mode: EditMode }) {
  const [data, setData] = useState(KPI_ROWS);
  const features = useMemo(
    () => [
      selectionFeature({ mode: 'single' }),
      editingFeature({ mode, allowAdding: true, allowDeleting: true, confirmDelete: true }),
    ],
    [mode]
  );
  const columns = useMemo<GridColumn<KpiRow>[]>(
    () =>
      COLUMNS.map((c) => {
        if (c.field === 'kpi') return { ...c, required: true };
        if (c.field === 'goal') return { ...c, validate: (v: unknown) => (Number(v) < 0 ? 'Must be 0 or more' : null) };
        if (c.field === 'pspCriteria') return { ...c, editOptions: PSP_OPTIONS };
        return c;
      }),
    []
  );
  const toolbar: ToolbarItem[] =
    mode === 'batch' ? ['add', 'delete', 'update', 'cancel'] : ['add', 'edit', 'delete', 'update', 'cancel'];
  return (
    <RdsTreeGrid<KpiRow>
      width={FIT_WIDTH}
      {...TREE}
      data={data}
      columns={columns}
      features={features}
      toolbar={toolbar}
      toolbarVariant="icon"
      defaultExpandAll
      onRowSave={({ rowKey, newRow, isNew, parentKey }) =>
        setData((d) =>
          isNew
            ? [...d, { ...newRow, id: newRow.id || `NEW_${Date.now()}`, parentId: (parentKey as string) ?? null }]
            : d.map((r) => (r.id === rowKey ? { ...r, ...newRow } : r))
        )
      }
      onBatchSave={({ changed, deleted, added }) =>
        setData((d) => {
          const removed = new Set(deleted.map((x) => x.rowKey));
          const updates = new Map(changed.map((x) => [x.rowKey, x.newRow]));
          return [
            ...d.filter((r) => !removed.has(r.id)).map((r) => updates.get(r.id) ?? r),
            ...added.map((a, i) => ({ ...a.row, id: `NEW_${Date.now()}_${i}`, parentId: (a.parentKey as string) ?? null })),
          ];
        })
      }
      onRowDelete={({ rowKeys }) => setData((d) => d.filter((r) => !rowKeys.includes(r.id)))}
    />
  );
}

/** Cell editing: Enter or blur saves, Tab moves to the next editable cell. */
export const CellEditing: Story = { render: () => <EditableGrid mode="cell" /> };

/** Batch editing: edits stay highlighted until Update; Cancel discards them. */
export const BatchEditing: Story = { render: () => <EditableGrid mode="batch" /> };

/** Dialog editing: a form generated from the editable columns. */
export const DialogEditing: Story = { render: () => <EditableGrid mode="dialog" /> };

/** Edit / Delete (Save / Cancel while editing) buttons in every row. */
export const CommandColumn: Story = {
  render: () => {
    const [data, setData] = useState(KPI_ROWS);
    const features = useMemo(() => [editingFeature({ mode: 'row', allowDeleting: true })], []);
    const columns = useMemo(() => [...COLUMNS, commandColumn<KpiRow>({ buttons: ['edit', 'delete', 'save', 'cancel'] })], []);
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        {...TREE}
        data={data}
        columns={columns}
        features={features}
        defaultExpandAll
        onRowSave={({ rowKey, newRow }) => setData((d) => d.map((r) => (r.id === rowKey ? newRow : r)))}
        onRowDelete={({ rowKeys }) => setData((d) => d.filter((r) => !rowKeys.includes(r.id)))}
      />
    );
  },
};

/** Sticky totals footer for root rows and a summary row under each expanded parent. */
export const FooterAndSummaries: Story = {
  render: () => {
    const features = useMemo(() => [footerFeature({ scope: 'roots', childSummary: true })], []);
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () => NUMBER_COLUMNS.map((c) => (c.type === 'number' ? { ...c, aggregate: 'avg', footerAggregate: 'sum' } : c)),
      []
    );
    return <RdsTreeGrid<KpiRow> width={FIT_WIDTH} {...TREE} data={KPI_ROWS} columns={columns} features={features} defaultExpandAll />;
  },
};

/** Toolbar exports (Excel, PDF, CSV, print) and a right-click menu with built-in and custom items. */
export const ToolbarContextMenuAndExport: Story = {
  render: () => {
    const [last, setLast] = useState('Right-click a row');
    const features = useMemo(
      () => [
        sortFeature(),
        selectionFeature({ mode: 'multiple' }),
        editingFeature({ mode: 'row', allowAdding: true, allowDeleting: true }),
      ],
      []
    );
    const menu = useMemo<ContextMenuEntry<KpiRow>[]>(
      () => [
        'copy',
        'separator',
        'expandRow',
        'collapseRow',
        'separator',
        { id: 'owner', label: 'Show owner', onClick: ({ row }) => setLast(`Owner: ${row?.owner ?? '-'}`) },
        { id: 'export', label: 'Export', items: ['excelExport', 'pdfExport', 'csvExport'] },
      ],
      []
    );
    return (
      <div>
        <RdsTreeGrid<KpiRow>
          width={FIT_WIDTH}
          {...TREE}
          data={KPI_ROWS}
          columns={NUMBER_COLUMNS}
          features={features}
          toolbar={['search', 'expandAll', 'collapseAll', 'excelExport', 'pdfExport', 'csvExport', 'print']}
          toolbarVariant="icon"
          contextMenuItems={menu}
          exportOptions={{ fileName: 'kpis', title: 'KPI overview' }}
        />
        <div style={{ marginTop: 8, fontSize: 12 }}>{last}</div>
      </div>
    );
  },
};

/** Full-width detail row under a row; toggled from a cell button via `ref.toggleDetailRow(key)`. */
export const DetailRows: Story = {
  render: () => {
    const ref = useRef<TreeGridApi<KpiRow>>(null);
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () => [
        {
          field: 'details',
          headerText: '',
          width: 90,
          cell: ({ rowKey }) => (
            <button type="button" onClick={() => ref.current?.toggleDetailRow(rowKey)}>
              Details
            </button>
          ),
        },
        ...COLUMNS,
      ],
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        ref={ref}
        {...TREE}
        data={KPI_ROWS}
        columns={columns}
        defaultDetailRowKeys={['CRT']}
        detailRowHeight={72}
        renderDetailRow={({ row }) => (
          <div style={{ padding: 12 }}>
            <strong>{row.kpi}</strong> is owned by {row.owner}. Goal {row.goal}, YTD {row.ytd} ({row.pspCriteria}).
          </div>
        )}
      />
    );
  },
};

/** Merged cells: `colSpan` joins Goal and YTD for a KPI that has no goal yet. */
export const MergedCells: Story = {
  render: () => {
    const data = useMemo(() => KPI_ROWS.map((r) => (r.id === 'BACKLOG_AGE' ? { ...r, goal: 0 } : r)), []);
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () =>
        COLUMNS.map((c) =>
          c.field === 'goal'
            ? {
                ...c,
                colSpan: ({ row }) => (row.goal === 0 ? 2 : 1),
                format: (v, row) => (row.goal === 0 ? 'Goal not set' : String(v)),
              }
            : c
        ),
      []
    );
    return <RdsTreeGrid<KpiRow> width={FIT_WIDTH} {...TREE} data={data} columns={columns} gridLines="both" defaultExpandAll />;
  },
};

/** Zoom (toolbar or Ctrl/Cmd+wheel), row density, and hide / unhide rows from the context menu. */
export const ZoomDensityAndHiddenRows: Story = {
  render: () => (
    <RdsTreeGrid<KpiRow>
      width={FIT_WIDTH}
      {...TREE}
      data={KPI_ROWS}
      columns={COLUMNS}
      toolbar={['zoom', 'density', 'hiddenRows']}
      toolbarVariant="icon"
      contextMenuItems={['hideRow', 'showAllRows', 'separator', 'zoomIn', 'zoomOut', 'resetZoom']}
      wheelZoom
      defaultExpandAll
    />
  ),
};

/** Infinite scroll: `onLoadMore` appends rows while `hasMore` is true. */
export const InfiniteScroll: Story = {
  render: () => {
    const [data, setData] = useState(() => buildLargeData(20, 0));
    const features = useMemo(() => [virtualizationFeature()], []);
    const loadMore = () =>
      new Promise<void>((resolve) =>
        setTimeout(() => {
          setData((d) => [...d, ...buildLargeData(d.length + 20, 0).slice(d.length)]);
          resolve();
        }, 600)
      );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        {...TREE}
        data={data}
        columns={COLUMNS}
        features={features}
        onLoadMore={loadMore}
        hasMore={data.length < 200}
        height={400}
      />
    );
  },
};

/** Imperative API through `ref`: levels, scrolling, selection, sort and search. */
export const ImperativeApi: Story = {
  render: () => {
    const ref = useRef<TreeGridApi<KpiRow>>(null);
    const [log, setLog] = useState('');
    const features = useMemo(() => [selectionFeature({ mode: 'multiple' }), sortFeature(), filterFeature()], []);
    const actions: Array<[string, () => void]> = [
      ['Expand to level 1', () => ref.current?.expandToLevel(1)],
      ['Collapse all', () => ref.current?.collapseAll()],
      ['Scroll to TRS', () => ref.current?.scrollToRow('TRS', 'center')],
      ['Select all', () => ref.current?.selectAll()],
      ['Show selected keys', () => setLog(JSON.stringify(ref.current?.getSelectedKeys()))],
      ['Sort by YTD', () => ref.current?.setSort([{ field: 'ytd', direction: 'asc' }])],
      ['Search "OTD"', () => ref.current?.search('OTD')],
      ['Clear search', () => ref.current?.search('')],
    ];
    return (
      <div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          {actions.map(([label, run]) => (
            <button key={label} type="button" onClick={run}>
              {label}
            </button>
          ))}
        </div>
        <div style={{ marginBottom: 8, fontFamily: 'monospace', fontSize: 12 }}>{log}</div>
        <RdsTreeGrid<KpiRow> width={FIT_WIDTH} ref={ref} {...TREE} data={KPI_ROWS} columns={COLUMNS} features={features} />
      </div>
    );
  },
};

const RTL_FEATURES = [filterFeature()];

/** Right-to-left layout with translated UI text (`localeText`). */
export const RtlAndLocale: Story = {
  render: () => (
    <RdsTreeGrid<KpiRow>
      width={FIT_WIDTH}
      {...TREE}
      data={KPI_ROWS}
      columns={COLUMNS}
      enableRtl
      localeText={{ search: 'Buscar', expandAll: 'Expandir todo', collapseAll: 'Contraer todo', noRecords: 'Sin registros' }}
      toolbar={['search', 'expandAll', 'collapseAll']}
      toolbarVariant="icon"
      features={RTL_FEATURES}
    />
  ),
};

const PERSIST_KEY = 'rds-tree-grid-story';

/** Sort, column widths, zoom and density survive a reload (`persistKey`, saved in localStorage). */
export const PersistedState: Story = {
  render: () => {
    const [version, setVersion] = useState(0);
    const features = useMemo(() => [sortFeature(), resizeFeature(), columnMenuFeature()], []);
    return (
      <div>
        <button
          type="button"
          style={{ marginBottom: 8 }}
          onClick={() => {
            clearGridState(PERSIST_KEY);
            setVersion((v) => v + 1);
          }}
        >
          Reset saved state
        </button>
        <RdsTreeGrid<KpiRow>
          width={FIT_WIDTH}
          key={version}
          {...TREE}
          data={KPI_ROWS}
          columns={COLUMNS}
          features={features}
          persistKey={PERSIST_KEY}
          toolbar={['zoom', 'density']}
          toolbarVariant="icon"
        />
      </div>
    );
  },
};

/** Label / value cards per row for narrow screens (`rowRenderingMode="vertical"`). */
export const VerticalRows: Story = {
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <RdsTreeGrid<KpiRow> {...TREE} data={KPI_ROWS} columns={COLUMNS} rowRenderingMode="vertical" height={520} />
    </div>
  ),
};

/** Loading state and the empty message. */
export const LoadingAndEmpty: Story = {
  render: () => {
    const [loading, setLoading] = useState(true);
    return (
      <div>
        <button type="button" style={{ marginBottom: 8 }} onClick={() => setLoading((l) => !l)}>
          Toggle loading
        </button>
        <RdsTreeGrid<KpiRow> width={FIT_WIDTH} {...TREE} data={[]} columns={COLUMNS} loading={loading} emptyMessage="No KPIs yet" height={240} />
      </div>
    );
  },
};

type Status = { label: string; tone: 'success' | 'warning' | 'error' };

const progressOf = (row: KpiRow) => Math.max(0, Math.min(1, row.ytd / row.goal));

const statusOf = (row: KpiRow): Status => {
  const progress = progressOf(row);
  if (progress >= 0.9) return { label: 'On track', tone: 'success' };
  if (progress >= 0.3) return { label: 'At risk', tone: 'warning' };
  return { label: 'Off track', tone: 'error' };
};

const toneText = (tone: Status['tone']) =>
  `color-mix(in srgb, var(--rds-${tone}-main) 70%, var(--rds-text-primary))`;

const initials = (name: string) =>
  name
    .replace(/\./g, '')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const SHOWCASE_COLUMNS: GridColumn<KpiRow>[] = [
  { field: 'kpi', headerText: 'KPI', width: 280 },
  {
    field: 'owner',
    headerText: 'Owner',
    width: 160,
    cell: ({ value }) => (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rds-spacing-sm)' }}>
        <span
          aria-hidden
          style={{
            display: 'inline-grid',
            placeItems: 'center',
            width: 'var(--rds-size-lg)',
            height: 'var(--rds-size-lg)',
            borderRadius: 'var(--rds-border-radius-full)',
            fontSize: 'var(--rds-font-size-2xs)',
            fontWeight: 'var(--rds-font-weight-semibold)',
            color: 'var(--rds-primary-main)',
            background: 'color-mix(in srgb, var(--rds-primary-main) 14%, transparent)',
          }}
        >
          {initials(String(value))}
        </span>
        {String(value)}
      </span>
    ),
  },
  { field: 'goal', headerText: 'Goal', type: 'number', textAlign: 'right', width: 90, numberFormat: 'N1' },
  {
    field: 'ytd',
    headerText: 'YTD',
    type: 'number',
    textAlign: 'right',
    width: 110,
    cell: ({ row }) => {
      const up = row.ytd >= 0;
      return (
        <span
          style={{
            color: toneText(up ? 'success' : 'error'),
            fontWeight: 'var(--rds-font-weight-semibold)',
          }}
        >
          {up ? '▲' : '▼'} {row.ytd.toFixed(1)}
        </span>
      );
    },
  },
  {
    field: 'progress',
    headerText: 'YTD vs Goal',
    width: 170,
    allowSorting: false,
    valueGetter: progressOf,
    cell: ({ row }) => {
      const pct = Math.round(progressOf(row) * 100);
      const tone = statusOf(row).tone;
      return (
        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--rds-spacing-sm)', width: '100%' }}>
          <span
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${row.kpi} progress`}
            style={{
              flex: 1,
              height: 'var(--rds-spacing-compact)',
              borderRadius: 'var(--rds-border-radius-pill)',
              background: 'color-mix(in srgb, var(--rds-text-primary) 10%, transparent)',
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                display: 'block',
                width: `${pct}%`,
                height: '100%',
                borderRadius: 'inherit',
                background: `var(--rds-${tone}-main)`,
              }}
            />
          </span>
          <span style={{ minWidth: 'var(--rds-size-xl)', textAlign: 'right' }}>{pct}%</span>
        </span>
      );
    },
  },
  {
    field: 'status',
    headerText: 'Status',
    width: 130,
    valueGetter: (row) => statusOf(row).label,
    cell: ({ row }) => {
      const { label, tone } = statusOf(row);
      return (
        <span
          style={{
            padding: 'var(--rds-spacing-xxs) var(--rds-spacing-sm)',
            borderRadius: 'var(--rds-border-radius-pill)',
            fontSize: 'var(--rds-font-size-xs)',
            fontWeight: 'var(--rds-font-weight-semibold)',
            color: toneText(tone),
            background: `color-mix(in srgb, var(--rds-${tone}-main) 14%, transparent)`,
          }}
        >
          {label}
        </span>
      );
    },
  },
];

const SHOWCASE_FEATURES = [
  sortFeature(),
  selectionFeature({ mode: 'multiple', checkbox: true, hierarchy: true }),
  footerFeature({ scope: 'roots' }),
];

/** The default Raaghu look with cell templates: owner avatars, trend arrows, progress bars and status chips. */
export const RaaghuStyleShowcase: Story = {
  name: 'Raaghu Style Showcase',
  render: () => {
    const columns = useMemo<GridColumn<KpiRow>[]>(
      () => SHOWCASE_COLUMNS.map((c) => (c.field === 'goal' ? { ...c, footerAggregate: 'sum' } : c)),
      []
    );
    return (
      <RdsTreeGrid<KpiRow>
        width={FIT_WIDTH}
        {...TREE}
        data={KPI_ROWS}
        columns={columns}
        features={SHOWCASE_FEATURES}
        toolbar={['search', 'expandAll', 'collapseAll', 'density']}
        toolbarVariant="icon"
        defaultExpandAll
        enableHover
      />
    );
  },
};
