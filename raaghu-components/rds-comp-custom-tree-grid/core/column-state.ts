import type { GridColumn, GridRowData } from './types';

export interface ColumnState {
  order?: readonly string[];
  visibility?: Readonly<Record<string, boolean>>;
}

export function applyColumnState<T extends GridRowData>(
  columns: readonly GridColumn<T>[],
  state: ColumnState
): readonly GridColumn<T>[] {
  const { order, visibility } = state;
  if ((!order || order.length === 0) && (!visibility || Object.keys(visibility).length === 0)) {
    return columns;
  }
  let out: GridColumn<T>[] = columns.slice();
  if (order && order.length) {
    const rank = new Map(order.map((f, i) => [f, i]));
    const listed = out.filter((c) => rank.has(c.field));
    listed.sort((a, b) => rank.get(a.field)! - rank.get(b.field)!);
    let li = 0;
    out = out.map((c) => (rank.has(c.field) ? listed[li++] : c));
  }
  if (visibility) {
    out = out.map((c) =>
      visibility[c.field] === undefined || visibility[c.field] === (c.visible !== false)
        ? c
        : { ...c, visible: visibility[c.field] }
    );
  }
  return out;
}

/** Move `field` to sit before `beforeField` (or to the end when null). Returns a new order. */
export function moveColumn(
  currentOrder: readonly string[],
  field: string,
  beforeField: string | null
): string[] {
  const out = currentOrder.filter((f) => f !== field);
  const at = beforeField === null ? out.length : out.indexOf(beforeField);
  out.splice(at < 0 ? out.length : at, 0, field);
  return out;
}
