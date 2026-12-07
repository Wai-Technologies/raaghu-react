# Changelog

## Unreleased — 2026-11-26 (column resize guide)

- **Full-height resize guide.** While a column is being resized, a line (`.rtg__resize-guide`) runs
  the full height of the grid (header and every body row) at the moving column edge, above the
  sticky header and pinned cells, like Syncfusion's `.e-rhelper`. It is added to the root on
  pointer-down, moved with the width preview (still no React render while dragging) and removed on
  release. Tokens `--rtg-resize-guide` (default `--rtg-resize-handle`), `--rtg-resize-guide-width`
  (2px), `--rtg-resize-guide-opacity` (1).

## 1.8.1 — 2026-11-27 (row drag: release feedback)

- **Release over no valid target ends with `reason: 'invalid'`.** Before, only a refused target
  (`canDrop` false / `dropPosition` null) did; a release off the rows or outside the grid ended
  with `'none'` while the preview already showed invalid. Escape / a cancelled start stay `'none'`.
- **`keepHoverOverSource` no longer keeps the previous target.** Hovering the dragged rows clears
  the pending drop and shows a neutral state (no indicator, preview not invalid); releasing there
  drops nothing (`reason: 'none'`). Before, the release applied the last hovered target.
- **Rows under a sticky header are not drop targets.** Row hit-testing ignores a pointer above the
  header's bottom edge (`externalScroll.scrollX: 'parent'` keeps the header sticky over the rows).

## 1.8.0 — 2026-11-25 (row drag: verdict, preview, auto-scroll, scroll fix)

- **Fix: drop target after scrolling mid-drag.** The pointer was derived from dnd-kit's `delta`,
  which includes the scroll of the dragged row's scroll ancestors, so after a wheel scroll or
  auto-scroll the drop target was hit-tested that many px away from the real pointer. The pointer
  now comes from document `pointermove` during the drag.
- **`onDragValidityChange(invalid)`**: the current drag's drop verdict changed — `true` while the
  pointer is over no valid drop target (outside the grid included); false at drag start and while
  over the dragged rows. `.rtg__drag-preview--invalid` follows the same verdict.
- **`renderDragPreview(rows, ctx)`**: `ctx.invalid` (same verdict). Returning `undefined` uses the
  built-in preview, so a host can customise the preview for some rows only. With
  `preview: 'row'` the preview container is unstyled for custom content too.
- **`rowDragFeature({ autoScroll: { edgePx, maxSpeedPx } })`**: frame-stepped edge auto-scroll of
  the nearest vertically scrollable container (`ceil(maxSpeedPx × depth / edgePx)` px per frame
  inside the edge zone, constant over time). Without it, dnd-kit's auto-scroll runs as before.

## 1.7.0 — 2026-11-24 (features moved in from the Bowler Chart)

Generic behaviour the Bowler Chart had built on top of the grid now lives here as options.

- **Pinned-left edge shadow only while scrolled.** It used to show at all times; now it appears
  once columns scroll under the pinned ones (`data-rtg-scrolled-x` on the scroller). It is drawn
  by a sticky strip per row, not on the pinned cell, so the pinned text keeps subpixel
  anti-aliasing while scrolling. Tokens `--rtg-pinned-shadow`, `--rtg-pinned-shadow-clip`; rows
  opt out with the class `rtg__row--no-pinned-shadow`.
