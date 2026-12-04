import {
  COLLAPSED_ALL,
  EXPANDED_ALL,
  expandedKeyList,
  expansionFromKeys,
  isKeyExpanded,
  setKeyExpanded,
  setKeysExpanded,
} from './flatten';
import { parseFilterBarInput } from './filter-bar';
import { checkStateOf, partialAncestors, toggleChecked } from './hierarchy-select';
import { buildRowModel, collectAncestorKeys } from './row-model';
import { moveRows, resolveDrop } from './tree-move';
import { parseTsv, toTsv } from './clipboard';

interface Row {
  id: string;
  name: string;
  parentId?: string | null;
  subtasks?: Row[];
}

const nested: Row[] = [
  {
    id: 'a',
    name: 'A',
    subtasks: [
      { id: 'a1', name: 'A1', subtasks: [{ id: 'a1x', name: 'A1x' }] },
      { id: 'a2', name: 'A2' },
    ],
  },
  { id: 'b', name: 'B', subtasks: [{ id: 'b1', name: 'B1' }] },
  { id: 'c', name: 'C' },
];
const nestedMapping = { rowKey: 'id' as const, childrenField: 'subtasks' };

const flat: Row[] = [
  { id: 'a', name: 'A', parentId: null },
  { id: 'a1', name: 'A1', parentId: 'a' },
  { id: 'a2', name: 'A2', parentId: 'a' },
  { id: 'b', name: 'B', parentId: null },
];
const flatMapping = { rowKey: 'id' as const, parentIdField: 'parentId' };

const childIds = (rows: readonly Row[] | undefined) => (rows ?? []).map((r) => r.id);

describe('expansion state', () => {
  it('toggles single keys and keeps the same object when nothing changes', () => {
    const s1 = setKeyExpanded(COLLAPSED_ALL, 'a', true);
    expect(isKeyExpanded(s1, 'a')).toBe(true);
    expect(isKeyExpanded(s1, 'b')).toBe(false);
    expect(setKeyExpanded(s1, 'a', true)).toBe(s1);
    expect(isKeyExpanded(setKeyExpanded(s1, 'a', false), 'a')).toBe(false);
  });

  it('expand all is the default with collapsed exceptions', () => {
    const s = setKeysExpanded(EXPANDED_ALL, ['b'], false);
    expect(isKeyExpanded(s, 'a')).toBe(true);
    expect(isKeyExpanded(s, 'b')).toBe(false);
    expect(setKeysExpanded(s, ['a'], true)).toBe(s);
  });

  it('round-trips a controlled key list, keeping keys of rows not loaded yet', () => {
    const s = expansionFromKeys(['a', 'not-loaded']);
    expect(isKeyExpanded(s, 'a')).toBe(true);
    expect(isKeyExpanded(s, 'not-loaded')).toBe(true);
    expect(expandedKeyList(s, () => ['a', 'b'])).toEqual(['a', 'not-loaded']);
  });

  it('lists expandable keys minus collapsed ones after expand all', () => {
    const s = setKeyExpanded(EXPANDED_ALL, 'b', false);
    const expandable = jest.fn(() => ['a', 'a1', 'b']);
    expect(expandedKeyList(s, expandable)).toEqual(['a', 'a1']);
    // Only walked when needed.
    expandedKeyList(expansionFromKeys(['a']), expandable);
    expect(expandable).toHaveBeenCalledTimes(1);
  });
});

describe('buildRowModel', () => {
  it('indexes nested data with depth and parents', () => {
    const model = buildRowModel(nested, nestedMapping);
    expect(model.isTree).toBe(true);
    expect(model.rootKeys).toEqual(['a', 'b', 'c']);
    expect(model.nodes.get('a1x')?.depth).toBe(2);
    expect(model.nodes.get('a1x')?.parentKey).toBe('a1');
    expect(model.nodes.get('a')?.childKeys).toEqual(['a1', 'a2']);
    expect(collectAncestorKeys(model, 'a1x')).toEqual(expect.arrayContaining(['a', 'a1']));
  });

  it('indexes flat parent-id data', () => {
    const model = buildRowModel(flat, flatMapping);
    expect(model.rootKeys).toEqual(['a', 'b']);
    expect(model.nodes.get('a')?.childKeys).toEqual(['a1', 'a2']);
  });

  it('drops duplicate and missing keys (first row wins)', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const model = buildRowModel(
      [
        { id: 'x', name: 'first' },
        { id: 'x', name: 'second' },
        { id: '', name: 'no key' },
      ] as Row[],
      { rowKey: 'id' }
    );
    expect(model.nodes.size).toBe(1);
    expect(model.nodes.get('x')?.data.name).toBe('first');
    warn.mockRestore();
  });
});

