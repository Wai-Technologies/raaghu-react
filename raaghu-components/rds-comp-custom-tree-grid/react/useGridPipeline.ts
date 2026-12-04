/**
 * Data pipeline: model → filter → order(sort) → group → flatten(expansion) → page.
 * Each stage is memoized on its own inputs only, so e.g. expanding a row re-runs only
 * `flatten` + `page`, never filter or sort.
 */
import { useMemo, useRef } from 'react';
import { buildRowModel } from '../core/row-model';
import { sourceChildOrder, type ChildOrder } from '../core/sort';
import { insertDetailRows } from '../core/detail';
import { insertChildSummaryRows } from '../core/summary';
import { collectFooterRows, computeFooterAggregates } from '../core/footer';
import { flattenVisibleRows, type ExpansionState } from '../core/flatten';
import { isFilterActive } from '../core/filter';
import type {
  FilterState,
  GridColumn,
  GridRowData,
  GroupNode,
  RowKey,
  RowModel,
  RowNode,
  SortDescriptor,
  TreeMapping,
  VisibleRow,
} from '../core/types';
import type { ResolvedFeatures } from '../features';

const NO_GROUPS: ReadonlyMap<RowKey, GroupNode> = new Map();

export interface PipelineInput<T extends GridRowData> {
  data: readonly T[];
  mapping: TreeMapping<T>;
  columns: readonly GridColumn<T>[];
  features: ResolvedFeatures;
  sort: readonly SortDescriptor[];
  filter: FilterState;
  groupBy: readonly string[];
  expansion: ExpansionState;
  collapsedGroups: ReadonlySet<RowKey>;
  page: number;
  pageSize: number;
  /** Data rows with an open detail row (inserted after paging, so they never count as rows). */
  detailKeys: ReadonlySet<RowKey>;
  /** Load on demand: rows flagged here show a toggle before their children are loaded. */
  hasLazyChildren?: (node: RowNode<GridRowData>) => boolean;
  /** Hidden rows (hide/unhide). A hidden row hides its whole subtree. */
  hiddenKeys?: ReadonlySet<RowKey>;
}

export interface PipelineOutput<T extends GridRowData> {
  model: RowModel<T>;
  groups: ReadonlyMap<RowKey, GroupNode>;
  /** Filtered + sorted child order (what the user sees, before grouping). */
  order: ChildOrder;
  /** Child order after grouping (includes synthetic group keys). */
  groupedOrder: ChildOrder;
  /** All visible rows (before paging, without detail rows). */
  visibleRows: VisibleRow<T>[];
  /** Rows to render (after paging, with detail rows). */
  rows: VisibleRow<T>[];
  footer: { rows: T[]; aggregates: Record<string, unknown> } | null;
  page: number;
  pageCount: number;
  total: number;
  matchedKeys: ReadonlySet<RowKey> | null;
  /**
   * Rows that pass the filter (matches + their ancestors) and are not hidden;
   * null = no client filter and nothing hidden (all rows).
   */
  includedKeys: ReadonlySet<RowKey> | null;
}

/** Every field of VisibleRow is equal (same node object, same tree position and state). */
function sameVisibleRow<T extends GridRowData>(a: VisibleRow<T>, b: VisibleRow<T>): boolean {
  return (
    a.key === b.key &&
    a.node === b.node &&
    a.depth === b.depth &&
    a.hasChildren === b.hasChildren &&
    a.expanded === b.expanded &&
    a.index === b.index &&
    a.lastSibling === b.lastSibling &&
    a.guides === b.guides
  );
}

