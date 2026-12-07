import { act, createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { RdsTreeGrid } from './RdsTreeGrid';
import type { GridColumn } from '../core/types';
import type { RdsTreeGridProps, TreeGridApi } from './types';
import { editingFeature, selectionFeature } from '../features';

interface Row {
  id: string;
  kpi: string;
  owner: string;
  score: number;
  subtasks?: Row[];
}

const data: Row[] = [
  {
    id: 'a',
    kpi: 'Revenue',
    owner: 'Ann',
    score: 10,
    subtasks: [
      { id: 'a1', kpi: 'Revenue EU', owner: 'Ben', score: 4 },
      { id: 'a2', kpi: 'Revenue US', owner: 'Di', score: 6 },
    ],
  },
  {
    id: 'b',
    kpi: 'Safety',
    owner: 'Ed',
    score: 20,
    subtasks: [{ id: 'b1', kpi: 'Incidents', owner: 'Flo', score: 2 }],
  },
  { id: 'c', kpi: 'Quality', owner: 'Gus', score: 30 },
];

const columns: GridColumn<Row>[] = [
  { field: 'kpi', headerText: 'KPI', width: 200 },
  { field: 'owner', headerText: 'Owner', width: 120 },
  { field: 'score', headerText: 'Score', width: 80 },
];

const baseProps = { data, columns, rowKey: 'id' as const, childrenField: 'subtasks', height: 400 };

const shown = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-rtg-row]')).map(
    (el) => el.dataset.rtgRow
  );

function setup(props: Partial<RdsTreeGridProps<Row>> = {}) {
  const ref = createRef<TreeGridApi<Row>>();
  const view = render(<RdsTreeGrid<Row> {...baseProps} {...props} ref={ref} />);
  const scroller = view.container.querySelector<HTMLElement>('.rtg__scroller')!;
  const press = (key: string, init: KeyboardEventInit = {}) =>
    fireEvent.keyDown(scroller, { key, ...init });
  const active = () => ref.current!.getActiveCell();
  return { ref, scroller, press, active, ...view };
}

const multi = [selectionFeature({ mode: 'multiple' })];

describe('keyboard: cell navigation', () => {
  it('moves with the arrow keys and stays inside the grid', () => {
    const { press, active } = setup();
    press('ArrowDown');
    expect(active()).toEqual({ rowKey: 'b', field: 'kpi' });
    press('ArrowRight');
    expect(active()).toEqual({ rowKey: 'b', field: 'owner' });
    press('ArrowRight');
    press('ArrowRight');
    expect(active()).toEqual({ rowKey: 'b', field: 'score' });
    press('ArrowLeft');
    expect(active()).toEqual({ rowKey: 'b', field: 'owner' });
    press('ArrowUp');
    press('ArrowUp');
    expect(active()).toEqual({ rowKey: 'a', field: 'owner' });
    press('ArrowDown');
    press('ArrowDown');
    press('ArrowDown');
    expect(active()).toEqual({ rowKey: 'c', field: 'owner' });
  });

  it('jumps with Home, End, Ctrl+Home and Ctrl+End', () => {
    const { press, active } = setup();
    press('End');
    expect(active()).toEqual({ rowKey: 'a', field: 'score' });
    press('Home');
    expect(active()).toEqual({ rowKey: 'a', field: 'kpi' });
    press('End', { ctrlKey: true });
    expect(active()).toEqual({ rowKey: 'c', field: 'kpi' });
    press('Home', { ctrlKey: true });
    expect(active()).toEqual({ rowKey: 'a', field: 'kpi' });
  });

  it('pages down and up', () => {
    const many: Row[] = Array.from({ length: 100 }, (_, i) => ({
      id: `r${i}`,
      kpi: `Row ${i}`,
      owner: 'x',
      score: i,
    }));
    const { press, active, scroller } = setup({ data: many, childrenField: undefined });
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 360 });
    press('PageDown');
    const first = Number(active()!.rowKey.slice(1));
    expect(first).toBeGreaterThan(1);
    press('PageDown');
    expect(Number(active()!.rowKey.slice(1))).toBeGreaterThan(first);
    press('PageUp');
    press('PageUp');
    expect(active()!.rowKey).toBe('r0');
  });

  it('Enter moves down and Shift+Enter moves up', () => {
    const { press, active } = setup();
    press('Enter');
    expect(active()!.rowKey).toBe('b');
    press('Enter', { shiftKey: true });
    expect(active()!.rowKey).toBe('a');
  });

  it('mirrors left and right in right-to-left grids', () => {
    const { press, active } = setup({ enableRtl: true });
    press('ArrowLeft');
    expect(active()!.field).toBe('owner');
    press('ArrowRight');
    expect(active()!.field).toBe('kpi');
  });

  it('ignores keys it does not use and when navigation is off', () => {
    const { press, active, scroller } = setup();
    const event = new KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true });
    scroller.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    press('x');
    expect(active()).toBeNull();
  });

  it('does nothing with keyboardNavigation false or no rows', () => {
    const { press, active } = setup({ keyboardNavigation: false });
    press('ArrowDown');
    expect(active()).toBeNull();
  });

  it('does nothing for an empty grid', () => {
    const { press, active } = setup({ data: [] });
    press('ArrowDown');
    expect(active()).toBeNull();
    expect(screen.getByText('No records to display')).toBeInTheDocument();
  });

  it('leaves keys alone that come from inputs inside the grid', () => {
    const cols: GridColumn<Row>[] = [
      { field: 'kpi', headerText: 'KPI', cell: () => <input aria-label="inline" /> },
    ];
    const { active } = setup({ columns: cols });
    fireEvent.keyDown(screen.getAllByLabelText('inline')[0], { key: 'ArrowDown' });
    expect(active()).toBeNull();
  });

  it('clicking a cell makes it the active cell', () => {
    const { active } = setup();
    fireEvent.click(screen.getByText('Gus'));
    expect(active()).toEqual({ rowKey: 'c', field: 'owner' });
  });
});

