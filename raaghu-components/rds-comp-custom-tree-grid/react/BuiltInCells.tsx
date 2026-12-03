/** Built-in cell components: selection checkbox, select-all checkbox, command buttons. */
import { useEffect, useRef } from 'react';
import type { RowKey } from '../core/types';
import { useGridCheckbox, useGridEdit } from './grid-context';
import { DeleteIcon, EditIcon, SaveIcon, ClearIcon } from './icons';
import { GridTip } from './GridTip';
import { useGridText } from './locale';

// million-ignore
function TriCheckbox({
  state,
  label,
  onChange,
}: {
  state: 'checked' | 'indeterminate' | 'unchecked';
  label: string;
  onChange: (checked: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = state === 'indeterminate';
  }, [state]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="rtg__checkbox"
      aria-label={label}
      aria-checked={state === 'indeterminate' ? 'mixed' : state === 'checked'}
      checked={state === 'checked'}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      tabIndex={-1}
    />
  );
}

// million-ignore
export function RowCheckbox({ rowKey }: { rowKey: RowKey }) {
  const ctx = useGridCheckbox();
  const t = useGridText();
  if (!ctx) return null;
  return (
    <TriCheckbox
      state={ctx.stateOf(rowKey)}
      label={t.selectRow}
      onChange={(checked) => ctx.toggle(rowKey, checked)}
    />
  );
}

// million-ignore
export function SelectAllCheckbox() {
  const ctx = useGridCheckbox();
  const t = useGridText();
  if (!ctx) return null;
  return <TriCheckbox state={ctx.allState} label={t.selectAllRows} onChange={ctx.toggleAll} />;
}

export type CommandButton = 'edit' | 'delete' | 'save' | 'cancel';

/** Command column cell (Syncfusion `commands`): Edit / Delete, or Save / Cancel while editing. */
// million-ignore
export function CommandButtons({
  rowKey,
  buttons,
}: {
  rowKey: RowKey;
  buttons: readonly CommandButton[];
}) {
  const ctx = useGridEdit();
  const t = useGridText();
  if (!ctx.actions) return null;
  const actions = ctx.actions;
  const editing = ctx.editingRowKey === rowKey;
  const btn = (
    key: CommandButton,
    label: string,
    icon: React.ReactNode,
    onClick: () => void,
    disabled = false
  ) => (
    <GridTip key={key} title={label}>
      <button
        type="button"
        className={`rtg__command rtg__command--${key}`}
        aria-label={label}
        disabled={disabled}
        tabIndex={-1}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        {icon}
      </button>
    </GridTip>
  );
  return (
    <span className="rtg__commands">
      {editing
        ? [
            buttons.includes('save') &&
              btn('save', t.save, <SaveIcon />, actions.commit, ctx.saving),
            buttons.includes('cancel') &&
              btn('cancel', t.cancel, <ClearIcon />, actions.cancel, ctx.saving),
          ]
        : [
            buttons.includes('edit') &&
              ctx.canEdit &&
              btn('edit', t.edit, <EditIcon />, () => actions.startEdit(rowKey)),
            buttons.includes('delete') &&
              ctx.canDelete &&
              btn('delete', t.delete, <DeleteIcon />, () => actions.deleteRows([rowKey])),
          ]}
    </span>
  );
}
