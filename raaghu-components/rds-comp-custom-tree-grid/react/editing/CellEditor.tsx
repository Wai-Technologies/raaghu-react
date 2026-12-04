/**
 * In-cell editors. Built-ins are plain inputs (cheap enough to render inside cells); custom
 * editors come from `column.editor`. Enter commits, Escape cancels (Ctrl/⌘+Enter in textareas).
 */
import { memo, useEffect, useRef, type KeyboardEvent } from 'react';
import { resolveEditType, toEditorInput } from '../../core/edit';
import type { GridColumn, GridRowData, RowKey } from '../../core/types';
import type { EditActions } from './useEditing';

export interface CellEditorProps<T extends GridRowData> {
  column: GridColumn<T>;
  row: T;
  rowKey: RowKey;
  value: unknown;
  error?: string;
  autoFocus: boolean;
  /** Commit when focus leaves the editor (cell / batch modes). */
  commitOnBlur: boolean;
  actions: EditActions;
}

// million-ignore
function CellEditorInner<T extends GridRowData>(props: CellEditorProps<T>) {
  const { column, row, rowKey, value, error, autoFocus, commitOnBlur, actions } = props;
  const type = resolveEditType(column);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoFocus) return;
    const el = wrapRef.current?.querySelector<HTMLElement>('input, textarea, select, [tabindex]');
    el?.focus();
    if (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'number')) el.select();
  }, [autoFocus]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      actions.cancel();
    } else if (e.key === 'Enter' && (type !== 'textarea' || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      actions.commit();
    } else if (e.key === 'Tab' && commitOnBlur) {
      e.preventDefault();
      e.stopPropagation();
      actions.commitAndMove(e.shiftKey ? -1 : 1);
    } else {
      // Keep arrows / Home / End etc. inside the input.
      e.stopPropagation();
    }
  };

  const onBlur = commitOnBlur
    ? (e: React.FocusEvent<HTMLDivElement>) => {
        if (
          wrapRef.current &&
          e.relatedTarget &&
          wrapRef.current.contains(e.relatedTarget as Node)
        ) {
          return;
        }
        actions.commit();
      }
    : undefined;

  // Raw input while typing ("1." must survive); parsed once on commit (useEditing).
  const set = (raw: unknown) => actions.setValue(column.field, raw);
  const label =
    column.headerLabel ??
    (typeof column.headerText === 'string' ? column.headerText : column.field);
  const common = {
    'aria-label': label,
    'aria-invalid': error ? true : undefined,
    className: 'rtg__editor-input',
    onKeyDown,
  } as const;

  let control: React.ReactNode;
  if (column.editor) {
    control = column.editor({
      row,
      rowKey,
      column,
      field: column.field,
      value,
      onChange: (v) => actions.setValue(column.field, v),
      setField: (field, v) => actions.setValue(field, v),
      commit: actions.commit,
      cancel: actions.cancel,
      error,
      autoFocus,
    });
  } else if (type === 'boolean') {
    control = (
      <input
        {...common}
        type="checkbox"
        className="rtg__editor-checkbox"
        checked={Boolean(value)}
        onChange={(e) => set(e.target.checked)}
      />
    );
  } else if (type === 'select') {
    const options = column.editOptions ?? [];
    const idx = options.findIndex(
      (o) => Object.is(o.value, value) || String(o.value) === String(value)
    );
    control = (
      <select
        {...common}
        value={idx < 0 ? '' : String(idx)}
        onChange={(e) =>
          actions.setValue(
            column.field,
            e.target.value === '' ? null : options[Number(e.target.value)].value
          )
        }
      >
        <option value="">—</option>
        {options.map((o, i) => (
          <option key={i} value={String(i)}>
            {o.label}
          </option>
        ))}
      </select>
    );
  } else if (type === 'textarea') {
    control = (
      <textarea
        {...common}
        rows={2}
        value={String(toEditorInput(type, value))}
        onChange={(e) => set(e.target.value)}
      />
    );
  } else {
    control = (
      <input
        {...common}
        type={type === 'number' ? 'text' : type === 'date' ? 'date' : 'text'}
        inputMode={type === 'number' ? 'decimal' : undefined}
        value={String(toEditorInput(type, value))}
        onChange={(e) => set(e.target.value)}
      />
    );
  }

  return (
    <div
      ref={wrapRef}
      className={`rtg__editor${error ? ' rtg__editor--error' : ''}`}
      onBlur={onBlur}
      // Clicks inside the editor must not reach the row (selection / commit-on-click-away).
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      title={error}
    >
      {control}
    </div>
  );
}

export const CellEditor = memo(CellEditorInner) as typeof CellEditorInner;
