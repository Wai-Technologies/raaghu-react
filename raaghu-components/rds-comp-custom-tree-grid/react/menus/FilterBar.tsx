/**
 * Filter bar (Syncfusion FilterBar): one input per column under the header.
 * Text → contains. Numbers/dates accept `>5`, `>=5`, `<5`, `<=5`, `=5`, `!=5`, `1..10`.
 * Booleans → select. Debounced; keeps pinned / virtualized column geometry.
 */
import { memo, useEffect, useRef, useState } from 'react';
import type { ColumnLayout } from '../../core/column-layout';
import { parseFilterBarInput } from '../../core/filter-bar';
import type { ColumnFilter, GridRowData, ResolvedColumn } from '../../core/types';
import type { VisibleRange } from '../../core/virtualizer';
import {
  cellPinClass,
  cellPositionStyle,
  centerWindow,
  TOTAL_WIDTH_VAR,
  useGridRtl,
} from '../cell-layout';
import { useGridText } from '../locale';

export interface FilterBarProps<T extends GridRowData> {
  layout: ColumnLayout<T>;
  colRange: VisibleRange;
  filters: readonly ColumnFilter[];
  onChange: (field: string, filter: ColumnFilter | null) => void;
  debounceMs?: number;
}

// million-ignore
function FilterBarCell<T extends GridRowData>({
  rc,
  layout,
  initial,
  onChange,
  debounceMs,
}: {
  rc: ResolvedColumn<T>;
  layout: ColumnLayout<T>;
  initial: string;
  onChange: FilterBarProps<T>['onChange'];
  debounceMs: number;
}) {
  const { column } = rc;
  const t = useGridText();
  const rtl = useGridRtl();
  const [text, setText] = useState(initial);
  const timer = useRef(0);
  // External clears (clearFilter()) reset the input.
  useEffect(() => setText(initial), [initial]);
  const push = (value: string, now = false) => {
    window.clearTimeout(timer.current);
    const fire = () =>
      onChange(column.field, parseFilterBarInput(column.field, column.type, value));
    if (now) fire();
    else timer.current = window.setTimeout(fire, debounceMs);
  };
  const label = t.filterColumn(
    column.headerLabel ?? (typeof column.headerText === 'string' ? column.headerText : column.field)
  );
  const disabled = column.allowFiltering === false;
  return (
    <div
      className={['rtg__filter-cell', cellPinClass(rc, layout)].filter(Boolean).join(' ')}
      style={cellPositionStyle(rc, rtl)}
      role="gridcell"
    >
      {disabled ? null : column.type === 'boolean' ? (
        <select
          className="rtg__filter-input"
          aria-label={label}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            push(e.target.value, true);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <option value="">{t.all}</option>
          <option value="true">{t.yes}</option>
          <option value="false">{t.no}</option>
        </select>
      ) : (
        <input
          className="rtg__filter-input"
          aria-label={label}
          placeholder={column.type === 'number' ? t.numberFilterHint : ''}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            push(e.target.value);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') push(text, true);
            if (e.key === 'Escape') {
              setText('');
              push('', true);
            }
          }}
        />
      )}
    </div>
  );
}

function filterToText(f: ColumnFilter | undefined): string {
  if (!f) return '';
  const v = f.value == null ? '' : String(f.value);
  switch (f.operator) {
    case 'contains':
      return v;
    case 'equals':
      return typeof f.value === 'boolean' || typeof f.value === 'number' ? v : `=${v}`;
    case 'notContains':
      return `!${v}`;
    case 'gt':
      return `>${v}`;
    case 'gte':
      return `>=${v}`;
    case 'lt':
      return `<${v}`;
    case 'lte':
      return `<=${v}`;
    case 'notEquals':
      return `!=${v}`;
    case 'between':
      return `${v}..${f.value2 ?? ''}`;
    default:
      return '';
  }
}

// million-ignore
function FilterBarInner<T extends GridRowData>({
  layout,
  colRange,
  filters,
  onChange,
  debounceMs = 250,
}: FilterBarProps<T>) {
  const { cols, before, after, beforeStyle, afterStyle } = centerWindow(layout, colRange);
  const byField = new Map(filters.map((f) => [f.field, f]));
  const cell = (rc: ResolvedColumn<T>) => (
    <FilterBarCell
      key={rc.column.field}
      rc={rc}
      layout={layout}
      initial={filterToText(byField.get(rc.column.field))}
      onChange={onChange}
      debounceMs={debounceMs}
    />
  );
  return (
    <div className="rtg__header-row rtg__filter-row" role="row" style={{ width: TOTAL_WIDTH_VAR }}>
      {layout.left.map(cell)}
      {before > 0 && <div className="rtg__spacer" style={beforeStyle} />}
      {cols.map(cell)}
      {after > 0 && <div className="rtg__spacer" style={afterStyle} />}
      {layout.right.map(cell)}
    </div>
  );
}

export const FilterBar = memo(FilterBarInner) as typeof FilterBarInner;
