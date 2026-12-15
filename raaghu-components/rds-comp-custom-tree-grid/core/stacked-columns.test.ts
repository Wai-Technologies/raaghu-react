import { resolveColumnLayout } from './column-layout';
import { buildHeaderGroupRows, flattenColumns } from './stacked-columns';
import type { GridColumn } from './types';

const fields = (c: readonly GridColumn[]) => c.map((x) => x.field);

describe('flattenColumns', () => {
  it('returns plain columns as leaves with no depth', () => {
    const flat = flattenColumns([{ field: 'a' }, { field: 'b' }]);
    expect(fields(flat.leaves)).toEqual(['a', 'b']);
    expect(flat.depth).toBe(0);
    expect(flat.groupsOf.size).toBe(0);
  });

  it('flattens nested groups and records the ancestor chain, outermost first', () => {
    const grp: GridColumn = {
      field: 'grp',
      columns: [
        { field: 'x' },
        { field: 'inner', columns: [{ field: 'z' }] },
      ],
    };
    const flat = flattenColumns([{ field: 'name' }, grp]);
    expect(fields(flat.leaves)).toEqual(['name', 'x', 'z']);
    expect(flat.depth).toBe(2);
    expect(flat.groupsOf.has('name')).toBe(false);
    expect(fields(flat.groupsOf.get('x')!)).toEqual(['grp']);
    expect(fields(flat.groupsOf.get('z')!)).toEqual(['grp', 'inner']);
  });

  it('hides the leaves of a hidden group without mutating the input', () => {
    const leaf: GridColumn = { field: 'h1' };
    const flat = flattenColumns([{ field: 'hid', visible: false, columns: [leaf] }]);
    expect(flat.leaves[0].visible).toBe(false);
    expect(leaf.visible).toBeUndefined();
  });

  it('treats a group with an empty columns array as a leaf', () => {
    const flat = flattenColumns([{ field: 'g', columns: [] }]);
    expect(fields(flat.leaves)).toEqual(['g']);
    expect(flat.depth).toBe(0);
  });
});

describe('buildHeaderGroupRows', () => {
  const columns: GridColumn[] = [
    { field: 'name', width: 100 },
    {
      field: 'grp',
      headerText: 'Group',
      columns: [
        { field: 'x', width: 50 },
        { field: 'y', width: 60 },
        { field: 'inner', columns: [{ field: 'z', width: 70 }] },
      ],
    },
  ];

  it('returns no rows without depth', () => {
    const flat = flattenColumns([{ field: 'a' }]);
    const layout = resolveColumnLayout(flat.leaves);
    expect(buildHeaderGroupRows(layout, flat.groupsOf, flat.depth)).toEqual([]);
  });

  it('merges neighbouring leaves of the same group and adds blank fillers', () => {
    const flat = flattenColumns(columns);
    const layout = resolveColumnLayout(flat.leaves);
    const rows = buildHeaderGroupRows(layout, flat.groupsOf, flat.depth);
    expect(rows).toHaveLength(2);

    expect(rows[0].map((s) => [s.group?.field ?? null, s.fields, s.width, s.offset])).toEqual([
      [null, ['name'], 100, 0],
      ['grp', ['x', 'y', 'z'], 180, 100],
    ]);
    expect(rows[0][0].key).toBe('0:_:name');
    expect(rows[0][1].key).toBe('0:grp:x');

    expect(rows[1].map((s) => [s.group?.field ?? null, s.fields])).toEqual([
      [null, ['name']],
      [null, ['x']],
      [null, ['y']],
      ['inner', ['z']],
    ]);
  });

  it('starts a new segment when the pin changes', () => {
    const flat = flattenColumns([
      {
        field: 'g',
        columns: [
          { field: 'l', width: 50, frozen: 'left' },
          { field: 'c', width: 60 },
        ],
      },
    ]);
    const layout = resolveColumnLayout(flat.leaves);
    const rows = buildHeaderGroupRows(layout, flat.groupsOf, flat.depth);
    expect(rows[0].map((s) => [s.pin, s.fields, s.width])).toEqual([
      ['left', ['l'], 50],
      ['center', ['c'], 60],
    ]);
  });

  it('uses the rightmost leaf offset for right pinned groups', () => {
    const flat = flattenColumns([
      {
        field: 'g',
        columns: [
          { field: 'r1', width: 40, frozen: 'right' },
          { field: 'r2', width: 50, frozen: 'right' },
        ],
      },
    ]);
    const layout = resolveColumnLayout(flat.leaves);
    const rows = buildHeaderGroupRows(layout, flat.groupsOf, flat.depth);
    expect(rows[0]).toHaveLength(1);
    expect(rows[0][0]).toMatchObject({ pin: 'right', width: 90, offset: 0, fields: ['r1', 'r2'] });
  });

  it('skips hidden leaves', () => {
    const flat = flattenColumns([
      { field: 'g', columns: [{ field: 'a', width: 50 }, { field: 'b', width: 60, visible: false }] },
    ]);
    const layout = resolveColumnLayout(flat.leaves);
    const rows = buildHeaderGroupRows(layout, flat.groupsOf, flat.depth);
    expect(rows[0][0].fields).toEqual(['a']);
  });
});
