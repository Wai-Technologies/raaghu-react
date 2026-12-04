import {
  buildRowModel,
  collectAncestorKeys,
  collectDescendantKeys,
  createRowKeyGetter,
} from './row-model';

interface Row {
  id?: string | number | null;
  parentId?: string | number | null;
  kids?: unknown;
  name?: string;
}

describe('createRowKeyGetter', () => {
  it('stringifies a field value', () => {
    expect(createRowKeyGetter<Row>('id')({ id: 5 })).toBe('5');
  });

  it('returns a key function unchanged', () => {
    const fn = (r: Row) => `k${String(r.id)}`;
    expect(createRowKeyGetter(fn)).toBe(fn);
  });
});

describe('buildRowModel (plain list)', () => {
  it('indexes a flat list as roots', () => {
    const m = buildRowModel<Row>([{ id: 1 }, { id: 2 }], { rowKey: 'id' });
    expect(m.isTree).toBe(false);
    expect(m.rootKeys).toEqual(['1', '2']);
    expect(m.nodes.get('2')).toMatchObject({ depth: 0, parentKey: null, sourceIndex: 1, childKeys: [] });
  });

  it('works with a key function and handles empty data', () => {
    const m = buildRowModel<Row>([{ name: 'a' }], { rowKey: (r) => String(r.name) });
    expect(m.rootKeys).toEqual(['a']);
    const empty = buildRowModel<Row>([], { rowKey: 'id' });
    expect(empty.nodes.size).toBe(0);
    expect(empty.isTree).toBe(false);
  });

  it('ignores the parent field when none is mapped', () => {
    const m = buildRowModel<Row>(
      [
        { id: 'a' },
        { id: 'b', parentId: 'a' },
      ],
      { rowKey: 'id' }
    );
    expect(m.rootKeys).toEqual(['a', 'b']);
  });
});

describe('buildRowModel (nested)', () => {
  const data: Row[] = [
    { id: 'a', kids: [{ id: 'a1', kids: [{ id: 'a1x' }] }, { id: 'a2' }] },
    { id: 'b', kids: [] },
    { id: 'c', kids: 'not an array' },
  ];

  it('records depth, parents, children and depth first source order', () => {
    const m = buildRowModel(data, { rowKey: 'id', childrenField: 'kids' });
    expect(m.isTree).toBe(true);
    expect(m.rootKeys).toEqual(['a', 'b', 'c']);
    expect([...m.nodes.keys()]).toEqual(['a', 'a1', 'a1x', 'a2', 'b', 'c']);
    expect(m.nodes.get('a')?.childKeys).toEqual(['a1', 'a2']);
    expect(m.nodes.get('a1x')).toMatchObject({ depth: 2, parentKey: 'a1' });
    expect(m.nodes.get('a2')?.sourceIndex).toBe(3);
    expect(m.nodes.get('b')?.childKeys).toEqual([]);
  });

  it('is not a tree when nothing has children', () => {
    const m = buildRowModel<Row>([{ id: 'a' }, { id: 'b' }], { rowKey: 'id', childrenField: 'kids' });
    expect(m.isTree).toBe(false);
  });

  it('skips duplicates and keyless rows together with their subtrees, warning once', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const m = buildRowModel<Row>(
      [
        { id: 'x', kids: [{ id: 'x1' }] },
        { id: 'x', kids: [{ id: 'lost' }] },
        { id: null, kids: [{ id: 'lost2' }] },
        { id: undefined },
        { id: 'y', kids: [{ id: 'x1' }] },
      ],
      { rowKey: 'id', childrenField: 'kids' }
    );
    expect([...m.nodes.keys()]).toEqual(['x', 'x1', 'y']);
    expect(m.nodes.get('y')?.childKeys).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('4 row(s) not shown');
    expect(String(warn.mock.calls[0][0])).toContain('with a duplicate key (first: "x")');
    expect(String(warn.mock.calls[0][0])).toContain('with no key');
    warn.mockRestore();
  });

  it('does not warn for clean data', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    buildRowModel(data, { rowKey: 'id', childrenField: 'kids' });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('handles very deep trees without recursion', () => {
    let root: Row = { id: 'n0' };
    const top = root;
    for (let i = 1; i < 5000; i++) {
      const child: Row = { id: `n${i}` };
      root.kids = [child];
      root = child;
    }
    const m = buildRowModel([top], { rowKey: 'id', childrenField: 'kids' });
    expect(m.nodes.size).toBe(5000);
    expect(m.nodes.get('n4999')?.depth).toBe(4999);
  });
});

