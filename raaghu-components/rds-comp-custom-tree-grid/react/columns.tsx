/** Ready-made column definitions. */
import type { GridColumn, GridRowData } from '../core/types';
import { CommandButtons, type CommandButton } from './BuiltInCells';

/**
 * Command column (Syncfusion `commands`): Edit / Delete buttons per row, Save / Cancel while the
 * row is being edited. Needs `editingFeature` (Delete also needs `allowDeleting`).
 */
export function commandColumn<T extends GridRowData>(
  options: {
    field?: string;
    headerText?: string;
    width?: number;
    buttons?: CommandButton[];
    frozen?: 'left' | 'right';
  } = {}
): GridColumn<T> {
  const buttons = options.buttons ?? ['edit', 'delete', 'save', 'cancel'];
  return {
    field: options.field ?? '__rtgCommands',
    headerText: options.headerText ?? '',
    headerLabel: options.headerText || 'Actions',
    width: options.width ?? 96,
    minWidth: 64,
    frozen: options.frozen,
    textAlign: 'center',
    allowSorting: false,
    allowFiltering: false,
    allowGrouping: false,
    allowEditing: false,
    allowReordering: false,
    searchable: false,
    excludeFromExport: true,
    valueGetter: () => null,
    cell: (ctx) => <CommandButtons rowKey={ctx.rowKey} buttons={buttons} />,
  };
}
