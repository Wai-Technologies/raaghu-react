
import React from 'react';
import {
  TableContainer as MuiTableContainer,
  Table as MuiTable,
  TablePagination as MuiTablePagination,
  Paper,
  type TableProps,
} from '@mui/material';
import { TableHeaderRow, TableBodyRows } from './rds-table.helpers';
import type { RdsTableColumn } from './rds-table.helpers';
import './rds-table.scss';

export type { RdsTableColumn };

export interface RdsTableProps extends Omit<TableProps, 'children'> {
  columns: RdsTableColumn[];
  rows: Record<string, unknown>[];
  pagination?: boolean;
  pageSize?: number;
  page?: number;
  totalRows?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  stickyHeader?: boolean;
  selectable?: boolean;
  selectedRows?: string[];
  onRowSelect?: (selectedRows: string[]) => void;
  className?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  getRowKey?: (row: Record<string, unknown>, index: number) => string | number;
  onSortChange?: (columnId: string | undefined, direction: 'asc' | 'desc' | undefined) => void;
  defaultSortBy?: string;
  defaultSortDirection?: 'asc' | 'desc';
}

const defaultGetRowKey = (row: Record<string, unknown>, index: number) =>
  (row['id'] ?? row['key'] ?? index) as string | number;

const RdsTable = React.forwardRef<HTMLDivElement, RdsTableProps>(function RdsTable({
  columns,
  rows,
  pagination = false,
  pageSize = 10,
  page = 0,
  totalRows,
  onPageChange,
  onPageSizeChange,
  stickyHeader = false,
  selectable = false,
  selectedRows = [],
  onRowSelect,
  className = '',
  sortBy: controlledSortBy,
  sortDirection: controlledSortDirection,
  onSortChange,
  getRowKey = defaultGetRowKey,
  defaultSortBy,
  defaultSortDirection = 'asc',
  sx,
  style,
  ...props
}, ref) {
  const [internalSelectedRows, setInternalSelectedRows] = React.useState<string[]>([]);
  const currentSelectedRows = onRowSelect ? selectedRows : internalSelectedRows;
  const selectedSet = React.useMemo(() => new Set(currentSelectedRows.map(String)), [currentSelectedRows]);
  const handleRowSelection = onRowSelect || setInternalSelectedRows;

  const [cellCheckboxSelected, setCellCheckboxSelected] = React.useState<Set<string | number>>(new Set());
  const [cellRadioSelected, setCellRadioSelected] = React.useState<string | number | null>(null);
  const [internalPage, setInternalPage] = React.useState(page);
  const [internalPageSize, setInternalPageSize] = React.useState(pageSize);
  const [prevPaging, setPrevPaging] = React.useState({ page, pageSize });
  if (page !== prevPaging.page || pageSize !== prevPaging.pageSize) {
    if (page !== prevPaging.page) setInternalPage(page);
    if (pageSize !== prevPaging.pageSize) setInternalPageSize(pageSize);
    setPrevPaging({ page, pageSize });
  }

  const [internalSortBy, setInternalSortBy] = React.useState<string | undefined>(defaultSortBy);
  const [internalSortDirection, setInternalSortDirection] = React.useState<'asc' | 'desc' | undefined>(
    defaultSortBy ? defaultSortDirection : undefined
  );
  const sortBy = controlledSortBy !== undefined ? controlledSortBy : internalSortBy;
  const sortDirection = controlledSortDirection !== undefined ? controlledSortDirection : internalSortDirection;

  const handleSort = (column: RdsTableColumn) => {
    if (column.type === 'checkbox' || column.type === 'radio') return;
    if (!column.sortable) return;
    const nextDirection: 'asc' | 'desc' = sortBy !== column.id ? 'asc' : sortDirection === 'asc' ? 'desc' : 'asc';
    if (onSortChange) onSortChange(column.id, nextDirection);
    else {
      setInternalSortBy(column.id);
      setInternalSortDirection(nextDirection);
    }
  };

  const sortedRows = React.useMemo(() => {
    if (!sortBy || !sortDirection) return rows;
    const column = columns.find((c) => c.id === sortBy);
    if (!column) return rows;
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    const getValue = (row: Record<string, unknown>) => {
      const v = row[sortBy];
      if (v === null || v === undefined) return '';
      if (typeof v === 'number') return v;
      if (typeof v === 'string') return v;
      try {
        return JSON.stringify(v);
      } catch {
        return String(v);
      }
    };
    return [...rows].sort((a, b) => {
      const va = getValue(a);
      const vb = getValue(b);
      const cmp =
        typeof va === 'number' && typeof vb === 'number' ? va - vb : collator.compare(String(va), String(vb));
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortBy, sortDirection, columns]);

  const toggleCellCheckbox = (rowId: string | number) => {
    setCellCheckboxSelected((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const selectCellRadio = (rowId: string | number) => {
    setCellRadioSelected(rowId);
  };

  const checkboxRowIds = React.useMemo<(string | number)[]>(
    () => rows.map((r, i) => getRowKey(r, i)),
    [rows, getRowKey]
  );
  const isAllCellCheckboxSelected =
    checkboxRowIds.length > 0 && checkboxRowIds.every((id) => cellCheckboxSelected.has(id));
  const isCellCheckboxIndeterminate = cellCheckboxSelected.size > 0 && !isAllCellCheckboxSelected;

  const handleChangePage = (_event: unknown, newPage: number) => {
    setInternalPage(newPage);
    onPageChange?.(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = Number.parseInt(event.target.value, 10);
    setInternalPageSize(newSize);
    setInternalPage(0);
    onPageSizeChange?.(newSize);
    onPageChange?.(0);
  };

  const isServerPaged =
    pagination && totalRows !== undefined && totalRows > rows.length && rows.length <= internalPageSize;
  const lastPage = Math.max(0, Math.ceil(sortedRows.length / internalPageSize) - 1);
  const currentPage = pagination && !isServerPaged ? Math.min(internalPage, lastPage) : internalPage;
  const pageStart = pagination && !isServerPaged ? currentPage * internalPageSize : 0;
  const displayRows = pagination && !isServerPaged
    ? sortedRows.slice(pageStart, pageStart + internalPageSize)
    : sortedRows;
  const displayRowIds = displayRows.map((row, i) => getRowKey(row, pageStart + i) as string);

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      handleRowSelection([...currentSelectedRows, ...displayRowIds.filter((id) => !selectedSet.has(String(id)))]);
    } else {
      handleRowSelection(currentSelectedRows.filter((id) => !displayRowIds.some((rowId) => String(rowId) === String(id))));
    }
  };

  const handleSelectRow = (rowId: string) => {
    const newSelected = selectedSet.has(String(rowId))
      ? currentSelectedRows.filter((id) => String(id) !== String(rowId))
      : [...currentSelectedRows, rowId];
    handleRowSelection(newSelected);
  };

  const selectedOnPage = displayRowIds.filter((id) => selectedSet.has(String(id))).length;
  const isAllSelected = selectable && displayRowIds.length > 0 && selectedOnPage === displayRowIds.length;
  const isIndeterminate = selectable && selectedOnPage > 0 && selectedOnPage < displayRowIds.length;

  return (
    <Paper ref={ref} className={`rds-table ${className}`} sx={sx} style={style}>
      <MuiTableContainer
        className={`rds-table__container ${stickyHeader ? 'rds-table__container--sticky' : ''}`}
        style={{ maxHeight: stickyHeader ? 440 : undefined }}
      >
        <MuiTable stickyHeader={stickyHeader} className="rds-table__table" {...props}>
          <TableHeaderRow
            columns={columns}
            selectable={selectable}
            isIndeterminate={isIndeterminate}
            isAllSelected={isAllSelected}
            handleSelectAll={handleSelectAll}
            sortBy={sortBy}
            sortDirection={sortDirection}
            handleSort={handleSort}
            isCellCheckboxIndeterminate={isCellCheckboxIndeterminate}
            isAllCellCheckboxSelected={isAllCellCheckboxSelected}
            checkboxRowIds={checkboxRowIds}
            setCellCheckboxSelected={setCellCheckboxSelected}
          />
          <TableBodyRows
            rows={displayRows}
            getRowKey={getRowKey}
            indexOffset={pageStart}
            columns={columns}
            selectable={selectable}
            currentSelectedRows={currentSelectedRows}
            selectedSet={selectedSet}
            handleSelectRow={handleSelectRow}
            cellCheckboxSelected={cellCheckboxSelected}
            cellRadioSelected={cellRadioSelected}
            toggleCellCheckbox={toggleCellCheckbox}
            selectCellRadio={selectCellRadio}
          />
        </MuiTable>
      </MuiTableContainer>
      {pagination && (
        <MuiTablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={totalRows || rows.length}
          rowsPerPage={internalPageSize}
          page={currentPage}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      )}
    </Paper>
  );
});
RdsTable.displayName = 'RdsTable';
export default RdsTable;
