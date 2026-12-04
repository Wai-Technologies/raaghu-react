/**
 * Built-in toolbar (Syncfusion `toolbar={['Add', 'Edit', 'Delete', 'Update', 'Cancel', 'Search',
 * 'ExpandAll', 'CollapseAll', 'Indent', 'Outdent', 'ColumnChooser', 'ExcelExport', 'PdfExport',
 * 'CsvExport', 'Print']}`). Mix in your own nodes: `toolbar={['search', <MyButton key="x" />]}`.
 */
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import {
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import type { RowKey } from '../core/types';
import {
  AddIcon,
  ClearIcon,
  CollapseAllIcon,
  ColumnsIcon,
  CsvIcon,
  DeleteIcon,
  DensityIcon,
  EditIcon,
  ExcelIcon,
  ExpandAllIcon,
  IndentIcon,
  OutdentIcon,
  PdfIcon,
  PrintIcon,
  SaveIcon,
  SearchIcon,
  ShowIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './icons';
import { GridTip } from './GridTip';
import { useGridText } from './locale';
import { DENSITIES, ZOOM_MAX, ZOOM_MIN, type GridDensity } from './view';

export type ToolbarItemId =
  | 'search'
  | 'add'
  | 'edit'
  | 'delete'
  | 'update'
  | 'cancel'
  | 'expandAll'
  | 'collapseAll'
  | 'indent'
  | 'outdent'
  | 'columnChooser'
  | 'excelExport'
  | 'pdfExport'
  | 'csvExport'
  | 'print'
  /** − 100% + (click the percentage to reset). */
  | 'zoom'
  /** Compact / standard / comfortable rows. */
  | 'density'
  /** "Hidden rows (n)" — lists hidden rows so they can be shown again. */
  | 'hiddenRows';

export type ToolbarItem = ToolbarItemId | ReactNode;

/** `text`: icon and name on each button. `icon`: icon only, the name shows in a tooltip. */
export type ToolbarVariant = 'text' | 'icon';

/** A hidden row as listed by the `hiddenRows` toolbar item. */
export interface HiddenRowEntry {
  key: RowKey;
  label: string;
}

export interface GridToolbarProps {
  items: readonly ToolbarItem[];
  /** @default 'text' */
  variant?: ToolbarVariant;
  search: string;
  onSearch: (text: string) => void;
  hasSelection: boolean;
  /** An edit session is open, or batch changes are pending. */
  pending: boolean;
  pendingCount: number;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canIndent: boolean;
  canOutdent: boolean;
  onAdd: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onUpdate: () => void;
  onCancel: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onIndent: () => void;
  onOutdent: () => void;
  onOpenChooser: (anchor: HTMLElement) => void;
  onExport: (format: 'excel' | 'pdf' | 'csv') => void;
  onPrint: () => void;
  zoom: number;
  onZoom: (zoom: number) => void;
  onZoomStep: (direction: 1 | -1) => void;
  density: GridDensity;
  onDensity: (density: GridDensity) => void;
  /** Built lazily: only when the hidden-rows menu opens. */
  getHiddenRows: () => HiddenRowEntry[];
  hiddenCount: number;
  onShowRows: (keys: RowKey[]) => void;
}

interface ToolButtonProps {
  iconOnly: boolean;
  label: string;
  icon: ReactNode;
  /** Count shown on the icon in icon-only mode. */
  badge?: number;
  disabled?: boolean;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  'aria-haspopup'?: ButtonHTMLAttributes<HTMLButtonElement>['aria-haspopup'];
  'aria-expanded'?: boolean;
}

// million-ignore
function ToolButton({ iconOnly, label, icon, badge, ...rest }: ToolButtonProps) {
  if (!iconOnly) {
    return (
      <Button size="small" startIcon={icon} {...rest}>
        {label}
      </Button>
    );
  }
  return (
    <GridTip title={label}>
      <IconButton size="small" color="primary" aria-label={label} {...rest}>
        {badge ? (
          <Badge badgeContent={badge} color="primary" max={99}>
            {icon}
          </Badge>
        ) : (
          icon
        )}
      </IconButton>
    </GridTip>
  );
}

// million-ignore
function ZoomControl(p: Pick<GridToolbarProps, 'zoom' | 'onZoom' | 'onZoomStep'>) {
  const t = useGridText();
  const percent = Math.round(p.zoom * 100);
  return (
    <span className="rtg__toolbar-zoom" role="group" aria-label={t.zoomLevel(percent)}>
      <GridTip title={t.zoomOut}>
        <Button
          size="small"
          aria-label={t.zoomOut}
          disabled={p.zoom <= ZOOM_MIN}
          onClick={() => p.onZoomStep(-1)}
          sx={{ minWidth: 32 }}
        >
          <ZoomOutIcon />
        </Button>
      </GridTip>
      <GridTip title={t.resetZoom}>
        <Button
          size="small"
          aria-label={`${t.resetZoom} (${t.zoomLevel(percent)})`}
          onClick={() => p.onZoom(1)}
          sx={{ minWidth: 52 }}
        >
          {t.zoomLevel(percent)}
        </Button>
      </GridTip>
      <GridTip title={t.zoomIn}>
        <Button
          size="small"
          aria-label={t.zoomIn}
          disabled={p.zoom >= ZOOM_MAX}
          onClick={() => p.onZoomStep(1)}
          sx={{ minWidth: 32 }}
        >
          <ZoomInIcon />
        </Button>
      </GridTip>
    </span>
  );
}

// million-ignore
function DensityMenu(p: Pick<GridToolbarProps, 'density' | 'onDensity'> & { iconOnly: boolean }) {
  const t = useGridText();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const label: Record<GridDensity, string> = {
    compact: t.densityCompact,
    normal: t.densityNormal,
    comfortable: t.densityComfortable,
  };
  return (
    <>
      <ToolButton
        iconOnly={p.iconOnly}
        label={t.density}
        icon={<DensityIcon />}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(e) => setAnchor(e.currentTarget)}
      />
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {DENSITIES.map((d) => (
          <MenuItem
            key={d}
            selected={d === p.density}
            onClick={() => {
              p.onDensity(d);
              setAnchor(null);
            }}
          >
            {label[d]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

// million-ignore
function HiddenRowsMenu(
  p: Pick<GridToolbarProps, 'getHiddenRows' | 'hiddenCount' | 'onShowRows'> & { iconOnly: boolean }
) {
  const t = useGridText();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [entries, setEntries] = useState<HiddenRowEntry[]>([]);
  // Closes itself when the last hidden row is shown.
  const open = Boolean(anchor) && p.hiddenCount > 0;
  return (
    <>
      <ToolButton
        iconOnly={p.iconOnly}
        label={t.hiddenRows(p.hiddenCount)}
        icon={<ShowIcon />}
        badge={p.hiddenCount}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={p.hiddenCount === 0}
        onClick={(e) => {
          setEntries(p.getHiddenRows());
          setAnchor(e.currentTarget);
        }}
      />
      <Menu
        anchorEl={anchor}
        open={open}
        onClose={() => setAnchor(null)}
        slotProps={{ paper: { sx: { maxHeight: 360, minWidth: 220 } } }}
      >
        {entries.length === 0 && <MenuItem disabled>{t.noHiddenRows}</MenuItem>}
        {entries.map((entry) => (
          <MenuItem
            key={entry.key}
            onClick={() => {
              p.onShowRows([entry.key]);
              setEntries((list) => list.filter((e) => e.key !== entry.key));
            }}
          >
            <ListItemIcon>
              <ShowIcon />
            </ListItemIcon>
            <ListItemText primary={entry.label || entry.key} secondary={t.showRow} />
          </MenuItem>
        ))}
        {entries.length > 1 && <Divider />}
        {entries.length > 1 && (
          <MenuItem
            onClick={() => {
              p.onShowRows(entries.map((e) => e.key));
              setAnchor(null);
            }}
          >
            {t.showAllRows}
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

// million-ignore
function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useGridText();
  const [text, setText] = useState(value);
  const timer = useRef(0);
  useEffect(() => setText(value), [value]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <TextField
      size="small"
      placeholder={t.search}
      value={text}
      onChange={(e) => {
        const v = e.target.value;
        setText(v);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => onChange(v), 250);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          setText('');
          onChange('');
        }
      }}
      slotProps={{
        htmlInput: { 'aria-label': t.searchGrid },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
      sx={{ width: 220 }}
    />
  );
}

// million-ignore
export function GridToolbar(p: GridToolbarProps) {
  const t = useGridText();
  const iconOnly = p.variant === 'icon';
  const btn = (
    key: string,
    label: string,
    icon: ReactNode,
    onClick: () => void,
    disabled = false
  ) => (
    <ToolButton
      key={key}
      iconOnly={iconOnly}
      label={label}
      icon={icon}
      onClick={onClick}
      disabled={disabled}
    />
  );
  const nodes = p.items.map((item, i) => {
    if (typeof item !== 'string') {
      return isValidElement(item) && item.key == null ? (
        <span key={`custom-${i}`}>{item}</span>
      ) : (
        item
      );
    }
    switch (item as ToolbarItemId) {
      case 'search':
        return <SearchBox key="search" value={p.search} onChange={p.onSearch} />;
      case 'add':
        return p.canAdd ? btn('add', t.add, <AddIcon />, p.onAdd) : null;
      case 'edit':
        return p.canEdit ? btn('edit', t.edit, <EditIcon />, p.onEdit, !p.hasSelection) : null;
      case 'delete':
        return p.canDelete
          ? btn('delete', t.delete, <DeleteIcon />, p.onDelete, !p.hasSelection)
          : null;
      case 'update':
        return btn(
          'update',
          p.pendingCount > 0 ? `${t.update} (${p.pendingCount})` : t.update,
          <SaveIcon />,
          p.onUpdate,
          !p.pending
        );
      case 'cancel':
        return btn('cancel', t.cancel, <ClearIcon />, p.onCancel, !p.pending);
      case 'expandAll':
        return btn('expandAll', t.expandAll, <ExpandAllIcon />, p.onExpandAll);
      case 'collapseAll':
        return btn('collapseAll', t.collapseAll, <CollapseAllIcon />, p.onCollapseAll);
      case 'indent':
        return btn('indent', t.indent, <IndentIcon />, p.onIndent, !p.canIndent);
      case 'outdent':
        return btn('outdent', t.outdent, <OutdentIcon />, p.onOutdent, !p.canOutdent);
      case 'columnChooser':
        return (
          <ToolButton
            key="chooser"
            iconOnly={iconOnly}
            label={t.columns}
            icon={<ColumnsIcon />}
            onClick={(e) => p.onOpenChooser(e.currentTarget)}
          />
        );
      case 'excelExport':
        return btn('excel', t.excel, <ExcelIcon />, () => p.onExport('excel'));
      case 'pdfExport':
        return btn('pdf', t.pdf, <PdfIcon />, () => p.onExport('pdf'));
      case 'csvExport':
        return btn('csv', t.csv, <CsvIcon />, () => p.onExport('csv'));
      case 'print':
        return btn('print', t.print, <PrintIcon />, p.onPrint);
      case 'zoom':
        return <ZoomControl key="zoom" zoom={p.zoom} onZoom={p.onZoom} onZoomStep={p.onZoomStep} />;
      case 'density':
        return <DensityMenu key="density" iconOnly={iconOnly} density={p.density} onDensity={p.onDensity} />;
      case 'hiddenRows':
        return (
          <HiddenRowsMenu
            key="hiddenRows"
            iconOnly={iconOnly}
            getHiddenRows={p.getHiddenRows}
            hiddenCount={p.hiddenCount}
            onShowRows={p.onShowRows}
          />
        );
      default:
        return null;
    }
  });
  return (
    <div className="rtg__toolbar" role="toolbar" aria-label="Grid toolbar">
      {nodes}
    </div>
  );
}
