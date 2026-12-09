# RdsTreeGrid

> **Version 1.6.0** (see `CHANGELOG.md`, including the defaults that changed in 1.4.0, the
> Bowler Chart props added in 1.5.0 and controlled expansion added in 1.6.0). Lives at
> `raaghu-components/rds-comp-custom-tree-grid/` and is exported from the
> `@waiin/raaghu-react/treegrid` subpath (theme bridge: `../rds-comp-custom-tree-grid-theme`).

In-house tree data grid that replaces Syncfusion TreeGrid. React 19 + MUI (menus, dialogs,
pager) + dnd-kit (row drag). No paid or third-party grid code. Every feature is opt-in, so a
simple grid stays small.

- Syncfusion → RdsTreeGrid map: the cheat-sheet under [API](#syncfusion--rdstreegrid-cheat-sheet)
- Try it: `npm run storybook` → **Components / Tree Grid**

## Quick start

```tsx
import {
  RdsTreeGrid,
  sortFeature,
  resizeFeature,
  virtualizationFeature,
  type GridColumn,
  type TreeGridApi,
} from '@waiin/raaghu-react/treegrid';

// Module-level (or useMemo) — keep these stable between renders.
const FEATURES = [sortFeature(), resizeFeature(), virtualizationFeature()];

function KpiGrid({ rows }: { rows: KpiRow[] }) {
  const ref = useRef<TreeGridApi<KpiRow>>(null);
  const columns = useMemo<GridColumn<KpiRow>[]>(
    () => [
      { field: 'kpi', headerText: 'KPI', width: 240 },
      {
        field: 'owner',
        headerText: 'Owner',
        width: 130,
        cell: ({ row }) => <OwnerPill row={row} />,
      },
      { field: 'ytd', headerText: 'YTD', type: 'number', textAlign: 'right' },
    ],
    []
  );
  return (
    <RdsTreeGrid<KpiRow>
      ref={ref}
      data={rows}
      columns={columns}
      rowKey="id"
      childrenField="subtasks" // or: parentIdField="parentId"
      treeColumnField="kpi"
      frozenColumns={2}
      features={FEATURES}
      height={600}
    />
  );
}
```

The grid never mutates `data`. Edits, drops and deletes are reported as events; you update
your data and the grid keeps expansion, selection and scroll by row key.

## Features

| Factory / prop                                                                    | What it adds                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sortFeature({ multiSort, mode })`                                                | Header-click sort (Shift/Ctrl = multi), tree-aware, natural order                                                                                                                                                                |
| `filterFeature({ ui: 'bar', treeMode, mode })`                                    | `filter` prop / `setFilter()` / `search()`: 14 operators, free-text search; `ui: 'bar'` = filter row (`>5`, `1..9`, `=x`, `!x`)                                                                                                  |
| `columnMenuFeature()`                                                             | ⋮ per header: sort, Filter… (condition or Excel-style value list), group, hide, column chooser                                                                                                                                   |
| `groupFeature({ showGroupPanel })`                                                | `groupBy` prop, multi-level with `aggregate`; panel = drag headers to group                                                                                                                                                      |
| `columnReorderFeature()`                                                          | Drag headers to reorder (`columnOrder` / `onColumnOrderChange`)                                                                                                                                                                  |
| `pagingFeature({ pageSize, sizeMode: 'rows' \| 'roots', mode })`                  | MUI pager, client or server (`totalCount`)                                                                                                                                                                                       |
| `virtualizationFeature({ overscanRows, columnVirtualization, dynamicRowHeight })` | Renders only visible rows/columns                                                                                                                                                                                                |
| `resizeFeature()`                                                                 | Drag-to-resize columns                                                                                                                                                                                                           |
| `selectionFeature({ mode: 'single' \| 'multiple' })`                              | Click / Ctrl / Shift selection, Space and Shift+arrows                                                                                                                                                                           |
| `editingFeature({ mode, trigger, allowAdding, allowDeleting, confirmDelete })`    | `row` / `cell` / `batch` / `dialog` editing, add & delete (see below)                                                                                                                                                            |
| `rowDragFeature({ allowReparent, handleColumn, multiRow, expandOnHoverMs })`      | dnd-kit row drag & drop (see below)                                                                                                                                                                                              |
| `footerFeature({ scope: 'roots' \| 'leaves' \| 'all' })`                          | Sticky totals row from `column.footerAggregate` / `column.footer`                                                                                                                                                                |
| `toolbar={[...]}`                                                                 | `'add' 'edit' 'delete' 'update' 'cancel' 'search' 'expandAll' 'collapseAll' 'indent' 'outdent' 'columnChooser' 'excelExport' 'pdfExport' 'csvExport' 'print'` + your nodes                                                       |
| `renderDetailRow` + `detailRowKeys`                                               | Full-width detail row under a row (`toggleDetailRow(key)`)                                                                                                                                                                       |
| `isFullWidthRow` + `renderFullWidthRow`                                           | A data row rendered as one viewport-pinned cell                                                                                                                                                                                  |
| `keyboardNavigation` (default on)                                                 | Arrows, Home/End, PageUp/Down, F2 edit, Enter next row, Esc, Tab, Space, Ctrl+A, Delete, Ctrl+↓/↑ all, Ctrl+Shift+↓/↑ row                                                                                                        |
| `selectionFeature({ checkbox, hierarchy, unit: 'row' \| 'cell' \| 'both' })`      | Checkbox column (tri-state through the tree, header select-all); cell ranges by drag, Shift+click or Shift+arrows                                                                                                                |
| `footerFeature({ childSummary: true })`                                           | Summary row under each expanded parent from `column.aggregate`                                                                                                                                                                   |
| `rowDragFeature({ dropGroup })` + `onRowDragOut`                                  | Drag rows between grids that share a `dropGroup`; insert them with `insertRows()`                                                                                                                                                |
| `contextMenuItems`                                                                | Right-click menu: built-in ids (copy, edit, delete, addAbove/Below/Child, indent, outdent, sort, autoFit, exports, print) + custom, sub-menus                                                                                    |
| `commandColumn({ buttons })`                                                      | Edit / Delete / Save / Cancel buttons per row                                                                                                                                                                                    |
| Column `columns: [...]`                                                           | Stacked (grouped) headers                                                                                                                                                                                                        |
| Column `numberFormat` / `dateFormat`                                              | `'N2'`, `'C2'`, `'C0:EUR'`, `'P1'` or `Intl` options; also used by totals and Excel                                                                                                                                              |
| Column `rowSpan(ctx)` / `colSpan(ctx)`                                            | Merged cells                                                                                                                                                                                                                     |
| `frozenRows`                                                                      | First N rows stay under the header                                                                                                                                                                                               |
| `clipMode`, `textWrap`, `enableAltRow`, `gridLines`                               | Ellipsis + tooltip on cut-off text, wrapped rows, zebra rows, cell borders                                                                                                                                                       |
| `rowTemplate` / `rowRenderingMode: 'vertical'`                                    | Your own row markup / label-value cards for narrow screens                                                                                                                                                                       |
| `enableRtl` + `localeText`                                                        | Right-to-left layout and translated UI text (`DEFAULT_LOCALE_TEXT` lists every key)                                                                                                                                              |
| `copyHeaders` + `onCopy`                                                          | Ctrl+C copies rows or a cell range as TSV (Shift toggles headers); Ctrl+V pastes into editable cells                                                                                                                             |
| `hasChildrenField` + `onLoadChildren`                                             | Load child rows from the server when a row is first expanded                                                                                                                                                                     |
| `onLoadMore` + `hasMore`                                                          | Infinite scroll                                                                                                                                                                                                                  |
| `getFilterValues(field)`                                                          | Filter value list from the server                                                                                                                                                                                                |
| `persistKey`                                                                      | Remember sort, filter, grouping, page, column state, zoom, density and hidden rows in localStorage                                                                                                                               |
| `expandedField`                                                                   | Initial expand state from the data                                                                                                                                                                                               |
| `expandedKeys` / `defaultExpandedKeys` / `onExpandedKeysChange`                   | Controlled or uncontrolled expansion. Controlled keys may name rows whose children are not loaded yet; every toggle, keyboard expand, `expandAll` and `scrollToRow` reveal is reported as the full key list                      |
| `zoom` / `defaultZoom` / `onZoomChange`, `wheelZoom`                              | 50–200% zoom of widths, row heights, text and padding; toolbar `'zoom'`; Ctrl/⌘+wheel; `ref.zoomIn()` / `zoomOut()` / `resetZoom()`                                                                                              |
| `density` / `defaultDensity` / `onDensityChange`                                  | `compact` (28px rows) · `normal` (36px) · `comfortable` (44px); a custom `rowHeight` scales the same way; toolbar `'density'`                                                                                                    |
| `hiddenRowKeys` / `defaultHiddenRowKeys` / `onHiddenRowKeysChange`                | Hide / unhide rows (a hidden parent hides its subtree); `ref.hideRows()` / `showRows()` / `showAllRows()`; menu `'hideRow'` / `'showAllRows'`; toolbar `'hiddenRows'`                                                            |
| `virtualizationFeature({ maxScrollHeight })`                                      | Scroll scaling past ~400k rows (default cap 15M px): every row of 1M+ stays reachable, wheel moves one-to-one                                                                                                                    |
| `treeLines` (`true` / `'dashed'` / `'solid'`), `<TreeLines>`                      | Dashed connector lines (│ ├ └ + drop under expanded parents) in the tree column; or in any cell via `<TreeLines {...ctx} step origin />` with `ctx.isLastSibling` / `ctx.treeGuides` (the Bowler draws them in its Actions rail) |

`mode: 'server'` on sort/filter/paging makes the grid only emit `onSortChange` /
`onFilterChange` / `onPageChange` so the API can do the work.

### Editing

```tsx
const features = useMemo(() => [editingFeature({ mode: 'row', allowAdding: true, allowDeleting: true })], []);

const columns: GridColumn<Kpi>[] = [
  { field: 'kpi', headerText: 'KPI', required: true },
  { field: 'goal', headerText: 'Goal', type: 'number', validate: (v) => (Number(v) < 0 ? 'Must be ≥ 0' : null) },
  { field: 'status', headerText: 'Status', editOptions: [{ value: 'ok', label: 'On track' }, …] },
  { field: 'owner', headerText: 'Owner', editor: ({ value, onChange }) => <OwnerPicker value={value} onChange={onChange} /> },
  { field: 'category', allowEditing: false },            // or (row) => row.canEdit
];

<RdsTreeGrid
  features={features}
  onEditStart={({ row }) => row.locked !== true}         // false = block (Syncfusion actionBegin cancel)
  onRowSave={async ({ rowKey, newRow, changes, isNew, parentKey }) => {
    await api.save(newRow);                              // reject / return false → editor stays open
    setData((d) => replaceRow(d, rowKey, newRow));
  }}
  onRowDelete={({ rowKeys }) => setData((d) => removeRows(d, rowKeys))}
  onBatchSave={({ changed, deleted }) => …}             // mode: 'batch'
  …
/>
```

- **row**: double-click (or `trigger: 'click'`, F2; Enter with `enterStartsEdit`) edits the row; Enter / clicking another
  row saves, Escape cancels.
- **cell**: one cell; Enter / blur saves; Tab / Shift+Tab move to the next editable cell.
- **batch**: cell edits stay pending (highlighted) until `saveBatch()` / toolbar Update;
  deletes are marked; `cancelBatch()` discards.
- **dialog**: MUI form generated from the editable columns.
- `ref.addRow(defaults, { parentKey })` opens the add form in every mode.
- Values are parsed once on save (number text → number, date input → the column's date type).

### Row drag & drop

```tsx
<RdsTreeGrid
  features={[rowDragFeature(), selectionFeature({ mode: 'multiple' })]}
  canDrop={({ targetRow, position }) => !(position === 'inside' && targetRow.locked)}
  onRowDrop={(args) =>
    setData((d) => moveRows(d, args, { rowKey: 'id', childrenField: 'subtasks' }))
  }
  renderDragPreview={(rows) => <KpiChip row={rows[0]} count={rows.length} />}
/>
```

Drop on the top / bottom quarter of a row = before / after; middle = inside (reparent, set
`allowReparent: false` to only reorder). For your own placement (seams, band ratios, a drop zone
under the last row) use the `dropPosition` prop and `rowDragFeature({ dropBelowLastRow: true })`:

```tsx
<RdsTreeGrid
  features={[rowDragFeature({ dropBelowLastRow: true })]}
  dropPosition={({ relativeY, belowLastRow, targetKey }) =>
    belowLastRow
      ? { targetKey: lastRootKey, position: 'after' }
      : relativeY < 0.35
        ? 'before'
        : relativeY > 0.65
          ? 'after'
          : 'inside'
  }
  canDrop={(args) => bowlerPlacementAllowed(args)} // your rules, unchanged
  onRowDrop={(args) => setData((d) => moveRows(d, args, mapping))}
/>
```

`args.index` is always an index into your data's sibling list (source order), so
`moveRows` / `insertRows` place rows correctly even when siblings are filtered out or hidden. Dropping into its own subtree is blocked. Dragging a
selected row drags every selected row. `moveRows()` applies the move to nested or flat data.
To use your own handle (e.g. a six-dot icon in an Actions column), pass
`rowDragFeature({ handleColumn: false })` and render `<RowDragHandle rowKey={ctx.rowKey} />`.

### Export

```tsx
await ref.current.exportToExcel({ fileName: 'kpis', scope: 'all' }); // view | page | all | selected
await ref.current.exportToPdf({ title: 'KPI bowler', orientation: 'landscape' });
await ref.current.exportToCsv();
```

Exports follow column order, visibility, filter, sort, tree indent, group rows and the footer.
Numbers and dates stay typed in Excel; templated cells export `column.exportValue(row)` or the
`format` text. `exceljs` and `jspdf` load on the first export only.

### Zoom, density and hidden rows

```tsx
<RdsTreeGrid
  toolbar={['zoom', 'density', 'hiddenRows']}
  contextMenuItems={['hideRow', 'showAllRows', 'separator', 'zoomIn', 'zoomOut', 'resetZoom']}
  wheelZoom // Ctrl/⌘ + wheel over the grid
  persistKey="bowler" // zoom, density and hidden rows survive a reload
  hiddenRowKeys={hidden} // optional: control it (e.g. hidden flags from the API)
  onHiddenRowKeysChange={(keys) => saveHidden([...keys])}
  …
/>
```

- **Zoom** scales column widths and row heights in the layout maths and text / padding / toggles
  through `--rtg-zoom`. Stored widths stay at 100%: `getColumnWidths()`, resize events, exports
  and `persistKey` never see zoomed values. The first visible row stays in place when zooming.
- **Density** changes row height and cell padding only.
- **Hidden rows** leave the view, selection, select-all, footer totals and view exports. Keys
  that are not in `data` yet are kept (rows that load later stay hidden).

## Imperative API (`ref`)

Tree: `expandByKey`, `collapseByKey`, `toggleByKey`, `expandAll`, `collapseAll`, `isExpanded`,
`getExpandedKeys` · Records: `getCurrentViewRecords`, `getVisibleRows`, `getRowByKey`,
`getParentKey`, `getRowIndexByKey`, `getRowElement` · Scroll: `scrollToRow` (expands ancestors,
changes page), `scrollToTop`, `getScrollState`, `restoreScroll` · Columns: `getColumnByField`,
`getColumnLayout`, `getColumnWidths`, `setColumnWidth`, `resetColumnWidths`, `getColumnOrder`,
`setColumnOrder`, `setColumnVisible`, `resetColumns`, `openColumnChooser` · Data: `setSort`,
`clearSort`, `setFilter`, `clearFilter`, `search`, `setGroupBy`, `setPage` · Selection:
`selectRow`, `selectAll`, `clearSelection`, `getSelectedKeys`, `getSelectedRecords` · Focus:
`getActiveCell`, `focusCell` · Detail: `toggleDetailRow`, `getDetailRowKeys` · Editing:
`startEdit`, `endEdit`, `cancelEdit`, `isEditing`, `addRow`, `deleteRows`, `saveBatch`,
`cancelBatch`, `getBatchChanges` · Export: `exportToExcel`, `exportToPdf`, `exportToCsv`,
`getExportSnapshot`, `print` · Levels: `expandAtLevel`, `collapseAtLevel`, `expandToLevel` ·
Tree edits: `indentRows`, `outdentRows` · Cells & clipboard: `getSelectedCells`, `selectCells`,
`copySelection`, `paste` · Columns: `autoFitColumns` · State: `clearPersistedState` · View:
`getZoom`, `setZoom`, `zoomIn`, `zoomOut`, `resetZoom`, `getDensity`, `setDensity` · Hidden
rows: `hideRows`, `showRows`, `showAllRows`, `getHiddenRowKeys`, `isRowHidden` · `refresh`,
`getElement`.

### Syncfusion → RdsTreeGrid cheat-sheet

| Syncfusion                                                            | RdsTreeGrid                                                     |
| --------------------------------------------------------------------- | --------------------------------------------------------------- |
| `<Inject services={[Sort, Resize]} />`                                | `features={[sortFeature(), resizeFeature()]}`                   |
| `<ColumnDirective field="kpi" template={fn} headerTemplate={html} />` | `{ field: 'kpi', cell: fn, header: () => <JSX /> }`             |
| `treeColumnIndex={2}`                                                 | `treeColumnField="kpi"`                                         |
| `queryCellInfo={(args) => args.cell.classList.add(...)}`              | `cellClassName: (ctx) => ...` on the column                     |
| `editSettings={{ mode: 'Row' }}` + `actionBegin`                      | `editingFeature({ mode: 'row' })` + `onEditStart` / `onRowSave` |
| `allowRowDragAndDrop` + `rowDrop`                                     | `rowDragFeature()` + `onRowDrop` + `moveRows()`                 |
| `toolbar={['Add', 'ExcelExport']}`                                    | `toolbar={['add', 'excelExport']}`                              |
| `recordDoubleClick` / `dataBound`                                     | `onRowDoubleClick` / `onDataBound`                              |
| `treeGridRef.current.expandByKey(id)`                                 | `ref.current.expandByKey(id)`                                   |

## Performance

Measured on the production build in Chrome, 100k rows × 32 columns, 3-level tree
(playground → `#bench`), developer laptop, clean runs. Timings roughly double while
the machine is busy.

| Action                         | Result (action → painted)                                       |
| ------------------------------ | --------------------------------------------------------------- |
| First render                   | 118–129 ms                                                      |
| Expand all → 100k visible rows | 45–76 ms                                                        |
| Collapse all                   | 22–32 ms                                                        |
| Sort (numeric / text)          | 87–104 / 126–179 ms                                             |
| Filter / clear filter          | 77–124 / 122–159 ms                                             |
| Scroll, 400 px per frame       | median 17–23 ms, p95 21–42 ms (only 32 row elements in the DOM) |

One million flat rows × 4 columns (playground → `#view`, tick "1,000,000 flat rows"), Edge,
dev build:

| Action                               | Result                                                       |
| ------------------------------------ | ------------------------------------------------------------ |
| First render (incl. data generation) | ~1.3 s                                                       |
| Sort one column                      | ~2 s (use `sortFeature({ mode: 'server' })` at this size)    |
| Wheel scrolling, top and middle      | p95 16.9 ms per frame (60 fps), ~22 row elements in the DOM  |
| Jump to the last row / thumb to end  | Row 999,999 visible; rows stay exactly one row-height apart  |
| Column resize drag                   | 0 DOM changes in the body until release (CSS variables only) |

How it stays fast:

- **Column widths are CSS variables** (`--rtg-cw-N`, `--rtg-co-N`, `--rtg-w-total` on the
  root). Cells read them with `var()`, so a resize drag rewrites a few root properties and
  re-renders nothing; the width is committed once on release.
- **Scroll scaling for 1M+ rows**: browsers cannot scroll an element taller than ~17–33M px.
  Above `maxScrollHeight` (15M px) the body is capped, the scrollbar maps proportionally and the
  mouse wheel moves the rows one-to-one; rendered rows sit in a window that is moved straight in
  the DOM on every scroll event.
- Each data step (index → filter → sort → group → flatten → page → detail rows) is memoized on
  its own inputs; expanding a row never re-sorts; opening a detail row never touches the data.
- Expand/collapse-all is O(1); collapsed subtrees are never walked.
- Rows are memoized. Editing, keyboard focus and batch changes re-render only the affected rows;
  typing in an editor re-renders one row.
- Scroll state lives in refs; React re-renders only when the visible window moves. Pointer
  events are off during scroll. One click listener for the whole body.
- Heavy libraries (exceljs, jspdf) load on demand; dnd-kit is bundled only with `rowDragFeature`.
  `@dnd-kit/core` must still be installed for any `@waiin/raaghu-react/treegrid` import, because
  the entry re-exports `RowDragHandle`; `exceljs` and `jspdf` + `jspdf-autotable` are needed only
  when you export.

Rules for consumers: memoize `columns` and `features`; cache `Intl.NumberFormat` instances;
prefer a fixed numeric `rowHeight` (use `dynamicRowHeight` only when rows wrap); keep `cell`
templates light.

## Theming

Override CSS variables on `.rtg` or any ancestor: `--rtg-font-size`, `--rtg-text`,
`--rtg-header-bg`, `--rtg-border`, `--rtg-row-hover`, `--rtg-row-selected`, `--rtg-group-bg`,
`--rtg-accent`, `--rtg-focus`, `--rtg-dirty`, `--rtg-error`, `--rtg-drop`, `--rtg-cell-padding-x`,
`--rtg-header-min-height` … (see `styles/rds-comp-tree-grid.scss`). The grid sets `--rtg-zoom`
and the column variables (`--rtg-cw-N`, `--rtg-co-N`, `--rtg-w-*`) inline on `.rtg`; read them in
your own cell CSS, do not override them.

## Million.js

Host apps that run the Million.js compiler (`million/compiler`, auto mode) are safe: every
component in this folder has a `// million-ignore` comment, so Million leaves it alone (it has
broken event handlers in grids before). Keep that comment on every new component.

## Development

Run from the project root:

| Command                                                             | Purpose                                                                       |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `npm run storybook`                                                 | Stories under **Components / Tree Grid**                               |
| `npx jest raaghu-components/rds-comp-custom-tree-grid` | Unit (`core/core.test.ts`) and component (`react/RdsTreeGrid.test.tsx`) tests |

## Folder layout

```
core/       framework-free rules: row model, sort, filter, group, flatten, paging, detail rows,
            drag placement (tree-move), column state, footer, editing, filter-bar syntax
features/   opt-in feature factories (carry their implementation → tree-shaking)
react/      RdsTreeGrid, rows/header/footer/pager/toolbar, editing/, drag/, menus/, hooks
export/     Excel / PDF / CSV (libraries loaded on demand)
styles/     SCSS with --rtg-* variables
```
