import { DETAIL_KEY_PREFIX, detailKeyOf, insertDetailRows, isDetailKey } from './detail';
import type { DetailNode, RowNode, VisibleRow } from './types';

interface Row {
  id: string;
}

const data = (id: string, depth: number, index: number): VisibleRow<Row> => ({
  key: id,
  node: {
    kind: 'data',
    key: id,
    data: { id },
    parentKey: null,
    depth,
    childKeys: [],
    sourceIndex: index,
  } as RowNode<Row>,
  depth,
  hasChildren: false,
  expanded: false,
  index,
});

describe('detail keys', () => {
  it('builds and recognises detail keys', () => {
    expect(detailKeyOf('a')).toBe(`${DETAIL_KEY_PREFIX}a`);
    expect(isDetailKey(detailKeyOf('a'))).toBe(true);
    expect(isDetailKey('a')).toBe(false);
  });
});

describe('insertDetailRows', () => {
  const rows = [data('a', 0, 0), data('a1', 1, 1), data('b', 0, 2)];

  it('returns the same list when nothing is open', () => {
    expect(insertDetailRows(rows, new Set())).toBe(rows);
  });

  it('returns the same list when no open key is visible', () => {
    expect(insertDetailRows(rows, new Set(['zzz']))).toBe(rows);
  });

  it('inserts a detail row right after its owner, sharing its index', () => {
    const out = insertDetailRows(rows, new Set(['a', 'b']));
    expect(out.map((r) => r.key)).toEqual(['a', detailKeyOf('a'), 'a1', 'b', detailKeyOf('b')]);
    const detail = out[1];
    expect(detail).toMatchObject({ depth: 1, hasChildren: false, expanded: false, index: 0 });
    expect(detail.node as DetailNode<Row>).toMatchObject({
      kind: 'detail',
      parentKey: 'a',
      data: { id: 'a' },
    });
    expect(out[0]).toBe(rows[0]);
  });

  it('puts a nested detail row one level deeper', () => {
    const out = insertDetailRows(rows, new Set(['a1']));
    expect(out[2]).toMatchObject({ key: detailKeyOf('a1'), depth: 2, index: 1 });
  });

  it('does not add detail rows for non data rows', () => {
    const group: VisibleRow<Row> = {
      key: 'g',
      node: {
        kind: 'group',
        key: 'g',
        field: 'f',
        value: 1,
        depth: 0,
        count: 1,
        aggregates: {},
        parentKey: null,
      },
      depth: 0,
      hasChildren: true,
      expanded: true,
      index: 0,
    };
    const list = [group];
    expect(insertDetailRows(list, new Set(['g']))).toBe(list);
  });
});
