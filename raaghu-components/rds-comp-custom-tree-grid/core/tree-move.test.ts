import { buildRowModel } from './row-model';
import {
  insertRows,
  moveRows,
  normalizeSourceKeys,
  resolveDrop,
  resolveExternalDrop,
  resolveIndent,
  resolveOutdent,
} from './tree-move';

interface Row {
  id: string | number;
  name?: string;
  parentId?: string | number | null;
  kids?: Row[];
}

const nested: Row[] = [
  {
    id: 'a',
    kids: [
      { id: 'a1', kids: [{ id: 'a1x' }] },
      { id: 'a2' },
    ],
  },
  { id: 'b' },
  { id: 'c', kids: [{ id: 'c1' }] },
];
const nestedMap = { rowKey: 'id' as const, childrenField: 'kids' };
const nestedModel = buildRowModel(nested, nestedMap);
const ids = (rows: readonly Row[] | undefined) => (rows ?? []).map((r) => r.id);

const flat: Row[] = [
  { id: 'a', parentId: null },
  { id: 'a1', parentId: 'a' },
  { id: 'a1x', parentId: 'a1' },
  { id: 'a2', parentId: 'a' },
  { id: 'b', parentId: null },
];
const flatMap = { rowKey: 'id' as const, parentIdField: 'parentId' };
const flatModel = buildRowModel(flat, flatMap);
const flatIds = (rows: readonly Row[]) => rows.map((r) => `${r.id}<${r.parentId ?? ''}`);

describe('normalizeSourceKeys', () => {
  it('drops picks under another pick and unknown keys', () => {
    expect(normalizeSourceKeys(nestedModel, ['a', 'a1x', 'b', 'zzz'])).toEqual(['a', 'b']);
    expect(normalizeSourceKeys(nestedModel, ['a1x', 'a2'])).toEqual(['a1x', 'a2']);
    expect(normalizeSourceKeys(nestedModel, [])).toEqual([]);
  });
});

describe('resolveDrop', () => {
  it('returns null for an unknown target or no usable sources', () => {
    expect(resolveDrop(nestedModel, ['a'], 'zzz', 'before')).toBeNull();
    expect(resolveDrop(nestedModel, ['zzz'], 'a', 'before')).toBeNull();
    expect(resolveDrop(nestedModel, [], 'a', 'before')).toBeNull();
  });

  it('rejects dropping onto itself or into its own subtree', () => {
    expect(resolveDrop(nestedModel, ['a'], 'a', 'before')).toBeNull();
    expect(resolveDrop(nestedModel, ['a'], 'a1x', 'inside')).toBeNull();
    expect(resolveDrop(nestedModel, ['a1', 'b'], 'a1x', 'after')).toBeNull();
  });

  it('computes the index among source siblings without the moved rows', () => {
    expect(resolveDrop(nestedModel, ['a'], 'b', 'before')).toEqual({
      sourceKeys: ['a'],
      targetKey: 'b',
      position: 'before',
      parentKey: null,
      index: 0,
    });
    expect(resolveDrop(nestedModel, ['a'], 'b', 'after')).toMatchObject({ parentKey: null, index: 1 });
    expect(resolveDrop(nestedModel, ['a2'], 'a1', 'after')).toMatchObject({ parentKey: 'a', index: 1 });
    expect(resolveDrop(nestedModel, ['a1'], 'a2', 'before')).toMatchObject({ parentKey: 'a', index: 0 });
  });

  it('drops inside as the last child (not counting moved rows)', () => {
    expect(resolveDrop(nestedModel, ['b'], 'a', 'inside')).toMatchObject({ parentKey: 'a', index: 2 });
    expect(resolveDrop(nestedModel, ['a1'], 'a', 'inside')).toMatchObject({ parentKey: 'a', index: 1 });
    expect(resolveDrop(nestedModel, ['a'], 'b', 'inside')).toMatchObject({ parentKey: 'b', index: 0 });
  });
});

