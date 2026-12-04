/**
 * Grouping: wraps the (filtered, sorted) root rows into synthetic group nodes, one level per
 * grouped field. Works for flat lists and tree data (subtrees move with their root row).
 * Aggregates are computed over the root rows of each group.
 */
import { compareComparable, getCellValue, isEmptyValue, toComparable } from './values';
import type { ChildOrder } from './sort';
import type {
  AggregateFn,
  AggregateType,
  GridColumn,
  GridRowData,
  GroupNode,
  RowKey,
  RowModel,
  SortDescriptor,
} from './types';

export const GROUP_KEY_PREFIX = '\u0000g:';

export function isGroupKey(key: RowKey): boolean {
  return key.startsWith(GROUP_KEY_PREFIX);
}

/** Numeric values only: empty cells (null, undefined, '') and non-numbers are left out. */
const numbersOf = (values: readonly unknown[]): number[] => {
  const out: number[] = [];
  for (const v of values) {
    if (isEmptyValue(v)) continue;
    const n = typeof v === 'number' ? v : Number(v);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
};

const BUILTIN_AGGREGATES: Record<AggregateType, AggregateFn> = {
  /** Number of rows in the group / subtree (empty cells included, like Syncfusion `Count`). */
  count: (values) => values.length,
  sum: (values) => numbersOf(values).reduce((acc, n) => acc + n, 0),
  /** Average of the cells that have a value (empty cells do not count as 0). */
  avg: (values) => {
    const nums = numbersOf(values);
    return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
  },
  min: (values) => {
    let best: number | string | null = null;
    for (const v of values) {
      const c = toComparable(v);
      if (c !== null && (best === null || compareComparable(c, best) < 0)) best = c;
    }
    return best;
  },
  max: (values) => {
    let best: number | string | null = null;
    for (const v of values) {
      const c = toComparable(v);
      if (c !== null && (best === null || compareComparable(c, best) > 0)) best = c;
    }
    return best;
  },
};

export function resolveAggregate(agg: AggregateType | AggregateFn): AggregateFn {
  return typeof agg === 'function' ? agg : BUILTIN_AGGREGATES[agg];
}

export interface GroupResult {
  order: ChildOrder;
  groups: Map<RowKey, GroupNode>;
}

function valueKey(value: unknown): string {
  if (value === null || value === undefined || value === '') return '\u0000empty';
  if (value instanceof Date) return `d:${value.getTime()}`;
  return `${typeof value}:${String(value)}`;
}

export function groupRows<T extends GridRowData>(
  model: RowModel<T>,
  order: ChildOrder,
  groupBy: readonly string[],
  columns: readonly GridColumn<T>[],
  sort: readonly SortDescriptor[] = []
): GroupResult {
  const groups = new Map<RowKey, GroupNode>();
  const fields = groupBy.filter((f) => columns.some((c) => c.field === f));
  if (fields.length === 0) return { order, groups };

  const byField = new Map(columns.map((c) => [c.field, c]));
  const aggColumns = columns.filter((c) => c.aggregate);
  const out: ChildOrder = new Map(order);

  const build = (rowKeys: RowKey[], level: number, parentKey: RowKey | null): RowKey[] => {
    const field = fields[level];
    const column = byField.get(field)!;
    const buckets = new Map<string, { value: unknown; keys: RowKey[] }>();
    for (const key of rowKeys) {
      const value = getCellValue(column, model.nodes.get(key)!.data);
      const vk = valueKey(value);
      let bucket = buckets.get(vk);
      if (!bucket) {
        bucket = { value, keys: [] };
        buckets.set(vk, bucket);
      }
      bucket.keys.push(key);
    }
    const dir = sort.find((s) => s.field === field)?.direction ?? 'asc';
    const entries = [...buckets.entries()].sort(([, a], [, b]) => {
      const r = compareComparable(
        toComparable(a.value, column.type),
        toComparable(b.value, column.type)
      );
      return dir === 'desc' ? -r : r;
    });

    const groupKeys: RowKey[] = [];
    for (const [vk, bucket] of entries) {
      const key = `${parentKey ?? GROUP_KEY_PREFIX}|${field}=${vk}`;
      const aggregates: Record<string, unknown> = {};
      for (const c of aggColumns) {
        const values = bucket.keys.map((k) => getCellValue(c, model.nodes.get(k)!.data));
        aggregates[c.field] = resolveAggregate(c.aggregate!)(values);
      }
      groups.set(key, {
        kind: 'group',
        key,
        field,
        value: bucket.value,
        depth: level,
        count: bucket.keys.length,
        aggregates,
        parentKey,
      });
      out.set(key, level + 1 < fields.length ? build(bucket.keys, level + 1, key) : bucket.keys);
      groupKeys.push(key);
    }
    return groupKeys;
  };

  out.set(null, build(order.get(null) ?? [], 0, null));
  return { order: out, groups };
}
