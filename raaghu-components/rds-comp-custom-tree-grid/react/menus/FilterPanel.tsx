/**
 * Column filter panel (Syncfusion Menu / Excel filter): operator + value, or a checklist of
 * distinct values (`in`) for text / option columns. Values may come from the server
 * (`getFilterValues` returning a promise).
 */
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import { useEffect, useState } from 'react';
import { parseLocaleNumber } from '../../core/format';
import type { ColumnFilter, FilterOperator, GridColumn, GridRowData } from '../../core/types';
import { useGridText } from '../locale';

const TEXT_OPS: FilterOperator[] = [
  'contains',
  'notContains',
  'equals',
  'notEquals',
  'startsWith',
  'endsWith',
  'isEmpty',
  'isNotEmpty',
];
const NUMBER_OPS: FilterOperator[] = [
  'equals',
  'notEquals',
  'gt',
  'gte',
  'lt',
  'lte',
  'between',
  'isEmpty',
  'isNotEmpty',
];
const NO_VALUE: ReadonlySet<FilterOperator> = new Set(['isEmpty', 'isNotEmpty']);
const MAX_VALUES = 1000;

export type FilterValue = { value: unknown; label: string };
export type FilterValuesSource = FilterValue[] | Promise<FilterValue[]>;

export interface FilterPanelProps<T extends GridRowData> {
  column: GridColumn<T>;
  current: ColumnFilter | undefined;
  /** Distinct values for the checklist (local, or a promise from the server). */
  getDistinctValues: () => FilterValuesSource;
  onApply: (filter: ColumnFilter | null) => void;
}

const isValueList = (f: ColumnFilter | null | undefined) =>
  f?.operator === 'in' || f?.operator === 'notIn';