describe('resolveDrop + moveRows', () => {
  const model = buildRowModel(nested, nestedMapping);

  it('drops before / after a sibling, indexing among siblings without the source', () => {
    expect(resolveDrop(model, ['c'], 'a', 'before')).toMatchObject({ parentKey: null, index: 0 });
    expect(resolveDrop(model, ['a'], 'c', 'after')).toMatchObject({ parentKey: null, index: 2 });
  });

  it('drops inside a row as its last child', () => {
    expect(resolveDrop(model, ['c'], 'b', 'inside')).toMatchObject({ parentKey: 'b', index: 1 });
  });

  it('rejects dropping a row onto itself or into its own subtree', () => {
    expect(resolveDrop(model, ['a'], 'a', 'inside')).toBeNull();
    expect(resolveDrop(model, ['a'], 'a1x', 'after')).toBeNull();
  });

  it('ignores picks whose ancestor is also dragged', () => {
    expect(resolveDrop(model, ['a', 'a1'], 'c', 'after')?.sourceKeys).toEqual(['a']);
  });

  it('reparents nested data immutably', () => {
    const placement = resolveDrop(model, ['a2'], 'b', 'inside')!;
    const next = moveRows(nested, placement, nestedMapping);
    expect(childIds(next[0].subtasks)).toEqual(['a1']);
    expect(childIds(next[1].subtasks)).toEqual(['b1', 'a2']);
    // Source untouched, untouched subtree keeps identity.
    expect(childIds(nested[0].subtasks)).toEqual(['a1', 'a2']);
    expect(next[2]).toBe(nested[2]);
  });

  it('reparents flat data by rewriting the parent id', () => {
    const flatModel = buildRowModel(flat, flatMapping);
    const placement = resolveDrop(flatModel, ['a2'], 'b', 'inside')!;
    const next = moveRows(flat, placement, flatMapping);
    expect(next.find((r) => r.id === 'a2')?.parentId).toBe('b');
  });
});

describe('hierarchy checkbox selection', () => {
  const model = buildRowModel(nested, nestedMapping);

  it('checking a parent checks its subtree; one child makes the parent partial', () => {
    const all = toggleChecked(model, new Set(), 'a', true, true);
    expect([...all].sort()).toEqual(['a', 'a1', 'a1x', 'a2']);

    const one = toggleChecked(model, new Set(), 'a2', true, true);
    const partial = partialAncestors(model, one);
    expect(checkStateOf('a', one, partial)).toBe('indeterminate');
    expect(checkStateOf('a2', one, partial)).toBe('checked');
  });
});

describe('filter bar input', () => {
  it('parses number operators and ranges', () => {
    expect(parseFilterBarInput('v', 'number', '>5')).toMatchObject({
      operator: 'gt',
      value: 5,
    });
    expect(parseFilterBarInput('v', 'number', '1..9')).toMatchObject({
      operator: 'between',
      value: 1,
      value2: 9,
    });
    expect(parseFilterBarInput('v', 'number', 'abc')).toBeNull();
    expect(parseFilterBarInput('v', 'string', '   ')).toBeNull();
  });
});

describe('clipboard TSV', () => {
  it('round-trips cells with tabs, quotes and newlines', () => {
    const matrix = [
      ['a', 'b\tc'],
      ['line\nbreak', 'say "hi"'],
    ];
    expect(parseTsv(toTsv(matrix))).toEqual(matrix);
  });
});