describe('keyboard: expand and collapse', () => {
  it('Ctrl+Down expands every row and Ctrl+Up collapses them', () => {
    const { press } = setup();
    press('ArrowDown', { ctrlKey: true });
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'b1', 'c']);
    press('ArrowUp', { ctrlKey: true });
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('Ctrl+Shift+Down / Up expands and collapses the current row', () => {
    const { press } = setup();
    press('ArrowDown', { ctrlKey: true, shiftKey: true });
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
    press('ArrowUp', { ctrlKey: true, shiftKey: true });
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('Alt+Right expands and Alt+Left collapses, or moves to the parent', () => {
    const { press, active } = setup();
    press('ArrowRight', { altKey: true });
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
    press('ArrowDown');
    press('ArrowLeft', { altKey: true });
    expect(active()!.rowKey).toBe('a');
    press('ArrowLeft', { altKey: true });
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('Space toggles a parent row without a selection feature', () => {
    const { press } = setup();
    press(' ');
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'c']);
    press(' ');
    expect(shown()).toEqual(['a', 'b', 'c']);
  });
});

describe('keyboard: selection', () => {
  it('Space selects the active row and toggles it with Ctrl', () => {
    const onSelectionChange = jest.fn();
    const { press, ref } = setup({ features: multi, onSelectionChange });
    press(' ');
    expect(ref.current!.getSelectedKeys()).toEqual(['a']);
    press('ArrowDown');
    press(' ', { ctrlKey: true });
    expect(ref.current!.getSelectedKeys()).toEqual(['a', 'b']);
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['a', 'b']));
  });

  it('Ctrl+A selects all rows in multiple mode only', () => {
    const { press, ref } = setup({ features: multi });
    press('a', { ctrlKey: true });
    expect(ref.current!.getSelectedKeys()).toEqual(['a', 'b', 'c']);
  });

  it('Ctrl+A is ignored in single mode', () => {
    const { press, ref } = setup({ features: [selectionFeature({ mode: 'single' })] });
    press('A', { ctrlKey: true });
    expect(ref.current!.getSelectedKeys()).toEqual([]);
  });

  it('Shift+Arrow extends the selected rows', () => {
    const { press, ref } = setup({ features: multi, defaultExpandAll: true });
    press(' ');
    press('ArrowDown', { shiftKey: true });
    press('ArrowDown', { shiftKey: true });
    expect(ref.current!.getSelectedKeys()).toEqual(['a', 'a1', 'a2']);
  });

  it('Space toggles the row checkbox', () => {
    const { press, ref } = setup({ features: [selectionFeature({ checkbox: true })] });
    press(' ');
    expect(ref.current!.getSelectedKeys()).toContain('a');
    press(' ');
    expect(ref.current!.getSelectedKeys()).not.toContain('a');
  });

  it('Shift+Arrow and Shift+Click extend cell ranges, and Escape drops them', () => {
    const { press, ref, active } = setup({
      features: [selectionFeature({ unit: 'cell', mode: 'multiple' })],
    });
    press('ArrowDown');
    press('ArrowDown', { shiftKey: true });
    press('ArrowRight', { shiftKey: true });
    expect(ref.current!.getSelectedCells()).toHaveLength(4);
    expect(active()).toEqual({ rowKey: 'c', field: 'owner' });
    press('Escape');
    expect(ref.current!.getSelectedCells()).toEqual([]);
    press('ArrowDown');
    expect(ref.current!.getSelectedCells()).toEqual([]);
    press('Escape');
  });
});

