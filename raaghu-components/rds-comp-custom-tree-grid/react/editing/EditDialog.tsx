/**
 * Dialog editing (Syncfusion `editSettings.mode: 'Dialog'`) and the add-row form for every
 * mode. The form is generated from the editable columns; `column.editor` is used when given.
 */
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useId, type ReactNode } from 'react';
import { isColumnEditable, resolveEditType, toEditorInput } from '../../core/edit';
import type { GridColumn, GridRowData } from '../../core/types';
import type { EditActions, EditSession } from './useEditing';
import { useGridText } from '../locale';

export interface EditDialogProps<T extends GridRowData> {
  session: EditSession<T> | null;
  columns: readonly GridColumn<T>[];
  actions: EditActions;
  title?: (session: EditSession<T>) => ReactNode;
}

const labelOf = <T extends GridRowData>(c: GridColumn<T>) =>
  c.headerLabel ?? (typeof c.headerText === 'string' ? c.headerText : c.field);

// million-ignore
export function EditDialog<T extends GridRowData>({
  session,
  columns,
  actions,
  title,
}: EditDialogProps<T>) {
  const t = useGridText();
  const open = Boolean(session?.dialog);
  const s = session;
  const fields = s ? columns.filter((c) => isColumnEditable(c, s.row)) : [];
  // Unique per grid: several grids on one page must not share element ids.
  const titleId = useId();

  return (
    <Dialog
      open={open}
      onClose={() => !s?.saving && actions.cancel()}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
    >
      {s && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            actions.commit();
          }}
        >
          <DialogTitle id={titleId}>
            {title ? title(s) : s.isNew ? t.addRecord : t.editRecord}
          </DialogTitle>
          <DialogContent dividers sx={{ display: 'grid', gap: 2 }}>
            {s.errors.__form && <Alert severity="error">{s.errors.__form}</Alert>}
            {fields.map((col, i) => {
              const value = s.draft[col.field];
              const error = s.errors[col.field];
              const type = resolveEditType(col);
              const label = labelOf(col);
              if (col.editor) {
                return (
                  <div key={col.field} className="rtg__dialog-field">
                    <label className="rtg__dialog-label">{label}</label>
                    {col.editor({
                      row: s.row,
                      rowKey: s.rowKey,
                      column: col,
                      field: col.field,
                      value,
                      onChange: (v) => actions.setValue(col.field, v),
                      setField: (field, v) => actions.setValue(field, v),
                      commit: actions.commit,
                      cancel: actions.cancel,
                      error,
                      autoFocus: i === 0,
                    })}
                    {error && <span className="rtg__dialog-error">{error}</span>}
                  </div>
                );
              }
              if (type === 'boolean') {
                return (
                  <FormControlLabel
                    key={col.field}
                    control={
                      <Checkbox
                        checked={Boolean(value)}
                        onChange={(e) => actions.setValue(col.field, e.target.checked)}
                      />
                    }
                    label={label}
                  />
                );
              }
              if (type === 'select') {
                const options = col.editOptions ?? [];
                const idx = options.findIndex(
                  (o) => Object.is(o.value, value) || String(o.value) === String(value)
                );
                return (
                  <TextField
                    key={col.field}
                    select
                    label={label}
                    required={col.required}
                    value={idx < 0 ? '' : String(idx)}
                    onChange={(e) =>
                      actions.setValue(
                        col.field,
                        e.target.value === '' ? null : options[Number(e.target.value)].value
                      )
                    }
                    error={Boolean(error)}
                    helperText={error}
                    autoFocus={i === 0}
                    size="small"
                  >
                    <MenuItem value="">
                      <em>{t.none}</em>
                    </MenuItem>
                    {options.map((o, oi) => (
                      <MenuItem key={oi} value={String(oi)}>
                        {o.label}
                      </MenuItem>
                    ))}
                  </TextField>
                );
              }
              return (
                <TextField
                  key={col.field}
                  label={label}
                  required={col.required}
                  type={type === 'date' ? 'date' : 'text'}
                  multiline={type === 'textarea'}
                  minRows={type === 'textarea' ? 3 : undefined}
                  inputMode={type === 'number' ? 'decimal' : undefined}
                  value={String(toEditorInput(type, value))}
                  onChange={(e) => actions.setValue(col.field, e.target.value)}
                  error={Boolean(error)}
                  helperText={error}
                  autoFocus={i === 0}
                  size="small"
                  slotProps={type === 'date' ? { inputLabel: { shrink: true } } : undefined}
                />
              );
            })}
          </DialogContent>
          <DialogActions>
            <Button onClick={actions.cancel} disabled={s.saving}>
              {t.cancel}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={s.saving}
              startIcon={s.saving ? <CircularProgress size={14} color="inherit" /> : undefined}
            >
              {t.save}
            </Button>
          </DialogActions>
        </form>
      )}
    </Dialog>
  );
}

export interface ConfirmDeleteDialogProps {
  open: boolean;
  count: number;
  onClose: (confirmed: boolean) => void;
}

// million-ignore
export function ConfirmDeleteDialog({ open, count, onClose }: ConfirmDeleteDialogProps) {
  const t = useGridText();
  const titleId = useId();
  return (
    <Dialog open={open} onClose={() => onClose(false)} aria-labelledby={titleId}>
      <DialogTitle id={titleId}>{t.deleteConfirmTitle(count)}</DialogTitle>
      <DialogContent>{t.deleteConfirmBody}</DialogContent>
      <DialogActions>
        <Button onClick={() => onClose(false)} autoFocus>
          {t.cancel}
        </Button>
        <Button color="error" variant="contained" onClick={() => onClose(true)}>
          {t.delete}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
