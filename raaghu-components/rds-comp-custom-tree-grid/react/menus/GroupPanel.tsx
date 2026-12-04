/**
 * Group-by drop area (Syncfusion `groupSettings.showDropArea`). Drag a column header here to
 * group by it; chips show the grouping order and ungroup on ×.
 */
import Chip from '@mui/material/Chip';
import { useState } from 'react';
import type { GridColumn, GridRowData } from '../../core/types';
import { COLUMN_DRAG_MIME } from './dnd';
import { useGridText } from '../locale';

export interface GroupPanelProps<T extends GridRowData> {
  groupBy: readonly string[];
  columns: readonly GridColumn<T>[];
  onChange: (groupBy: string[]) => void;
}

// million-ignore
export function GroupPanel<T extends GridRowData>({
  groupBy,
  columns,
  onChange,
}: GroupPanelProps<T>) {
  const t = useGridText();
  const [over, setOver] = useState(false);
  const labelOf = (field: string) => {
    const c = columns.find((col) => col.field === field);
    return c?.headerLabel ?? (typeof c?.headerText === 'string' ? c.headerText : field);
  };
  return (
    <div
      className={`rtg__group-panel${over ? ' rtg__group-panel--over' : ''}`}
      role="region"
      aria-label={t.groupBy}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes(COLUMN_DRAG_MIME)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        const field = e.dataTransfer.getData(COLUMN_DRAG_MIME);
        if (!field || groupBy.includes(field)) return;
        const col = columns.find((c) => c.field === field);
        if (col?.allowGrouping === false) return;
        e.preventDefault();
        onChange([...groupBy, field]);
      }}
    >
      {groupBy.length === 0 ? (
        <span className="rtg__group-panel-hint">{t.groupPanelHint}</span>
      ) : (
        groupBy.map((field, i) => (
          <span key={field} className="rtg__group-chip-wrap">
            {i > 0 && (
              <span className="rtg__group-sep" aria-hidden="true">
                ›
              </span>
            )}
            <Chip
              size="small"
              label={labelOf(field)}
              onDelete={() => onChange(groupBy.filter((f) => f !== field))}
            />
          </span>
        ))
      )}
    </div>
  );
}
