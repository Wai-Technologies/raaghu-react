import { resolveColumnLayout } from './column-layout';
import type { GridColumn } from './types';

type Row = { id: string };
const cols: GridColumn<Row>[] = [
  { field: 'a', width: 100 },
  { field: 'b', width: 200 },
  { field: 'c', width: 100 },
  { field: 'd', width: 100 },
];
const widths = (l: ReturnType<typeof resolveColumnLayout<Row>>) => l.columns.map((r) => r.width);

describe('resolveColumnLayout fill', () => {
  it('no fill: stored widths', () => {
    const l = resolveColumnLayout(cols, {}, 2);
    expect(widths(l)).toEqual([100, 200, 100, 100]);
    expect(l.totalWidth).toBe(500);
  });

  it("'all': every column grows by the same factor to the target width", () => {
    const l = resolveColumnLayout(cols, {}, 2, 1, { width: 1000, mode: 'all' });
    expect(widths(l)).toEqual([200, 400, 200, 200]);
    expect(l.totalWidth).toBe(1000);
    expect(l.columns[2].offset).toBe(600);
  });

  it("'center': pinned columns keep their width, the scrolling ones share the rest", () => {
    const l = resolveColumnLayout(cols, {}, 2, 1, { width: 700, mode: 'center' });
    expect(widths(l)).toEqual([100, 200, 200, 200]);
    expect(l.leftWidth).toBe(300);
    expect(l.totalWidth).toBe(700);
  });

  it('never shrinks: columns wider than the target keep their widths', () => {
    const l = resolveColumnLayout(cols, {}, 2, 1, { width: 400, mode: 'all' });
    expect(widths(l)).toEqual([100, 200, 100, 100]);
  });

  it('baseWidth (resize start / persisted width) stays the stored width', () => {
    const l = resolveColumnLayout(cols, { b: 250 }, 2, 1, { width: 1100, mode: 'all' });
    expect(l.columns.map((r) => r.baseWidth)).toEqual([100, 250, 100, 100]);
    expect(l.totalWidth).toBeCloseTo(1100);
  });

  it('applies after zoom (fill width is in rendered px)', () => {
    const l = resolveColumnLayout(cols, {}, 2, 0.5, { width: 500, mode: 'all' });
    expect(widths(l)).toEqual([100, 200, 100, 100]);
    expect(l.columns.map((r) => r.baseWidth)).toEqual([100, 200, 100, 100]);
  });
});