- **`tooltip` prop**: one grid-owned tooltip over header and body cells, with content decided per
  cell (`content(ctx)` gets the cell's text, whether it is cut off, column, row and element).
  Replaces native `title` tooltips while set.
- **Column `overflow` option**: a cell's content may draw over the cells to its right
  (spreadsheet-style), above them, while the cell keeps its width and stays pinned.
- **`horizontalScrollbar` prop** (with `externalScroll`): a horizontal scrollbar that stays in
  view, rendered into a host `container` (or sticky at the grid's bottom). It drives the grid or
  the page scroller (`scrollX: 'parent'`) and takes horizontal wheel / trackpad gestures.
- **`fillWidth` prop**: columns stretch to the grid width when narrower (`'all'` / `'center'`),
  applied before paint on resize; stored and reported widths are unchanged.
- **`externalScroll.scrollX: 'parent'`**: the page scrolls both ways; header and pinned columns are
  CSS-sticky (no scroll-linked transform).
- **`rowDragFeature` options**: `preview: 'row'` (a snapshot of the dragged row; look via
  `--rtg-drag-row-opacity`, `--rtg-drag-row-shadow`), `handleIcon`, `canDragRow` (no handle and no
  drag for those rows), `handleColumnWidth`.
- Column resize: only the dragged column's handle is highlighted, and a lost pointer capture ends
  the resize.

## 1.6.0 — 2026-11-23 (controlled expansion)

- **`expandedKeys` + `onExpandedKeysChange`**: expansion can now be controlled like sort, filter
  and selection. Controlled keys may name rows that are not in `data` yet (children still
  loading); they take effect when the rows arrive. `onExpandedKeysChange` fires in both modes for
  every change (toggle, keyboard, `expandByKey`, `expandAll`/`collapseAll`, level helpers,
  `scrollToRow` revealing ancestors) with the full key list; after `expandAll` it lists every
  expandable row. In controlled mode `defaultExpandAll`, `defaultExpandedKeys` and
  `expandedField` are ignored.
- Several expansion updates in one tick (for example two `expandByKey` calls) now compose
  instead of the second reading stale state.
- New pure helpers in `core/flatten.ts`: `expansionFromKeys`, `expandedKeyList`.
- Added unit tests (`core/core.test.ts`) and component tests (`react/RdsTreeGrid.test.tsx`).
- The grid is exported from the `@kpibowlerautomation-components` barrel. README no longer points
  at files that are not in this folder.

## 1.5.0 — 2026-11-21 (Bowler Chart integration)

- **Drag preview renders in `<body>`.** It no longer lands offset or scaled when an ancestor
  has `transform` (page zoom with `scale()`), `filter` or paint containment. Style
  `renderDragPreview` content with global class names (it no longer inherits grid-scoped styles).
- **`externalScroll` prop** (Syncfusion `enableStickyHeader`): the page scrolls vertically, the
  grid keeps horizontal scroll and frozen columns, and the header stays pinned to the top of the
  scroll parent (`scrollParent`, `stickyTop` options). Row virtualization is off in this mode;
  `scrollToRow` / keyboard navigation scroll the page and stop below the header.
- **`allowCellPopups` prop**: turns off CSS containment on the scroller and rows so popups
  rendered inside cells are not clipped and `position: fixed` refers to the viewport; the row
  and cell with focus or an open popup (`aria-expanded="true"`) are lifted above their
  neighbours, and that cell stops clipping its content.

## 1.4.0 — 2026-11-20 (Syncfusion behaviour parity)

Behaviour now matches Syncfusion TreeGrid (see FEATURE-PARITY.md §4):

- `onRowDoubleClick` fires before an edit starts and can stop it with `event.preventDefault()`.
- Enter moves down a row, F2 edits (`editingFeature({ enterStartsEdit: true })` restores
  Enter-to-edit). Ctrl+Up / Ctrl+Down collapse / expand every row.
- `editingFeature({ saveUnchanged: true })` calls `onRowSave` even with no changes.
- Custom editors get `ctx.setField(field, value)`; draft fields that are not columns are saved too.
- Clicking the only selected row deselects it (`selectionFeature({ toggle })`, default true).
- `selectRow` accepts a row index; selected rows removed from `data` leave the selection.
- Expanding a leaf is a no-op (no `onRowExpanded`); `onDataBound` runs before paint.
- Shift+click on a sorted header removes that column from the sort.

**Changed defaults to check when upgrading:** Enter no longer starts editing; single-click on
the selected row deselects it.

## 1.3.0 — 2026-11-20

- **Tree connector lines** (the real Bowler page's dashed │ ├ └ lines): `treeLines` prop for the
  tree column, and a `<TreeLines>` building block for any cell. Every cell / row template now
  gets `isLastSibling` and `treeGuides` (computed during flattening: one boolean + one integer
  per row, no extra allocation).
- Playground `#bowler-chart` now matches the real page: tree rail between the level pill and the
  chevron (pills aligned at every level), Actions … PSP Criteria frozen (8 columns), 54px KPI rows.

## 1.2.0 — 2026-11-20 (pre-handover review fixes)

New:

- **`dropPosition` prop** — decide the drop position from the pointer yourself (custom seams /
  band ratios, e.g. the Bowler's): return `'before' | 'after' | 'inside'`, another
  `{ targetKey, position }`, or `null`. Gets the row, `relativeY`, `clientX/Y`, the row rect,
  the dragged rows and the grid's default choice.
- **`rowDragFeature({ dropBelowLastRow: true })`** — the empty area under the last row is a drop
  zone ("after the last row"; redirect it with `dropPosition`).
- **`onColumnWidthsChange`** — needed to control `columnWidths`.
- `RowDragHandle` takes `title` and `onContextMenu` (tooltip / row menu on a six-dot handle).

Fixed:

- **Drag / indent / outdent / add-row indexes are now in source (data) order.** They were
  computed over the visible order (filtered, sorted, hidden rows removed) but applied to the data,
  so with a hidden or filtered-out sibling a drop could be a no-op or land in the wrong slot.
  `resolveDrop` / `resolveExternalDrop` / `resolveOutdent` ignore their `siblingsOf` argument now;
  `resolveIndent` still uses it, only to pick the previous _visible_ sibling.
- Dragging a parent together with its child into another grid no longer duplicates the child.
- Saving an edit no longer overwrites fields that changed in `data` while the editor was open:
  only the fields the user edited are applied, onto the current row.
- Zoom and density keep the first visible row in place (was off by hundreds of rows deep in large
  grids because row heights round per row); measured heights are dropped when they change.
- Controlled `columnWidths`: a resize the parent does not accept snaps back on screen.
- Rows no longer end up behind the sticky footer (keyboard, `scrollToRow`, 1M-row scaling).
- The drop indicator lines up under a CSS `transform: scale()` on an ancestor.
- Hiding the row with the active cell clears the active cell.
- The expand-on-hover timer is cancelled when the pointer moves to before/after on the same row.
- No more full-row scans per render for indent/outdent state or per pointer move while dragging.

## 1.1.0 — 2026-11-20

- **Million.js safe:** every component has `// million-ignore`; `tools/check-portability.mjs`
  now fails when one is missing.
- **Zoom (50–200%)** — `zoom` / `defaultZoom` / `onZoomChange`, `wheelZoom` (Ctrl/⌘+wheel),
  toolbar `'zoom'`, menu `'zoomIn'` / `'zoomOut'` / `'resetZoom'`, `ref.zoomIn()` … Widths stay
  stored at 100%; the first visible row stays in place.
- **Density** — `density` (`compact` / `normal` / `comfortable`), toolbar `'density'`.
- **Hide / unhide rows** — `hiddenRowKeys` (controlled or `defaultHiddenRowKeys`),
  `ref.hideRows()` / `showRows()` / `showAllRows()`, menu `'hideRow'` / `'showAllRows'`, toolbar
  `'hiddenRows'`. A hidden parent hides its subtree.
- `persistKey` also saves zoom, density and hidden rows.
- **Column widths as CSS variables:** resizing a column no longer re-renders rows or the header
  while dragging; the width is committed on release.
- **1M+ rows:** scroll scaling above `virtualizationFeature({ maxScrollHeight })` (15M px), so
  every row stays reachable; the wheel scrolls one-to-one.
- Faster at large sizes: sort uses a permutation over column arrays (1M-row sort ~3.3 s → ~2 s),
  flatten no longer allocates per row, and the row-position index is built on first use.

Changes for consumers:

- Cells, rows and spacers now carry `var(--rtg-cw-N)` / `var(--rtg-co-N)` styles instead of px
  values. Code or tests that read `style.width` / `style.left` of a cell should read the
  variables on `.rtg` (or use `ref.getColumnWidths()`).
- `ResolvedColumn` has a new `baseWidth` (width at 100% zoom); `width` is the zoomed width.
- `onColumnResize` fires per frame during the drag as before, but the grid state (and
  `getColumnWidths()`) changes only on release.

## 1.1.0 — 2026-11-20

Correctness and security fixes from an independent enterprise review. No breaking changes.

**Added**

- `onError({ action, error, rowKeys })`: failures of `onRowSave`, `onRowDelete`, `onBatchSave`, paste, `onLoadChildren` and `onLoadMore` are reported instead of being swallowed.
- Filter operator `notIn`.

**Fixed: data safety**

- Paste and editing parse values the way the grid shows them in the current locale. Before, `"false"` became `true` and `"1,5"` became 15 in de-DE. Dates follow the locale's day/month order. Unparsable text is rejected with a message ("Enter yes or no", "Enter a valid date").
- Batch save: a second Update while saving is ignored, and edits made during the save stay pending.
- Click-to-edit: clicking another row saves the open row once, not twice. A slow save can only close its own edit session; Escape during a save no longer cancels it.
- Select-all and Delete (keyboard, toolbar, context menu) act only on rows that pass the current filter.
- Keys, clicks and paste inside nested content (for example a grid in a detail row) no longer reach the outer grid.
- Deleting the same rows twice while a delete is running is ignored.

**Fixed: correctness**

- Date filters compare local calendar days. Before, "equals 5 Jan" missed 5 Jan rows east of UTC.
- Excel export writes dates as the local day. Before, India and other UTC+ zones got the previous day.
- `avg` and `sum` skip empty cells; `avg([10, empty])` is 10, not 5.
- Changing the page size on page 1 fires `onPageChange`, so server paging refetches.
- `scrollToRow` reaches a collapsed row on another page.
- The value-list filter on a column with more than 1,000 distinct values no longer hides rows beyond the list.
- Lazy children are requested once, even if the row is toggled again while loading.
- Rows with a duplicate or missing key are reported in one summary warning, instead of one warning per row, and missing keys no longer collide.
- `insertRows` / `moveRows` keep numeric parent ids numeric.

**Fixed: security and robustness**

- CSV export neutralizes formula-looking text (`=`, `+`, `-`, `@`) against spreadsheet formula injection. Numbers are unchanged.
- Saved grid state (`persistKey`) is versioned and validated. A tampered or outdated entry can no longer crash the grid, and a restored value now takes precedence over `default*` props.
- Excel sheet names are sanitized, so titles like "Q1/Q2" no longer break the export.

**Performance**

- Moving rows in flat parent-id data is linear: 20k rows went from about 3 s to a few ms.
- The Excel number format is computed once per column, not once per cell.

## 1.0.0 — 2026-11-20

First release for the KPI project, replacing the Syncfusion TreeGrid.

- **Tree data:** nested (`childrenField`) or flat (`parentIdField`). Expansion is kept across data changes. Children can load on demand; infinite scroll.
- **Columns:** frozen columns, frozen rows, stacked headers, resize, autofit, reorder, hide, column chooser, column menu, number/currency/percent/date formats, wrap/clip/tooltip, merged cells.
- **Data:** tree-aware sort, filter (bar, menu, value list), search, grouping, paging; each can run in the grid or on the server.
- **Editing:** row, cell, batch and dialog modes. Add rows above, below or as a child; delete with confirmation; validation; command column; copy/paste.
- **Rows:** drag and drop, including between grids; indent/outdent; detail rows; full-width rows; row templates; tree checkboxes; cell ranges.
- **Output:** toolbar, context menu with sub-menus, footer and child-summary totals, Excel/PDF/CSV export, print.
- **UI options:** right-to-left, translatable text, vertical (mobile) rows, saved grid state, keyboard navigation and screen-reader roles.
- **Performance:** row and column virtualization; 100k rows tested.
- **Playground** (`dev/`): demos, including `#bowler-chart`, the Bowler Chart page rebuilt on this grid as a reference for replacing it.

Fixed during final verification:

- Escape now closes the column chooser and the column filter panel.
- Turning paging on after the first render now uses the paging feature's `pageSize`.
- With `keyboardNavigation={false}`, clicking a cell no longer draws the active-cell ring.