describe('resolveIndent / resolveOutdent', () => {
  it('indents under the previous sibling, appended last', () => {
    expect(resolveIndent(nestedModel, ['b'])).toMatchObject({
      parentKey: 'a',
      position: 'inside',
      index: 2,
    });
    expect(resolveIndent(nestedModel, ['a2'])).toMatchObject({ parentKey: 'a1', index: 1 });
  });

  it('skips moving siblings when finding the previous one', () => {
    expect(resolveIndent(nestedModel, ['a', 'b'])).toBeNull();
    expect(resolveIndent(nestedModel, ['a2', 'a1'])).toBeNull();
  });

  it('returns null for the first row or no sources', () => {
    expect(resolveIndent(nestedModel, ['a'])).toBeNull();
    expect(resolveIndent(nestedModel, [])).toBeNull();
    expect(resolveIndent(nestedModel, ['zzz'])).toBeNull();
  });

  it('uses the visible sibling order to pick the previous sibling', () => {
    const visible = (p: string | null) => (p === null ? ['c', 'b', 'a'] : []);
    expect(resolveIndent(nestedModel, ['b'], visible)).toMatchObject({ parentKey: 'c' });
    const none = () => ['b'];
    expect(resolveIndent(nestedModel, ['b'], none)).toBeNull();
  });

  it('outdents right after the parent', () => {
    expect(resolveOutdent(nestedModel, ['a1x'])).toMatchObject({
      parentKey: 'a',
      position: 'after',
      index: 1,
      targetKey: 'a1',
    });
    expect(resolveOutdent(nestedModel, ['a2'])).toMatchObject({ parentKey: null, index: 1 });
  });

  it('returns null at the root or with no sources', () => {
    expect(resolveOutdent(nestedModel, ['a'])).toBeNull();
    expect(resolveOutdent(nestedModel, [])).toBeNull();
  });
});

describe('resolveExternalDrop', () => {
  it('returns null for an unknown target', () => {
    expect(resolveExternalDrop(nestedModel, ['x'], 'zzz', 'before')).toBeNull();
  });

  it('passes source keys through and computes the target side', () => {
    expect(resolveExternalDrop(nestedModel, ['x', 'y'], 'a', 'inside')).toEqual({
      sourceKeys: ['x', 'y'],
      targetKey: 'a',
      position: 'inside',
      parentKey: 'a',
      index: 2,
    });
    expect(resolveExternalDrop(nestedModel, ['x'], 'b', 'before')).toMatchObject({
      parentKey: null,
      index: 1,
    });
    expect(resolveExternalDrop(nestedModel, ['x'], 'b', 'after')).toMatchObject({
      parentKey: null,
      index: 2,
    });
    expect(resolveExternalDrop(nestedModel, ['x'], 'a1x', 'after')).toMatchObject({
      parentKey: 'a1',
      index: 1,
    });
  });
});

describe('moveRows (nested)', () => {
  it('moves to the root and reorders with selection order', () => {
    const p = resolveDrop(nestedModel, ['a2', 'b'], 'c', 'before')!;
    const next = moveRows(nested, p, nestedMap);
    expect(ids(next)).toEqual(['a', 'a2', 'b', 'c']);
    expect(ids(next[0].kids)).toEqual(['a1']);
  });

  it('keeps the selection order, not the data order', () => {
    const p = resolveDrop(nestedModel, ['b', 'a2'], 'c', 'before')!;
    expect(ids(moveRows(nested, p, nestedMap))).toEqual(['a', 'b', 'a2', 'c']);
  });

  it('moves into a deeper parent and keeps untouched branches by identity', () => {
    const p = resolveDrop(nestedModel, ['b'], 'a1x', 'inside')!;
    const next = moveRows(nested, p, nestedMap);
    expect(ids(next)).toEqual(['a', 'c']);
    expect(ids(next[0].kids![0].kids![0].kids)).toEqual(['b']);
    expect(next[1]).toBe(nested[1 + 1]);
    expect(ids(nested[0].kids![0].kids)).toEqual(['a1x']);
  });
});

describe('moveRows (flat)', () => {
  it('rewrites the parent id and keeps the moved subtree order', () => {
    const p = resolveDrop(flatModel, ['a2'], 'b', 'inside')!;
    expect(flatIds(moveRows(flat, p, flatMap))).toEqual([
      'a<',
      'a1<a',
      'a1x<a1',
      'b<',
      'a2<b',
    ]);
  });

  it('moves a root before another root', () => {
    const p = resolveDrop(flatModel, ['b'], 'a', 'before')!;
    const next = moveRows(flat, p, flatMap);
    expect(next[0].id).toBe('b');
    expect(next[0].parentId).toBeNull();
  });

  it('moves plain lists without a parent field', () => {
    const list: Row[] = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const m = { rowKey: 'id' as const };
    const model = buildRowModel(list, m);
    const p = resolveDrop(model, ['3'], '1', 'before')!;
    expect(ids(moveRows(list, p, m))).toEqual([3, 1, 2]);
  });
});

