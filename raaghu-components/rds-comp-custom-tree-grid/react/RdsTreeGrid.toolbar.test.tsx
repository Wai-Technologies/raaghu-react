import { act, createRef } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { RdsTreeGrid } from './RdsTreeGrid';
import type { GridColumn } from '../core/types';
import type { TreeGridApi } from './types';
import { editingFeature, filterFeature, selectionFeature } from '../features';
import * as exporter from '../export';

jest.mock('../export', () => {
  const actual = jest.requireActual('../export');
  return {
    ...actual,
    exportToExcel: jest.fn(async () => new Blob(['x'])),
    exportToPdf: jest.fn(async () => new Blob(['x'])),
    exportToCsv: jest.fn(async () => new Blob(['x'])),
    printGrid: jest.fn(async () => undefined),
  };
});

interface Row {
  id: string;
  kpi: string;
  owner: string;
  subtasks?: Row[];
}

const data: Row[] = [
  {
    id: 'a',
    kpi: 'Revenue',
    owner: 'Ann',
    subtasks: [
      { id: 'a1', kpi: 'Revenue EU', owner: 'Ben' },
      { id: 'a2', kpi: 'Revenue US', owner: 'Di' },
    ],
  },
  { id: 'b', kpi: 'Safety', owner: 'Ed', subtasks: [{ id: 'b1', kpi: 'Incidents', owner: 'Flo' }] },
  { id: 'c', kpi: 'Quality', owner: 'Gus' },
];

const columns: GridColumn<Row>[] = [
  { field: 'kpi', headerText: 'KPI', width: 200 },
  { field: 'owner', headerText: 'Owner', width: 120 },
];

const baseProps = { data, columns, rowKey: 'id' as const, childrenField: 'subtasks', height: 400 };

const shown = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-rtg-row]')).map(
    (el) => el.dataset.rtgRow
  );

const selectFeatures = [selectionFeature({ mode: 'multiple' })];
const editFeatures = [editingFeature({ mode: 'row', allowAdding: true, allowDeleting: true })];

beforeEach(() => {
  jest.clearAllMocks();
});

describe('toolbar: expand / collapse', () => {
  it('expands and collapses every row', () => {
    render(<RdsTreeGrid<Row> {...baseProps} toolbar={['expandAll', 'collapseAll']} />);
    expect(shown()).toEqual(['a', 'b', 'c']);
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(shown()).toEqual(['a', 'a1', 'a2', 'b', 'b1', 'c']);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }));
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('renders custom nodes and ignores unknown ids', () => {
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        toolbar={[<button key="mine">Mine</button>, <i data-testid="nokey" />, 'nope' as never]}
      />
    );
    expect(screen.getByRole('button', { name: 'Mine' })).toBeInTheDocument();
    expect(screen.getByTestId('nokey').parentElement?.tagName).toBe('SPAN');
  });
});

describe('toolbar: search', () => {
  it('debounces typing into a filter and clears it with Escape', async () => {
    const onFilterChange = jest.fn();
    render(<RdsTreeGrid<Row>
        {...baseProps}
        features={[filterFeature()]}
        toolbar={['search']}
        onFilterChange={onFilterChange}
      />);
    const input = screen.getByRole('textbox', { name: 'Search grid' });
    fireEvent.change(input, { target: { value: 'Safe' } });
    expect(onFilterChange).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(onFilterChange).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'Safe' }))
    );
    await waitFor(() => expect(shown()).toEqual(['b']));
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
    expect(onFilterChange).toHaveBeenLastCalledWith(expect.objectContaining({ search: '' }));
    await waitFor(() => expect(shown()).toEqual(['a', 'b', 'c']));
  });

  it('shows the search of a controlled filter', () => {
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={[filterFeature()]}
        toolbar={['search']}
        filter={{ columns: [], search: 'Qual' }}
      />
    );
    expect(screen.getByRole('textbox', { name: 'Search grid' })).toHaveValue('Qual');
    expect(shown()).toEqual(['c']);
  });
});

describe('toolbar: zoom', () => {
  it('steps and resets the zoom', () => {
    const onZoomChange = jest.fn();
    const { container } = render(
      <RdsTreeGrid<Row> {...baseProps} toolbar={['zoom']} onZoomChange={onZoomChange} />
    );
    const root = container.querySelector<HTMLElement>('.rtg')!;
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(onZoomChange).toHaveBeenLastCalledWith(1.1);
    expect(root.dataset.rtgZoom).toBe('1.1');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(onZoomChange).toHaveBeenLastCalledWith(0.9);
    fireEvent.click(screen.getByRole('button', { name: /Reset zoom/ }));
    expect(root.dataset.rtgZoom).toBe('1');
    expect(screen.getByRole('group', { name: '100%' })).toBeInTheDocument();
  });

  it('disables zoom out at the minimum and zoom in at the maximum', () => {
    const { rerender } = render(<RdsTreeGrid<Row> {...baseProps} toolbar={['zoom']} zoom={0.5} />);
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    rerender(<RdsTreeGrid<Row> {...baseProps} toolbar={['zoom']} zoom={5} />);
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
  });
});

