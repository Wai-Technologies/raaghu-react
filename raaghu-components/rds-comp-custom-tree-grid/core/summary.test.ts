import { buildRowModel } from './row-model';
import { sourceChildOrder } from './sort';
import { insertChildSummaryRows, isSummaryKey, SUMMARY_KEY_PREFIX } from './summary';
import type { DetailNode, GridColumn, SummaryNode, VisibleRow } from './types';

interface Row {
  id: string;
  qty?: number;
  parentId?: string | null;
}

const rows: Row[] = [
  { id: 'a', qty: 10, parentId: null },
  { id: 'a1', qty: 4, parentId: 'a' },
  { id: 'a1x', qty: 1, parentId: 'a1' },
  { id: 'a2', qty: 6, parentId: 'a' },
  { id: 'b', qty: 5, parentId: null },
];
const model = buildRowModel(rows, { rowKey: 'id', parentIdField: 'parentId' });
const order = sourceChildOrder(model);
const columns: GridColumn<Row>[] = [{ field: 'id' }, { field: 'qty', aggregate: 'sum' }];

const visible = (key: string, expanded: boolean, index: number): VisibleRow<Row> => {
  const node = model.nodes.get(key)!;
  return {
    key,
    node,
    depth: node.depth,
    hasChildren: node.childKeys.length > 0,
    expanded,
    index,
  };
};

const flatten = (out: VisibleRow<Row>[]) => out.map((r) => r.key.replace(SUMMARY_KEY_PREFIX, 'S:'));

describe('isSummaryKey', () => {
  it('recognises summary keys', () => {
    expect(isSummaryKey(`${SUMMARY_KEY_PREFIX}a`)).toBe(true);
    expect(isSummaryKey('a')).toBe(false);
  });
});

describe('insertChildSummaryRows', () => {
  it('returns the rows untouched when no column aggregates', () => {
    const list = [visible('a', true, 0)];
    expect(insertChildSummaryRows(list, model, order, [{ field: 'qty' }])).toBe(list);
  });

  it('adds a summary after the last descendant of every expanded parent', () => {
    const list = [
      visible('a', true, 0),
      visible('a1', true, 1),
      visible('a1x', false, 2),
      visible('a2', false, 3),
      visible('b', false, 4),
    ];
    const out = insertChildSummaryRows(list, model, order, columns);
    expect(flatten(out)).toEqual(['a', 'a1', 'a1x', 'S:a1', 'a2', 'S:a', 'b']);
  });

  it('aggregates the direct children of the parent', () => {
    const list = [visible('a', true, 0), visible('a1', false, 1), visible('a2', false, 2)];
    const out = insertChildSummaryRows(list, model, order, columns);
    const summary = out.find((r) => r.key === `${SUMMARY_KEY_PREFIX}a`)!;
    const node = summary.node as SummaryNode;
    expect(node).toMatchObject({ kind: 'summary', parentKey: 'a', count: 2 });
    expect(node.aggregates).toEqual({ qty: 10 });
    expect(summary).toMatchObject({ depth: 1, hasChildren: false, expanded: false, index: 0 });
  });

  it('closes parents still open at the end of the list', () => {
    const list = [visible('a', true, 0), visible('a1', true, 1), visible('a1x', false, 2)];
    expect(flatten(insertChildSummaryRows(list, model, order, columns))).toEqual([
      'a',
      'a1',
      'a1x',
      'S:a1',
      'S:a',
    ]);
  });

  it('ignores collapsed parents', () => {
    const list = [visible('a', false, 0), visible('b', false, 1)];
    expect(flatten(insertChildSummaryRows(list, model, order, columns))).toEqual(['a', 'b']);
  });

  it('does not let detail rows close an open parent', () => {
    const detail: VisibleRow<Row> = {
      key: 'D:a',
      node: { kind: 'detail', key: 'D:a', parentKey: 'a', data: rows[0] } as DetailNode<Row>,
      depth: 1,
      hasChildren: false,
      expanded: false,
      index: 0,
    };
    const list = [visible('a', true, 0), detail, visible('a1', false, 1), visible('a2', false, 2)];
    expect(flatten(insertChildSummaryRows(list, model, order, columns))).toEqual([
      'a',
      'D:a',
      'a1',
      'a2',
      'S:a',
    ]);
  });

  it('uses the filtered order and skips children missing from the model', () => {
    const narrowed = sourceChildOrder(model, new Set(['a', 'a2']));
    const out = insertChildSummaryRows([visible('a', true, 0), visible('a2', false, 1)], model, narrowed, columns);
    const node = out.at(-1)!.node as SummaryNode;
    expect(node.count).toBe(1);
    expect(node.aggregates).toEqual({ qty: 6 });

    const ghost = new Map(order);
    ghost.set('a', ['ghost', 'a2']);
    const out2 = insertChildSummaryRows([visible('a', true, 0)], model, ghost, columns);
    expect((out2.at(-1)!.node as SummaryNode).count).toBe(1);
  });

  it('supports custom aggregate functions', () => {
    const cols: GridColumn<Row>[] = [{ field: 'qty', aggregate: (v) => v.length }];
    const out = insertChildSummaryRows([visible('a', true, 0)], model, order, cols);
    expect((out.at(-1)!.node as SummaryNode).aggregates).toEqual({ qty: 2 });
  });
});
