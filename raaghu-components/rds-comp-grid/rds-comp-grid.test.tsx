import { createRef } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { axe } from 'jest-axe';
import RdsCompGrid, { RdsCompGridColumn, RdsCompGridRef } from './rds-comp-grid';

jest.mock('@hello-pangea/dnd', () => ({
  DragDropContext: ({ children }: any) => <>{children}</>,
  Droppable: ({ children }: any) => children({ innerRef: jest.fn(), droppableProps: {}, placeholder: null }, {}),
  Draggable: ({ children }: any) => children({ innerRef: jest.fn(), draggableProps: {}, dragHandleProps: {} }, {}),
}));
jest.mock('@dnd-kit/sortable', () => ({
  useSortable: () => ({ attributes: {}, listeners: {}, setNodeRef: jest.fn(), transform: null, transition: null, isDragging: false }),
}));
jest.mock('@dnd-kit/utilities', () => ({ CSS: { Transform: { toString: jest.fn() } } }));
jest.mock('@mui/x-date-pickers/DatePicker', () => ({ DatePicker: ({ _slotProps }: any) => <input data-testid="date-picker" /> }));
jest.mock('@mui/x-date-pickers/LocalizationProvider', () => ({ LocalizationProvider: ({ children }: any) => <>{children}</> }));
jest.mock('@mui/x-date-pickers/AdapterDateFns', () => ({ AdapterDateFns: class {} }));
jest.mock('../../raaghu-elements/rds-button/rds-button', () => ({
  __esModule: true,
  default: ({ text, onClick, children, 'aria-label': ariaLabel }: any) => (
    <button onClick={onClick} aria-label={ariaLabel || text || undefined}>{text ?? children}</button>
  ),
}));

const sampleColumns: RdsCompGridColumn[] = [
  { key: 'name', name: 'Name' },
  { key: 'age', name: 'Age' },
  { key: 'role', name: 'Role' },
];

const sampleData = [
  { id: '1', name: 'Alice', age: 30, role: 'Admin' },
  { id: '2', name: 'Bob', age: 25, role: 'User' },
];

