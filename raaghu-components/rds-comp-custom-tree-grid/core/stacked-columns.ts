/**
 * Stacked headers (Syncfusion stacked columns). `columns` may nest groups; the grid works on the
 * leaf columns, and the header draws one extra row per group level from the resolved layout.
 */
import type { ColumnLayout } from './column-layout';
import type { GridColumn, GridRowData } from './types';

export interface FlatColumns<T extends GridRowData> {
  leaves: GridColumn<T>[];
  /** leaf field → ancestor groups, outermost first. */
  groupsOf: Map<string, GridColumn<T>[]>;
  /** Number of group header rows above the leaf header row. */
  depth: number;
}

export function flattenColumns<T extends GridRowData>(
  columns: readonly GridColumn<T>[]
): FlatColumns<T> {
  const leaves: GridColumn<T>[] = [];
  const groupsOf = new Map<string, GridColumn<T>[]>();
  let depth = 0;
  const walk = (cols: readonly GridColumn<T>[], chain: GridColumn<T>[]) => {
    for (const c of cols) {
      if (c.columns && c.columns.length) {
        // A hidden group hides its leaves.
        const hidden = c.visible === false;
        walk(hidden ? c.columns.map((l) => ({ ...l, visible: false })) : c.columns, [...chain, c]);
      } else {
        leaves.push(c);
        if (chain.length) {
          groupsOf.set(c.field, chain);
          depth = Math.max(depth, chain.length);
        }
      }
    }
  };
  walk(columns, []);
  return { leaves, groupsOf, depth };
}

export interface HeaderSegment {
  key: string;
  /** Group column for this segment, or null for a blank filler over ungrouped leaves. */
  group: GridColumn | null;
  pin: 'left' | 'center' | 'right';
  /** Sticky offset (left/right pins) or absolute x (center). */
  offset: number;
  width: number;
  /** Leaf fields covered (aria / tests). */
  fields: string[];
}

/** Segments per group level (outermost first) over the visible, ordered leaves. */
export function buildHeaderGroupRows<T extends GridRowData>(
  layout: ColumnLayout<T>,
  groupsOf: ReadonlyMap<string, readonly GridColumn<T>[]>,
  depth: number
): HeaderSegment[][] {
  const rows: HeaderSegment[][] = [];
  for (let level = 0; level < depth; level++) {
    const segs: HeaderSegment[] = [];
    let cur: HeaderSegment | null = null;
    for (const rc of layout.columns) {
      const group = (groupsOf.get(rc.column.field)?.[level] ?? null) as GridColumn | null;
      if (cur && cur.group === group && cur.pin === rc.pin && group !== null) {
        cur.width += rc.width;
        cur.fields.push(rc.column.field);
        if (rc.pin === 'right') cur.offset = rc.offset; // rightmost leaf decides the right offset
        continue;
      }
      cur = {
        key: `${level}:${group?.field ?? '_'}:${rc.column.field}`,
        group,
        pin: rc.pin,
        offset: rc.offset,
        width: rc.width,
        fields: [rc.column.field],
      };
      segs.push(cur);
    }
    rows.push(segs);
  }
  return rows;
}
