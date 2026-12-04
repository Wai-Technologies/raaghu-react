/** Column chooser (Syncfusion `showColumnChooser`): show / hide columns. */
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Popover from '@mui/material/Popover';
import TextField from '@mui/material/TextField';
import { useState } from 'react';
import type { GridColumn, GridRowData } from '../../core/types';
import { useGridText } from '../locale';

export interface ColumnChooserProps<T extends GridRowData> {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  /** All columns in display order (including hidden ones). */
  columns: readonly GridColumn<T>[];
  onToggle: (field: string, visible: boolean) => void;
  onReset: () => void;
}

// million-ignore
export function ColumnChooser<T extends GridRowData>({
  anchorEl,
  onClose,
  columns,
  onToggle,
  onReset,
}: ColumnChooserProps<T>) {
  const t = useGridText();
  const [search, setSearch] = useState('');
  const labelOf = (c: GridColumn<T>) =>
    c.headerLabel ?? (typeof c.headerText === 'string' ? c.headerText : c.field);
  const choosable = columns.filter((c) => c.allowHiding !== false);
  const shown = search
    ? choosable.filter((c) => labelOf(c).toLowerCase().includes(search.toLowerCase()))
    : choosable;
  const visibleCount = columns.filter((c) => c.visible !== false).length;

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
    >
      <div
        className="rtg__chooser"
        // Keep typing away from the grid's keyboard navigation, but let Escape reach the popover.
        onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}
      >
        <TextField
          size="small"
          placeholder={t.findColumn}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
        <div className="rtg__chooser-list" role="group" aria-label={t.columns}>
          {shown.map((c) => {
            const visible = c.visible !== false;
            return (
              <FormControlLabel
                key={c.field}
                control={
                  <Checkbox
                    size="small"
                    checked={visible}
                    // Keep at least one column visible.
                    disabled={visible && visibleCount <= 1}
                    onChange={(e) => onToggle(c.field, e.target.checked)}
                  />
                }
                label={labelOf(c)}
              />
            );
          })}
        </div>
        <div className="rtg__filter-panel-actions">
          <Button size="small" onClick={onReset}>
            {t.reset}
          </Button>
          <Button size="small" variant="contained" onClick={onClose}>
            {t.done}
          </Button>
        </div>
      </div>
    </Popover>
  );
}