describe('RdsCompGrid', () => {
  describe('Basic Rendering', () => {
    it('renders without crashing', () => {
      const { container } = render(
        <RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />
      );
      expect(container).toBeInTheDocument();
    });

    it('renders column headers', () => {
      render(<RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />);
      expect(screen.getByText('Name')).toBeInTheDocument();
      expect(screen.getByText('Age')).toBeInTheDocument();
      expect(screen.getByText('Role')).toBeInTheDocument();
    });

    it('renders row data', () => {
      render(<RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />);
      expect(screen.getByText('Alice')).toBeInTheDocument();
      expect(screen.getByText('Bob')).toBeInTheDocument();
    });

    it('renders with empty data', () => {
      const { container } = render(
        <RdsCompGrid tableHeaders={sampleColumns} tableData={[]} />
      );
      expect(container).toBeInTheDocument();
    });
  });

  describe('Feature Flags', () => {
    it('renders with sort enabled', () => {
      const { container } = render(
        <RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} isSort />
      );
      expect(container).toBeInTheDocument();
    });

    it('renders with filter enabled', () => {
      const { container } = render(
        <RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} isFilter />
      );
      expect(container).toBeInTheDocument();
    });

    it('renders with checkbox selection enabled', () => {
      const { container } = render(
        <RdsCompGrid
          tableHeaders={sampleColumns}
          tableData={sampleData}
          enableCheckboxSelection
        />
      );
      expect(container).toBeInTheDocument();
    });

    it('renders with inline editing enabled', () => {
      const { container } = render(
        <RdsCompGrid
          tableHeaders={sampleColumns}
          tableData={sampleData}
          enableInlineEdit
        />
      );
      expect(container).toBeInTheDocument();
    });
  });

  describe('Sorting and columns', () => {
    it('reports the new sort direction', () => {
      const onSortChange = jest.fn();
      const cols = sampleColumns.map((c) => ({ ...c, isSort: true }));
      render(<RdsCompGrid tableHeaders={cols} tableData={sampleData} isSort onSortChange={onSortChange} />);
      fireEvent.click(screen.getByText('Name'));
      expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'asc' });
      fireEvent.click(screen.getByText('Name'));
      expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'desc' });
    });

    it('shows a column added after mount', () => {
      const { rerender } = render(<RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />);
      rerender(
        <RdsCompGrid tableHeaders={[...sampleColumns, { key: 'city', name: 'City' }]} tableData={sampleData} />
      );
      expect(screen.getByText('City')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has no axe accessibility violations', async () => {
      const { container } = render(
        <RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('RdsCompGrid audit fixes', () => {
  it('escapes CSV cells and neutralises formula injection', () => {
    const ref = { current: null as any };
    const data = [{ id: '1', name: '=1+1', age: 0, role: 'say "hi"' }, { id: '2', name: '-2', age: null, role: '@x' }];
    render(<RdsCompGrid ref={ref} tableHeaders={sampleColumns} tableData={data} />);
    const csv = ref.current.exportData('csv') as string;
    const lines = csv.split('\n');
    expect(lines[0]).toBe('"Name","Age","Role"');
    expect(lines[1]).toBe('"\'=1+1","0","say ""hi"""');
    expect(lines[2]).toBe('"\'-2","","\'@x"');
  });

  it('restores body selection and cursor styles on unmount', () => {
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    const { unmount } = render(<RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />);
    unmount();
    expect(document.body.style.userSelect).toBe('');
    expect(document.body.style.cursor).toBe('');
  });

  it('injects the drag style once and removes it with the last grid', () => {
    const a = render(<RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />);
    const b = render(<RdsCompGrid tableHeaders={sampleColumns} tableData={sampleData} />);
    expect(document.querySelectorAll('#rds-comp-grid-dnd-style')).toHaveLength(1);
    a.unmount();
    expect(document.querySelectorAll('#rds-comp-grid-dnd-style')).toHaveLength(1);
    b.unmount();
    expect(document.querySelectorAll('#rds-comp-grid-dnd-style')).toHaveLength(0);
  });
});

describe('RdsCompGrid row identity and server paging', () => {
  const cols = sampleColumns.map((c) => ({ ...c, isSort: true }));
  const rows = [
    { id: 'a', name: 'Alice', age: 30, role: 'Admin' },
    { id: 'b', name: 'Bob', age: 25, role: 'User' },
    { id: 'c', name: 'Cara', age: 41, role: 'User' },
  ];

  it('selects the clicked record after sorting (CMP-01)', () => {
    const ref = createRef<RdsCompGridRef>();
    render(<RdsCompGrid ref={ref} tableHeaders={cols} tableData={rows} isSort enableCheckboxSelection />);
    fireEvent.click(screen.getByText('Name'));
    fireEvent.click(screen.getByText('Name'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    expect(ref.current?.getSelectedRows().map((r) => r.name)).toEqual(['Cara']);
  });

  it('honours getRowId for selection and deleteRow (CMP-01)', () => {
    const ref = createRef<RdsCompGridRef>();
    render(
      <RdsCompGrid ref={ref} tableHeaders={cols} tableData={rows} isSort enableCheckboxSelection getRowId={(r) => r.id as string} />
    );
    fireEvent.click(screen.getByText('Name'));
    fireEvent.click(screen.getByText('Name'));
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    expect(ref.current?.getSelectedRows().map((r) => r.id)).toEqual(['c']);
    act(() => ref.current?.deleteRow('c'));
    expect(screen.queryByText('Cara')).not.toBeInTheDocument();
  });

  it('uses totalRecords for page count and keeps server rows (CMP-02)', () => {
    render(
      <RdsCompGrid tableHeaders={cols} tableData={rows.slice(0, 2)} pagination recordsPerPage={2} totalRecords={50} />
    );
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /page 25/i })).toBeInTheDocument();
  });

  it('resets to page 1 when search changes (CMP-02)', () => {
    const ref = createRef<RdsCompGridRef>();
    const onPaginationHandler = jest.fn();
    render(
      <RdsCompGrid ref={ref} tableHeaders={cols} tableData={rows} pagination recordsPerPage={2} onPaginationHandler={onPaginationHandler} />
    );
    fireEvent.click(screen.getByRole('button', { name: /go to page 2/i }));
    expect(screen.getByText('Cara')).toBeInTheDocument();
    act(() => ref.current?.setSearchValue('Alice'));
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(onPaginationHandler).toHaveBeenLastCalledWith(1, 2);
  });
});