describe('keyboard: copy', () => {
  const writeText = jest.fn(async () => undefined);
  beforeEach(() => {
    writeText.mockClear();
    Object.assign(navigator, { clipboard: { writeText } });
  });

  it('Ctrl+C copies the active cell', async () => {
    const onCopy = jest.fn();
    const { press } = setup({ onCopy });
    press('ArrowDown');
    press('c', { ctrlKey: true });
    await act(async () => undefined);
    expect(writeText).toHaveBeenCalledWith('Safety');
    expect(onCopy).toHaveBeenCalledWith({ text: 'Safety', rows: 1, cells: 1 });
  });

  it('copies selected rows, with headers on Ctrl+Shift+C or copyHeaders', async () => {
    const { press } = setup({ features: multi });
    press(' ');
    press('C', { metaKey: true, shiftKey: true });
    await act(async () => undefined);
    expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('KPI\tOwner\tScore'));
    press('c', { ctrlKey: true });
    await act(async () => undefined);
    expect(writeText).toHaveBeenLastCalledWith(expect.not.stringContaining('KPI'));
  });

  it('copies headers by default with copyHeaders', async () => {
    const { press } = setup({ features: multi, copyHeaders: true });
    press(' ');
    press('c', { ctrlKey: true });
    await act(async () => undefined);
    expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('KPI'));
  });

  it('copies nothing when no cell is active', async () => {
    const { press } = setup();
    press('c', { ctrlKey: true });
    await act(async () => undefined);
    expect(writeText).not.toHaveBeenCalled();
  });
});

describe('keyboard: editing keys', () => {
  it('F2 starts editing the active cell and Escape cancels it', () => {
    const { press, ref } = setup({
      features: [editingFeature({ mode: 'row' })],
    });
    press('ArrowRight');
    press('F2');
    expect(ref.current!.isEditing()).toBe(true);
    press('Escape');
    expect(ref.current!.isEditing()).toBe(false);
  });

  it('Enter starts editing with enterStartsEdit', () => {
    const { press, ref } = setup({
      features: [editingFeature({ mode: 'cell', enterStartsEdit: true })],
    });
    press('Enter');
    expect(ref.current!.isEditing()).toBe(true);
  });

  it('F2 is not handled without editing', () => {
    const { scroller } = setup();
    const event = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true });
    scroller.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('Delete removes the selected rows when deleting is allowed', async () => {
    const onRowDelete = jest.fn();
    const { press } = setup({
      features: [...multi, editingFeature({ allowDeleting: true, confirmDelete: false })],
      onRowDelete,
    });
    press(' ');
    press('Delete');
    await act(async () => undefined);
    expect(onRowDelete).toHaveBeenCalledWith(expect.objectContaining({ rowKeys: ['a'] }));
  });

  it('Delete deletes the active row when nothing is selected', async () => {
    const onRowDelete = jest.fn();
    const { press } = setup({
      features: [editingFeature({ allowDeleting: true, confirmDelete: false })],
      onRowDelete,
    });
    press('ArrowDown');
    press('Delete');
    await act(async () => undefined);
    expect(onRowDelete).toHaveBeenCalledWith(expect.objectContaining({ rowKeys: ['b'] }));
  });

  it('Delete is not handled without allowDeleting', () => {
    const { scroller } = setup();
    const event = new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true });
    scroller.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('keyboard: paste', () => {
  it('ignores paste without editing', () => {
    const { scroller } = setup();
    fireEvent.paste(scroller, { clipboardData: { getData: () => 'x\ty' } });
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('pastes tab separated values at the active cell with editing', async () => {
    const onRowSave = jest.fn();
    const { press, scroller } = setup({
      features: [editingFeature({ mode: 'batch' })],
      onRowSave,
    });
    press('ArrowRight');
    fireEvent.paste(scroller, {
      clipboardData: { getData: () => 'Zed\t7\nYan\t8\n' },
    });
    await act(async () => undefined);
    expect(document.querySelectorAll('.rtg__cell--dirty').length).toBeGreaterThan(0);
  });
});
