/**
 * Tree-aware multi-column sort: children are sorted within their own parent,
 * hierarchy is preserved. Stable (ties fall back to source order).
 *
 * Performance: sort keys are extracted once per node (Schwartzian transform),
 * so a 100k-row sort costs one value read per row per sort column.
 */
import { compareComparable, getCellValue, toComparable } from './values';
import type { GridColumn, GridRowData, RowKey, RowModel, SortDescriptor } from './types';

/** parentKey (or `null` for roots) → ordered child keys. */
export type ChildOrder = Map<RowKey | null, RowKey[]>;

/**
 * Child order without sorting (source order), restricted to `included` when provided and
 * without `excluded` rows (hidden rows; their subtrees become unreachable with them).
 */
export function sourceChildOrder<T extends GridRowData>(
  model: RowModel<T>,
  included?: ReadonlySet<RowKey> | null,
  excluded?: ReadonlySet<RowKey> | null
): ChildOrder {
  const order: ChildOrder = new Map();
  const restrict = Boolean(included) || Boolean(excluded && excluded.size);
  const keep = (k: RowKey) => (!included || included.has(k)) && !excluded?.has(k);
  order.set(null, restrict ? model.rootKeys.filter(keep) : model.rootKeys);
  for (const node of model.nodes.values()) {
    if (node.childKeys.length === 0) continue;
    order.set(node.key, restrict ? node.childKeys.filter(keep) : node.childKeys);
  }
  return order;
}

export function sortChildOrder<T extends GridRowData>(
  model: RowModel<T>,
  order: ChildOrder,
  sort: readonly SortDescriptor[],
  columns: readonly GridColumn<T>[]
): ChildOrder {
  const specs = sort
    .map((s) => ({ s, column: columns.find((c) => c.field === s.field) }))
    .filter((x): x is { s: SortDescriptor; column: GridColumn<T> } => Boolean(x.column));
  if (specs.length === 0) return order;

  const nSpecs = specs.length;
  const desc = specs.map(({ s }) => s.direction === 'desc');
  const custom = specs.map(({ column }) => column.sortComparator);

  const sorted: ChildOrder = new Map();
  for (const [parent, keys] of order) {
    if (keys.length < 2) {
      sorted.set(parent, keys);
      continue;
    }
    // Column-wise arrays + a permutation (no per-row entry objects): at 1M rows this halves
    // the sort time and the garbage it leaves behind.
    const n = keys.length;
    const rows: T[] = new Array(n);
    const src = new Float64Array(n);
    const vals: Array<Array<number | string | null>> = specs.map(() => new Array(n));
    for (let k = 0; k < n; k++) {
      const node = model.nodes.get(keys[k])!;
      rows[k] = node.data;
      src[k] = node.sourceIndex;
      for (let i = 0; i < nSpecs; i++) {
        const column = specs[i].column;
        vals[i][k] = custom[i] ? null : toComparable(getCellValue(column, node.data), column.type);
      }
    }
    const perm = new Uint32Array(n);
    for (let k = 0; k < n; k++) perm[k] = k;
    perm.sort(comparatorFor(vals, rows, src, specs, desc, custom));
    const out: RowKey[] = new Array(n);
    for (let k = 0; k < n; k++) out[k] = keys[perm[k]];
    sorted.set(parent, out);
  }
  return sorted;
}

type Comparator<T extends GridRowData> = GridColumn<T>['sortComparator'];

/**
 * Comparator over row positions. Empty values stay last in both directions; ties keep source
 * order. One numeric (or date) column — the common case — compares a Float64Array.
 */
function comparatorFor<T extends GridRowData>(
  vals: ReadonlyArray<ReadonlyArray<number | string | null>>,
  rows: readonly T[],
  src: Float64Array,
  specs: ReadonlyArray<{ column: GridColumn<T> }>,
  desc: readonly boolean[],
  custom: ReadonlyArray<Comparator<T>>
): (a: number, b: number) => number {
  const nSpecs = specs.length;
  if (nSpecs === 1 && !custom[0] && vals[0].every((v) => v === null || typeof v === 'number')) {
    const v0 = vals[0];
    const num = new Float64Array(v0.length);
    for (let k = 0; k < v0.length; k++) num[k] = v0[k] === null ? Number.NaN : (v0[k] as number);
    const sign = desc[0] ? -1 : 1;
    return (a, b) => {
      const va = num[a];
      const vb = num[b];
      // NaN marks an empty value (NaN !== NaN).
      if (va !== va) return vb !== vb ? src[a] - src[b] : 1;
      if (vb !== vb) return -1;
      const d = va - vb;
      return d !== 0 ? d * sign : src[a] - src[b];
    };
  }
  return (a, b) => {
    for (let i = 0; i < nSpecs; i++) {
      const cmp = custom[i];
      let r: number;
      if (cmp) {
        const column = specs[i].column;
        r = cmp(getCellValue(column, rows[a]), getCellValue(column, rows[b]), rows[a], rows[b]);
        if (r !== 0) return desc[i] ? -r : r;
        continue;
      }
      const va = vals[i][a];
      const vb = vals[i][b];
      if (va === vb) continue;
      if (va === null) return 1;
      if (vb === null) return -1;
      r = typeof va === 'number' && typeof vb === 'number' ? va - vb : compareComparable(va, vb);
      if (r !== 0) return desc[i] ? -r : r;
    }
    return src[a] - src[b];
  };
}