// million-ignore
export function FilterPanel<T extends GridRowData>({
  column,
  current,
  getDistinctValues,
  onApply,
}: FilterPanelProps<T>) {
  const t = useGridText();
  const numeric = column.type === 'number' || column.type === 'date';
  const isBool = column.type === 'boolean';
  const ops = numeric ? NUMBER_OPS : TEXT_OPS;
  const canList = !numeric && !isBool;

  const [tab, setTab] = useState<'condition' | 'values'>(
    isValueList(current) && canList ? 'values' : 'condition'
  );
  const [operator, setOperator] = useState<FilterOperator>(
    current && !isValueList(current) ? current.operator : isBool ? 'equals' : ops[0]
  );
  const [value, setValue] = useState<string>(
    current && !isValueList(current) && current.value != null ? String(current.value) : ''
  );
  const [value2, setValue2] = useState<string>(
    current?.value2 != null ? String(current.value2) : ''
  );

  const [distinct, setDistinct] = useState<FilterValue[] | null>(null);
  const [checked, setChecked] = useState<Set<string> | null>(null);
  /** The column has more distinct values than the list shows (MAX_VALUES). */
  const [truncated, setTruncated] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    if (!canList) return;
    let alive = true;
    void Promise.resolve()
      .then(getDistinctValues)
      .then(
        (vals) => {
          if (!alive) return;
          const list = vals.slice(0, MAX_VALUES);
          const keys = list.map((d) => String(d.value ?? ''));
          const picked = Array.isArray(current?.value)
            ? new Set((current.value as unknown[]).map((v) => String(v ?? '')))
            : null;
          setDistinct(list);
          setTruncated(vals.length > MAX_VALUES);
          setChecked(
            current?.operator === 'in' && picked
              ? picked
              : current?.operator === 'notIn' && picked
                ? new Set(keys.filter((k) => !picked.has(k)))
                : new Set(keys)
          );
        },
        () => {
          if (!alive) return;
          // Server / callback failed: show an empty list with a message, not a spinner forever.
          setDistinct([]);
          setChecked(new Set());
          setLoadFailed(true);
        }
      );
    return () => {
      alive = false;
    };
    // Load once per open panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [search, setSearch] = useState('');
  const list = distinct ?? [];
  const sel = checked ?? new Set<string>();
  const shown = search
    ? list.filter((d) => d.label.toLowerCase().includes(search.toLowerCase()))
    : list;

  const toValue = (raw: string): unknown => {
    if (column.type === 'number') {
      const n = parseLocaleNumber(raw);
      return n === null || Number.isNaN(n) ? raw : n;
    }
    if (column.type === 'boolean') return raw === 'true';
    return raw;
  };

  const apply = () => {
    if (tab === 'values') {
      if (!distinct || loadFailed || sel.size === list.length) onApply(null);
      else if (truncated)
        // Only the first MAX_VALUES values are listed: filter out the unticked ones instead of
        // keeping only the ticked ones, so rows with values beyond the list are not hidden.
        onApply({
          field: column.field,
          operator: 'notIn',
          value: list.filter((d) => !sel.has(String(d.value ?? ''))).map((d) => d.value),
        });
      else
        onApply({
          field: column.field,
          operator: 'in',
          value: list.filter((d) => sel.has(String(d.value ?? ''))).map((d) => d.value),
        });
      return;
    }
    if (!NO_VALUE.has(operator) && value.trim() === '') {
      onApply(null);
      return;
    }
    onApply({
      field: column.field,
      operator,
      value: NO_VALUE.has(operator) ? undefined : toValue(value),
      value2: operator === 'between' ? toValue(value2) : undefined,
    });
  };

  const dateProps = column.type === 'date' ? { inputLabel: { shrink: true } } : undefined;

  return (
    <div
      className="rtg__filter-panel"
      onKeyDown={(e) => {
        // Escape must reach the popover so it closes; other keys stay away from the grid.
        if (e.key !== 'Escape') e.stopPropagation();
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
          e.preventDefault();
          apply();
        }
      }}
    >
      {canList && (
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ minHeight: 36 }}>
          <Tab value="condition" label={t.condition} sx={{ minHeight: 36, py: 0 }} />
          <Tab value="values" label={t.values} sx={{ minHeight: 36, py: 0 }} />
        </Tabs>
      )}
      {tab === 'condition' ? (
        <div className="rtg__filter-panel-body">
          {isBool ? (
            <TextField
              select
              size="small"
              label={t.value}
              value={value || 'true'}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
            >
              <MenuItem value="true">{t.yes}</MenuItem>
              <MenuItem value="false">{t.no}</MenuItem>
            </TextField>
          ) : (
            <>
              <TextField
                select
                size="small"
                label={t.operator}
                value={operator}
                onChange={(e) => setOperator(e.target.value as FilterOperator)}
              >
                {ops.map((op) => (
                  <MenuItem key={op} value={op}>
                    {t.operators[op] ?? op}
                  </MenuItem>
                ))}
              </TextField>
              {!NO_VALUE.has(operator) && (
                <TextField
                  size="small"
                  label={operator === 'between' ? t.from : t.value}
                  type={column.type === 'date' ? 'date' : 'text'}
                  inputMode={column.type === 'number' ? 'decimal' : undefined}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  autoFocus
                  slotProps={dateProps}
                />
              )}
              {operator === 'between' && (
                <TextField
                  size="small"
                  label={t.to}
                  type={column.type === 'date' ? 'date' : 'text'}
                  value={value2}
                  onChange={(e) => setValue2(e.target.value)}
                  slotProps={dateProps}
                />
              )}
            </>
          )}
        </div>
      ) : (
        <div className="rtg__filter-panel-body">
          <TextField
            size="small"
            placeholder={t.searchValues}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          {distinct === null ? (
            <div className="rtg__filter-loading" role="status">
              <CircularProgress size={18} />
              <span>{t.loading}</span>
            </div>
          ) : loadFailed ? (
            <div className="rtg__filter-loading" role="alert">
              {t.valuesLoadFailed}
            </div>
          ) : (
            <>
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={sel.size === list.length}
                    indeterminate={sel.size > 0 && sel.size < list.length}
                    onChange={(e) =>
                      setChecked(
                        e.target.checked
                          ? new Set(list.map((d) => String(d.value ?? '')))
                          : new Set()
                      )
                    }
                  />
                }
                label={t.selectAll}
              />
              <div className="rtg__filter-values" role="group" aria-label={t.values}>
                {shown.map((d) => {
                  const k = String(d.value ?? '');
                  return (
                    <FormControlLabel
                      key={k}
                      control={
                        <Checkbox
                          size="small"
                          checked={sel.has(k)}
                          onChange={(e) =>
                            setChecked((prev) => {
                              const next = new Set(prev ?? []);
                              if (e.target.checked) next.add(k);
                              else next.delete(k);
                              return next;
                            })
                          }
                        />
                      }
                      label={d.label || t.blanks}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
      <div className="rtg__filter-panel-actions">
        <Button size="small" onClick={() => onApply(null)}>
          {t.clear}
        </Button>
        <Button size="small" variant="contained" onClick={apply}>
          {t.apply}
        </Button>
      </div>
    </div>
  );
}