export function useGridPipeline<T extends GridRowData>(input: PipelineInput<T>): PipelineOutput<T> {
  const { data, mapping, columns, features, sort, filter, groupBy, expansion, collapsedGroups } =
    input;
  const { rowKey, childrenField, parentIdField } = mapping;

  const model = useMemo(
    () => buildRowModel(data, { rowKey, childrenField, parentIdField }),
    [data, rowKey, childrenField, parentIdField]
  );

  const filterFeature = features.filter;
  const filterResult = useMemo(() => {
    if (!filterFeature || filterFeature.mode === 'server') return null;
    return filterFeature.apply(model, filter, columns, filterFeature.treeMode);
  }, [filterFeature, model, filter, columns]);

  const { hiddenKeys } = input;
  /** Hidden rows plus their descendants (null when nothing is hidden). */
  const hiddenClosure = useMemo(() => {
    if (!hiddenKeys || hiddenKeys.size === 0) return null;
    const out = new Set<RowKey>();
    const stack: RowKey[] = [];
    for (const k of hiddenKeys) if (model.nodes.has(k)) stack.push(k);
    while (stack.length) {
      const k = stack.pop()!;
      if (out.has(k)) continue;
      out.add(k);
      for (const c of model.nodes.get(k)!.childKeys) stack.push(c);
    }
    return out.size ? out : null;
  }, [hiddenKeys, model]);

  const baseOrder = useMemo(
    () => sourceChildOrder(model, filterResult?.included ?? null, hiddenClosure),
    [model, filterResult, hiddenClosure]
  );

  /** Rows the user can reach: pass the filter and are not hidden (null = every row). */
  const includedKeys = useMemo(() => {
    const included = filterResult?.included ?? null;
    if (!hiddenClosure) return included;
    const out = new Set<RowKey>();
    for (const k of included ?? model.nodes.keys()) if (!hiddenClosure.has(k)) out.add(k);
    return out;
  }, [filterResult, hiddenClosure, model]);

  const sortFeature = features.sort;
  const sortedOrder = useMemo(() => {
    if (!sortFeature || sortFeature.mode === 'server' || sort.length === 0) return baseOrder;
    return sortFeature.apply(model, baseOrder, sort, columns);
  }, [sortFeature, model, baseOrder, sort, columns]);

  const groupFeature = features.group;
  const grouped = useMemo(() => {
    if (!groupFeature || groupBy.length === 0) return { order: sortedOrder, groups: NO_GROUPS };
    return groupFeature.apply(model, sortedOrder, groupBy, columns, sort);
  }, [groupFeature, model, sortedOrder, groupBy, columns, sort]);

  const expandAllOverride = Boolean(
    filterFeature?.expandOnFilter && filterFeature.mode === 'client' && isFilterActive(filter)
  );

  // Rows whose visible-row fields did not change keep their previous object, so a memoized row
  // skips re-rendering (e.g. expanding one row no longer re-renders every other row). Reuse only
  // happens when every field is identical, so the rendered output cannot differ.
  const prevVisibleByKeyRef = useRef<Map<RowKey, VisibleRow<T>>>(new Map());
  const visibleRows = useMemo(() => {
    const fresh = flattenVisibleRows(model, grouped.order, grouped.groups, {
      rowExpansion: expansion,
      collapsedGroups,
      expandAllOverride,
      hasLazyChildren: input.hasLazyChildren,
    });
    const prevByKey = prevVisibleByKeyRef.current;
    const nextByKey = new Map<RowKey, VisibleRow<T>>();
    const out = fresh.map((row) => {
      const prev = prevByKey.get(row.key);
      const kept = prev && sameVisibleRow(prev, row) ? prev : row;
      nextByKey.set(row.key, kept);
      return kept;
    });
    prevVisibleByKeyRef.current = nextByKey;
    return out;
  }, [model, grouped, expansion, collapsedGroups, expandAllOverride, input.hasLazyChildren]);

  const pagingFeature = features.paging;
  const { page, pageSize } = input;
  const paged = useMemo(() => {
    if (!pagingFeature || pagingFeature.mode === 'server') {
      return { rows: visibleRows, page, pageCount: 1, total: visibleRows.length };
    }
    return pagingFeature.apply(visibleRows, { page, pageSize }, pagingFeature.sizeMode);
  }, [pagingFeature, visibleRows, page, pageSize]);

  const { detailKeys } = input;
  const footerFeature = features.footer;
  const childSummary = Boolean(footerFeature?.childSummary);
  const rows = useMemo(() => {
    const withSummary = childSummary
      ? insertChildSummaryRows(paged.rows, model, sortedOrder, columns)
      : paged.rows;
    return insertDetailRows(withSummary, detailKeys);
  }, [paged.rows, detailKeys, childSummary, model, sortedOrder, columns]);

  const footer = useMemo(() => {
    if (!footerFeature || !columns.some((c) => c.footerAggregate)) return null;
    const footerRows = collectFooterRows(model, sortedOrder, footerFeature.scope);
    return { rows: footerRows, aggregates: computeFooterAggregates(footerRows, columns) };
  }, [footerFeature, model, sortedOrder, columns]);

  return {
    model,
    groups: grouped.groups,
    order: sortedOrder,
    groupedOrder: grouped.order,
    visibleRows,
    rows,
    footer,
    page: paged.page,
    pageCount: paged.pageCount,
    total: paged.total,
    matchedKeys: filterResult?.matched ?? null,
    includedKeys,
  };
}
