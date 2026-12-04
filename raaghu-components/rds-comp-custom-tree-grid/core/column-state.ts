/**
 * User column state (order from header drag, visibility from the column chooser) applied on
 * top of the `columns` prop. Unknown fields are ignored; new columns keep their prop position.
 */
import type { GridColumn, GridRowData } from './types';

export interface ColumnState {
  /** Field order; fields not listed keep their relative prop order after the listed ones. */
  order?: readonly string[];
  /** field → visible. Missing = column's own `visible` (default true). */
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
    // Listed columns take the slots that listed columns occupied; others stay put.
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
