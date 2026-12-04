/** Header column menu (Syncfusion `showColumnMenu`): sort, filter, group, hide, autofit, chooser. */
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import { useState, type ReactNode } from 'react';
import type { ColumnFilter, GridColumn, GridRowData, SortDirection } from '../../core/types';
import {
  ClearIcon,
  ColumnsIcon,
  FilterIcon,
  GroupIcon,
  HideIcon,
  SortAscIcon,
  SortDescIcon,
  AutoFitIcon,
} from '../icons';
import { useGridText } from '../locale';
import { FilterPanel, type FilterValuesSource } from './FilterPanel';

export interface ColumnMenuProps<T extends GridRowData> {
  anchorEl: HTMLElement | null;
  column: GridColumn<T> | null;
  onClose: () => void;
  sortDirection: SortDirection | null;
  onSort: ((direction: SortDirection | null) => void) | null;
  filter: ColumnFilter | undefined;
  onFilter: ((filter: ColumnFilter | null) => void) | null;
  getDistinctValues: (field: string) => FilterValuesSource;
  grouped: boolean;
  onGroup: ((group: boolean) => void) | null;
  onHide: (() => void) | null;
  onAutoFit: (() => void) | null;
  onAutoFitAll: (() => void) | null;
  onOpenChooser: ((anchor: HTMLElement) => void) | null;
}

// million-ignore
export function ColumnMenu<T extends GridRowData>(props: ColumnMenuProps<T>) {
  const { anchorEl, column, onClose } = props;
  const t = useGridText();
  const [filterAnchor, setFilterAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl && column) && !filterAnchor;
  const close = () => {
    setFilterAnchor(null);
    onClose();
  };
  if (!column) return null;

  const item = (
    key: string,
    icon: ReactNode,
    label: string,
    onClick: () => void,
    selected = false
  ) => (
    <MenuItem key={key} selected={selected} onClick={onClick}>
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );
  const run = (fn: () => void) => () => {
    fn();
    close();
  };

  const sections: ReactNode[][] = [];
  if (props.onSort && column.allowSorting !== false) {
    const s = [
      item(
        'asc',
        <SortAscIcon />,
        t.sortAscending,
        run(() => props.onSort!('asc')),
        props.sortDirection === 'asc'
      ),
      item(
        'desc',
        <SortDescIcon />,
        t.sortDescending,
        run(() => props.onSort!('desc')),
        props.sortDirection === 'desc'
      ),
    ];
    if (props.sortDirection)
      s.push(
        item(
          'unsort',
          <ClearIcon />,
          t.clearSort,
          run(() => props.onSort!(null))
        )
      );
    sections.push(s);
  }
  if (props.onFilter && column.allowFiltering !== false) {
    const s = [item('filter', <FilterIcon />, t.filterMenu, () => setFilterAnchor(anchorEl))];
    if (props.filter)
      s.push(
        item(
          'unfilter',
          <ClearIcon />,
          t.clearFilter,
          run(() => props.onFilter!(null))
        )
      );
    sections.push(s);
  }
  if (props.onGroup && column.allowGrouping !== false) {
    sections.push([
      item(
        'group',
        <GroupIcon />,
        props.grouped ? t.ungroup : t.groupByColumn,
        run(() => props.onGroup!(!props.grouped))
      ),
    ]);
  }
  const layoutItems: ReactNode[] = [];
  if (props.onAutoFit)
    layoutItems.push(item('autofit', <AutoFitIcon />, t.autoFit, run(props.onAutoFit)));
  if (props.onAutoFitAll)
    layoutItems.push(item('autofitall', <AutoFitIcon />, t.autoFitAll, run(props.onAutoFitAll)));
  if (props.onHide && column.allowHiding !== false)
    layoutItems.push(item('hide', <HideIcon />, t.hideColumn, run(props.onHide)));
  if (props.onOpenChooser)
    layoutItems.push(
      item('chooser', <ColumnsIcon />, t.columnsMenu, () => {
        const a = anchorEl;
        close();
        if (a) props.onOpenChooser!(a);
      })
    );
  if (layoutItems.length) sections.push(layoutItems);

  const items: ReactNode[] = [];
  sections.forEach((s, i) => {
    if (i > 0) items.push(<Divider key={`d${i}`} />);
    items.push(...s);
  });
  const label =
    column.headerLabel ??
    (typeof column.headerText === 'string' ? column.headerText : column.field);

  return (
    <>
      <Menu
        open={open}
        anchorEl={anchorEl}
        onClose={close}
        slotProps={{ list: { dense: true, 'aria-label': t.columnMenu(label) } }}
      >
        {items}
      </Menu>
      <Popover
        open={Boolean(filterAnchor)}
        anchorEl={filterAnchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        {filterAnchor && props.onFilter && (
          <FilterPanel
            column={column}
            current={props.filter}
            getDistinctValues={() => props.getDistinctValues(column.field)}
            onApply={(f) => {
              props.onFilter!(f);
              close();
            }}
          />
        )}
      </Popover>
    </>
  );
}
