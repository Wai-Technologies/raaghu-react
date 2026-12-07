import type { DetailNode, GridRowData, RowKey, VisibleRow } from './types';

export const DETAIL_KEY_PREFIX = '\u0000d:';

export function detailKeyOf(rowKey: RowKey): RowKey {
  return DETAIL_KEY_PREFIX + rowKey;
}

export function isDetailKey(key: RowKey): boolean {
  return key.startsWith(DETAIL_KEY_PREFIX);
}

export function insertDetailRows<T extends GridRowData>(
  rows: VisibleRow<T>[],
  openKeys: ReadonlySet<RowKey>
): VisibleRow<T>[] {
  if (openKeys.size === 0) return rows;
  let any = false;
  for (const r of rows) {
    if (r.node.kind === 'data' && openKeys.has(r.key)) {
      any = true;
      break;
    }
  }
  if (!any) return rows;
  const out: VisibleRow<T>[] = [];
  for (const r of rows) {
    out.push(r);
    if (r.node.kind === 'data' && openKeys.has(r.key)) {
      const node: DetailNode<T> = {
        kind: 'detail',
        key: detailKeyOf(r.key),
        parentKey: r.key,
        data: r.node.data,
      };
      out.push({
        key: node.key,
        node,
        depth: r.depth + 1,
        hasChildren: false,
        expanded: false,
        index: r.index,
      });
    }
  }
  return out;
}