describe('insertRows (nested)', () => {
  const newRow: Row = { id: 'n' };

  it('splices at the root, clamping the index', () => {
    expect(ids(insertRows(nested, [newRow], { parentKey: null, index: 1 }, nestedMap))).toEqual([
      'a',
      'n',
      'b',
      'c',
    ]);
    expect(ids(insertRows(nested, [newRow], { parentKey: null, index: 99 }, nestedMap))).toEqual([
      'a',
      'b',
      'c',
      'n',
    ]);
  });

  it('inserts into a nested parent and creates the child list when missing', () => {
    const inA = insertRows(nested, [newRow], { parentKey: 'a', index: 1 }, nestedMap);
    expect(ids(inA[0].kids)).toEqual(['a1', 'n', 'a2']);
    expect(inA[1]).toBe(nested[1]);
    const inB = insertRows(nested, [newRow], { parentKey: 'b', index: 0 }, nestedMap);
    expect(ids(inB[1].kids)).toEqual(['n']);
    const deep = insertRows(nested, [newRow], { parentKey: 'a1x', index: 0 }, nestedMap);
    expect(ids(deep[0].kids![0].kids![0].kids)).toEqual(['n']);
  });

  it('clamps the index inside a parent and leaves the source untouched', () => {
    const out = insertRows(nested, [newRow], { parentKey: 'a', index: 50 }, nestedMap);
    expect(ids(out[0].kids)).toEqual(['a1', 'a2', 'n']);
    expect(ids(nested[0].kids)).toEqual(['a1', 'a2']);
  });
});

describe('insertRows (flat)', () => {
  const row = (id: string): Row => ({ id, parentId: 'ignored' });

  it('inserts before the index-th sibling', () => {
    const out = insertRows(flat, [row('n')], { parentKey: 'a', index: 1 }, flatMap);
    expect(flatIds(out)).toEqual(['a<', 'a1<a', 'a1x<a1', 'n<a', 'a2<a', 'b<']);
  });

  it('appends after the last sibling subtree', () => {
    const data: Row[] = [
      { id: 'a', parentId: null },
      { id: 'a2', parentId: 'a' },
      { id: 'a1', parentId: 'a' },
      { id: 'a1x', parentId: 'a1' },
      { id: 'b', parentId: null },
    ];
    const out = insertRows(data, [row('n')], { parentKey: 'a', index: 2 }, flatMap);
    expect(flatIds(out)).toEqual(['a<', 'a2<a', 'a1<a', 'a1x<a1', 'n<a', 'b<']);
  });

  it('appends after the last root block', () => {
    const out = insertRows(flat, [row('n')], { parentKey: null, index: 2 }, flatMap);
    expect(flatIds(out)).toEqual(['a<', 'a1<a', 'a1x<a1', 'a2<a', 'b<', 'n<']);
  });

  it('inserts right after the parent when it has no children yet', () => {
    const out = insertRows(flat, [row('n')], { parentKey: 'a2', index: 0 }, flatMap);
    expect(flatIds(out)).toEqual(['a<', 'a1<a', 'a1x<a1', 'a2<a', 'n<a2', 'b<']);
  });

  it('appends at the end when the parent is unknown and has no siblings', () => {
    const out = insertRows(flat, [row('n')], { parentKey: 'ghost', index: 0 }, flatMap);
    expect(out[out.length - 1].id).toBe('n');
  });

  it('writes the parent id value, keeping numeric ids numeric', () => {
    const data: Row[] = [
      { id: 1, parentId: null },
      { id: 2, parentId: 1 },
    ];
    const out = insertRows(data, [{ id: 3 }], { parentKey: '1', index: 1 }, flatMap);
    expect(out.map((r) => [r.id, r.parentId])).toEqual([
      [1, null],
      [2, 1],
      [3, 1],
    ]);
  });

  it('writes the raw key for function row keys', () => {
    const map = { rowKey: (r: Row) => String(r.id), parentIdField: 'parentId' };
    const out = insertRows(flat, [{ id: 'n' }], { parentKey: 'a', index: 0 }, map);
    expect(out.find((r) => r.id === 'n')?.parentId).toBe('a');
  });

  it('treats empty parent ids as roots', () => {
    const data: Row[] = [
      { id: 'a', parentId: '' },
      { id: 'b', parentId: null },
    ];
    const out = insertRows(data, [{ id: 'n' }], { parentKey: null, index: 1 }, flatMap);
    expect(out.map((r) => r.id)).toEqual(['a', 'n', 'b']);
  });

  it('inserts into a plain list without touching rows', () => {
    const list: Row[] = [{ id: 1 }, { id: 2 }];
    const out = insertRows(list, [{ id: 3 }], { parentKey: null, index: 1 }, { rowKey: 'id' });
    expect(ids(out)).toEqual([1, 3, 2]);
    expect(out[1]).toEqual({ id: 3 });
  });

  it('handles an empty list', () => {
    const out = insertRows([], [{ id: 'n' }], { parentKey: null, index: 0 }, flatMap);
    expect(flatIds(out)).toEqual(['n<']);
  });
});
