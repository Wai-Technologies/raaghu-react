/** Inline SVG icons (no icon-font / @mui/icons-material dependency). 16px, currentColor. */
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

// million-ignore
const base = (d: string, extra?: IconProps) => (props: IconProps) => (
  <svg
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...extra}
    {...props}
  >
    <path d={d} />
  </svg>
);

// million-ignore
export const MenuDotsIcon = (props: IconProps) => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" {...props}>
    <g fill="currentColor">
      <circle cx="8" cy="3.5" r="1.3" />
      <circle cx="8" cy="8" r="1.3" />
      <circle cx="8" cy="12.5" r="1.3" />
    </g>
  </svg>
);
export const FilterIcon = base('M2 3h12l-4.5 5.5V13l-3 1.5V8.5z');
export const SortAscIcon = base('M8 13V3M4 7l4-4 4 4');
export const SortDescIcon = base('M8 3v10M4 9l4 4 4-4');
export const ClearIcon = base('M4 4l8 8M12 4l-8 8');
export const GroupIcon = base('M2 3h12M4 7h10M6 11h8M2 3v8');
export const HideIcon = base('M2 8s2.5-4.5 6-4.5S14 8 14 8s-2.5 4.5-6 4.5S2 8 2 8zM3 13L13 3');
export const ColumnsIcon = base('M2 3h12v10H2zM6 3v10M10 3v10');
export const SearchIcon = base('M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5');
export const AddIcon = base('M8 3v10M3 8h10');
export const EditIcon = base('M10.5 2.5l3 3L6 13H3v-3z');
export const DeleteIcon = base('M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 9h5.6l.7-9');
export const SaveIcon = base('M3 8.5l3 3 7-7');
export const ExpandAllIcon = base('M4 6l4 4 4-4');
export const CollapseAllIcon = base('M4 10l4-4 4 4');
export const ExcelIcon = base('M3 2h7l3 3v9H3zM5.5 7.5l3 4M8.5 7.5l-3 4');
export const PdfIcon = base('M3 2h7l3 3v9H3zM5 11V7h1.5a1 1 0 0 1 0 2H5');
export const CsvIcon = base('M3 2h7l3 3v9H3zM5 8h6M5 10.5h6');
export const AutoFitIcon = base('M2 8h12M4 5.5L2 8l2 2.5M12 5.5L14 8l-2 2.5M2 3v10M14 3v10');
export const PrintIcon = base('M4 6V2h8v4M4 11H2.5V6h11v5H12M4 9h8v5H4z');
export const IndentIcon = base('M2 3h12M7 6.5h7M7 10h7M2 13h12M2 6l3 2.25L2 10.5');
export const OutdentIcon = base('M2 3h12M7 6.5h7M7 10h7M2 13h12M5 6L2 8.25 5 10.5');
export const CopyIcon = base('M5 5h8v9H5zM3 11V2h8');
export const ZoomInIcon = base('M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5M5 7h4M7 5v4');
export const ZoomOutIcon = base('M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5M5 7h4');
export const DensityIcon = base('M2 3h12M2 6.5h12M2 10h12M2 13.5h12');
export const ShowIcon = base(
  'M2 8s2.5-4.5 6-4.5S14 8 14 8s-2.5 4.5-6 4.5S2 8 2 8zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'
);