describe('toolbar: density', () => {
  it('lists the densities and reports the choice', () => {
    const onDensityChange = jest.fn();
    const { container } = render(
      <RdsTreeGrid<Row> {...baseProps} toolbar={['density']} onDensityChange={onDensityChange} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Density' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Compact' }));
    expect(onDensityChange).toHaveBeenLastCalledWith('compact');
    expect(container.querySelector('.rtg')).toHaveClass('rtg--density-compact');
  });

  it('works in icon mode', () => {
    render(<RdsTreeGrid<Row> {...baseProps} toolbar={['density']} toolbarVariant="icon" />);
    fireEvent.click(screen.getByRole('button', { name: 'Density' }));
    expect(screen.getByRole('menuitem', { name: 'Comfortable' })).toBeInTheDocument();
  });
});

describe('toolbar: columns, export and print', () => {
  it('opens the column chooser', () => {
    render(<RdsTreeGrid<Row> {...baseProps} toolbar={['columnChooser']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Columns' }));
    expect(screen.getByRole('group', { name: 'Columns' })).toBeInTheDocument();
  });

  it('runs the export and print buttons through the export module', async () => {
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        toolbar={['excelExport', 'pdfExport', 'csvExport', 'print']}
        exportOptions={{ fileName: 'kpis.csv' }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'CSV' }));
    await waitFor(() => expect(exporter.exportToCsv).toHaveBeenCalled());
    expect(exporter.exportToCsv).toHaveBeenCalledWith(
      expect.objectContaining({ rows: expect.any(Array) }),
      expect.objectContaining({ fileName: 'kpis.csv' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Excel' }));
    await waitFor(() => expect(exporter.exportToExcel).toHaveBeenCalled());
    expect(exporter.exportToExcel).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ fileName: 'kpis.xlsx' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'PDF' }));
    await waitFor(() => expect(exporter.exportToPdf).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    await waitFor(() => expect(exporter.printGrid).toHaveBeenCalled());
  });

  it('exports with a default file name and every row for the all scope', async () => {
    const ref = createRef<TreeGridApi<Row>>();
    render(<RdsTreeGrid<Row> {...baseProps} ref={ref} />);
    await act(async () => {
      await ref.current!.exportToCsv({ scope: 'all' });
    });
    expect(exporter.exportToCsv).toHaveBeenCalledWith(
      expect.objectContaining({
        rows: expect.arrayContaining([expect.objectContaining({ depth: 1 })]),
      }),
      expect.objectContaining({ fileName: 'export.csv' })
    );
  });
});

describe('toolbar: indent / outdent', () => {
  it('enables the buttons from the selection and moves rows through onRowDrop', () => {
    const onRowDrop = jest.fn();
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={selectFeatures}
        defaultExpandAll
        toolbar={['indent', 'outdent']}
        onRowDrop={onRowDrop}
      />
    );
    expect(screen.getByRole('button', { name: 'Indent' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Outdent' })).toBeDisabled();
    fireEvent.click(screen.getByText('Revenue US'));
    expect(screen.getByRole('button', { name: 'Outdent' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Indent' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Indent' }));
    expect(onRowDrop).toHaveBeenCalledWith(
      expect.objectContaining({ source: 'indent', sourceKeys: ['a2'] })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Outdent' }));
    expect(onRowDrop).toHaveBeenLastCalledWith(expect.objectContaining({ source: 'outdent' }));
  });
});

describe('toolbar: editing buttons', () => {
  it('hides add / edit / delete without the editing feature', () => {
    render(<RdsTreeGrid<Row> {...baseProps} toolbar={['add', 'edit', 'delete']} />);
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('enables edit / delete once a row is selected and shows the pending state', () => {
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        features={[...selectFeatures, ...editFeatures]}
        toolbar={['add', 'edit', 'delete', 'update', 'cancel']}
      />
    );
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Update' })).toBeDisabled();
    fireEvent.click(screen.getByText('Safety'));
    expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Update' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('button', { name: 'Update' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  });
});

describe('toolbar: hidden rows', () => {
  it('is disabled with no hidden rows, lists them and shows them again', () => {
    const ref = createRef<TreeGridApi<Row>>();
    const onHiddenRowKeysChange = jest.fn();
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        ref={ref}
        toolbar={['hiddenRows']}
        onHiddenRowKeysChange={onHiddenRowKeysChange}
      />
    );
    expect(screen.getByRole('button', { name: 'Hidden rows (0)' })).toBeDisabled();
    act(() => ref.current!.hideRows(['b', 'c']));
    expect(shown()).toEqual(['a']);
    expect(onHiddenRowKeysChange).toHaveBeenLastCalledWith(new Set(['b', 'c']));
    fireEvent.click(screen.getByRole('button', { name: 'Hidden rows (2)' }));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByText('Safety')).toBeInTheDocument();
    expect(within(menu).getByText('Quality')).toBeInTheDocument();
    fireEvent.click(within(menu).getByText('Safety'));
    expect(shown()).toEqual(['a', 'b']);
    fireEvent.click(within(screen.getByRole('menu')).getByText('Quality'));
    expect(shown()).toEqual(['a', 'b', 'c']);
  });

  it('shows all hidden rows at once, in icon mode with a badge', () => {
    render(
      <RdsTreeGrid<Row>
        {...baseProps}
        toolbar={['hiddenRows']}
        toolbarVariant="icon"
        defaultHiddenRowKeys={['b', 'c', 'gone']}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Hidden rows/ }));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByText('gone')).toBeInTheDocument();
    fireEvent.click(within(menu).getByText('Show all hidden rows'));
    expect(shown()).toEqual(['a', 'b', 'c']);
  });
});
