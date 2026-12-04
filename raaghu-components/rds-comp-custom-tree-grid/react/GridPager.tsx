import { memo } from 'react';
import MenuItem from '@mui/material/MenuItem';
import Pagination from '@mui/material/Pagination';
import Select from '@mui/material/Select';
import { useGridText } from './locale';

export interface GridPagerProps {
  page: number;
  pageCount: number;
  pageSize: number;
  pageSizes: readonly number[];
  total: number;
  unitLabel: string;
  onChange: (page: number, pageSize: number) => void;
}

// million-ignore
function GridPagerInner({
  page,
  pageCount,
  pageSize,
  pageSizes,
  total,
  unitLabel,
  onChange,
}: GridPagerProps) {
  const t = useGridText();
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  // A configured pageSize outside `pageSizes` must still be selectable.
  const sizes = pageSizes.includes(pageSize)
    ? pageSizes
    : [...pageSizes, pageSize].sort((a, b) => a - b);
  return (
    <div className="rtg__pager" role="navigation" aria-label="Pagination">
      <Pagination
        size="small"
        page={page}
        count={pageCount}
        onChange={(_, p) => onChange(p, pageSize)}
        showFirstButton
        showLastButton
      />
      <div className="rtg__pager-meta">
        <Select
          size="small"
          variant="standard"
          value={pageSize}
          onChange={(e) => onChange(1, Number(e.target.value))}
          inputProps={{ 'aria-label': t.rowsPerPage }}
        >
          {sizes.map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </Select>
        <span>{t.pageOf(from, to, total.toLocaleString(), unitLabel)}</span>
      </div>
    </div>
  );
}

export const GridPager = memo(GridPagerInner);