describe('buildRowModel (flat with parent ids)', () => {
  const map = { rowKey: 'id' as const, parentIdField: 'parentId' };

  it('links children to parents and assigns depths regardless of row order', () => {
    const m = buildRowModel<Row>(
      [
        { id: 'a1x', parentId: 'a1' },
        { id: 'a1', parentId: 'a' },
        { id: 'a', parentId: null },
        { id: 'b', parentId: '' },
      ],
      map
    );
    expect(m.isTree).toBe(true);
    expect(m.rootKeys).toEqual(['a', 'b']);
    expect(m.nodes.get('a1x')).toMatchObject({ depth: 2, parentKey: 'a1' });
    expect(m.nodes.get('a1')).toMatchObject({ depth: 1, parentKey: 'a' });
    expect(m.nodes.get('a')?.childKeys).toEqual(['a1']);
    expect(m.orphanKeys).toEqual([]);
  });

  it('treats a missing parent as an orphan root', () => {
    const m = buildRowModel<Row>([{ id: 'a', parentId: 'ghost' }, { id: 'b' }], map);
    expect(m.rootKeys).toEqual(['a', 'b']);
    expect(m.orphanKeys).toEqual(['a']);
    expect(m.isTree).toBe(false);
  });

  it('treats a row that is its own parent as an orphan root', () => {
    const m = buildRowModel<Row>([{ id: 'a', parentId: 'a' }], map);
    expect(m.rootKeys).toEqual(['a']);
    expect(m.orphanKeys).toEqual(['a']);
  });

  it('matches numeric parent ids to string keys', () => {
    const m = buildRowModel<Row>([{ id: 1 }, { id: 2, parentId: 1 }], map);
    expect(m.nodes.get('2')?.parentKey).toBe('1');
  });

  it('breaks parent cycles by promoting a node to a root', () => {
    const m = buildRowModel<Row>(
      [
        { id: 'a', parentId: 'b' },
        { id: 'b', parentId: 'a' },
        { id: 'c', parentId: 'a' },
        { id: 'r', parentId: null },
      ],
      map
    );
    expect(m.rootKeys).toEqual(['r', 'a']);
    expect(m.orphanKeys).toEqual(['a']);
    expect(m.nodes.get('a')).toMatchObject({ parentKey: null, depth: 0, childKeys: ['b', 'c'] });
    expect(m.nodes.get('b')).toMatchObject({ depth: 1, childKeys: [] });
    expect(m.nodes.get('c')).toMatchObject({ depth: 1 });
  });

  it('warns about duplicate and missing keys in flat data', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const m = buildRowModel<Row>([{ id: 'a' }, { id: 'a' }, { id: '' }], map);
    expect(m.nodes.size).toBe(1);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('collectDescendantKeys / collectAncestorKeys', () => {
  const m = buildRowModel<Row>(
    [
      { id: 'a', kids: [{ id: 'a1', kids: [{ id: 'a1x' }] }, { id: 'a2' }] },
      { id: 'b' },
    ],
    { rowKey: 'id', childrenField: 'kids' }
  );

  it('collects every descendant', () => {
    expect(collectDescendantKeys(m, 'a').sort()).toEqual(['a1', 'a1x', 'a2']);
    expect(collectDescendantKeys(m, 'b')).toEqual([]);
    expect(collectDescendantKeys(m, 'zzz')).toEqual([]);
  });

  it('collects ancestors from the parent up', () => {
    expect(collectAncestorKeys(m, 'a1x')).toEqual(['a1', 'a']);
    expect(collectAncestorKeys(m, 'a')).toEqual([]);
    expect(collectAncestorKeys(m, 'zzz')).toEqual([]);
  });

  it('stops on a parent loop', () => {
    const looped = buildRowModel<Row>([{ id: 'a' }, { id: 'b' }], { rowKey: 'id' });
    looped.nodes.get('a')!.parentKey = 'b';
    looped.nodes.get('b')!.parentKey = 'a';
    expect(collectAncestorKeys(looped, 'a')).toEqual(['b', 'a']);
  });
});
