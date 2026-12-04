/**
 * Right-click context menu (Syncfusion `contextMenuItems`) with nested sub-menus.
 * The grid resolves built-in ids into items; this component only renders them.
 */
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { GridColumn, GridRowData, RowKey } from '../../core/types';

export interface ContextMenuContext<T extends GridRowData> {
  area: 'body' | 'header';
  row?: T;
  rowKey?: RowKey;
  field?: string;
  column?: GridColumn<T>;
}

export interface ContextMenuItem<T extends GridRowData> {
  id: string;
  label?: ReactNode;
  icon?: ReactNode;
  /** Sub-menu. */
  items?: ReadonlyArray<ContextMenuEntry<T>>;
  onClick?: (ctx: ContextMenuContext<T>) => void;
  disabled?: (ctx: ContextMenuContext<T>) => boolean;
  hidden?: (ctx: ContextMenuContext<T>) => boolean;
  /** Divider line (ignore other fields). */
  separator?: boolean;
}

export type ContextMenuItemId =
  | 'copy'
  | 'copyWithHeaders'
  | 'edit'
  | 'delete'
  | 'save'
  | 'cancel'
  | 'addAbove'
  | 'addBelow'
  | 'addChild'
  | 'indent'
  | 'outdent'
  | 'expandRow'
  | 'collapseRow'
  | 'expandAll'
  | 'collapseAll'
  | 'sortAscending'
  | 'sortDescending'
  | 'clearSort'
  | 'autoFit'
  | 'autoFitAll'
  | 'excelExport'
  | 'pdfExport'
  | 'csvExport'
  | 'print'
  | 'hideRow'
  | 'showAllRows'
  | 'zoomIn'
  | 'zoomOut'
  | 'resetZoom'
  | 'separator';

export type ContextMenuEntry<T extends GridRowData> = ContextMenuItemId | ContextMenuItem<T>;

interface MenuListProps<T extends GridRowData> {
  items: ReadonlyArray<ContextMenuItem<T>>;
  ctx: ContextMenuContext<T>;
  onDone: () => void;
}

// million-ignore
function MenuEntries<T extends GridRowData>({ items, ctx, onDone }: MenuListProps<T>) {
  const [sub, setSub] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  return (
    <>
      {items
        .filter((it) => !it.hidden?.(ctx))
        .map((it, i) => {
          if (it.separator) return <Divider key={`sep-${i}`} />;
          const disabled = it.disabled?.(ctx) ?? false;
          const hasSub = Boolean(it.items?.length);
          return (
            <MenuItem
              key={it.id}
              disabled={disabled}
              aria-haspopup={hasSub ? 'menu' : undefined}
              aria-expanded={hasSub ? sub?.id === it.id : undefined}
              onMouseEnter={(e) => setSub(hasSub ? { id: it.id, anchor: e.currentTarget } : null)}
              onKeyDown={(e) => {
                if (hasSub && (e.key === 'ArrowRight' || e.key === 'Enter')) {
                  e.preventDefault();
                  setSub({ id: it.id, anchor: e.currentTarget });
                }
              }}
              onClick={(e) => {
                if (hasSub) {
                  setSub({ id: it.id, anchor: e.currentTarget });
                  return;
                }
                onDone();
                it.onClick?.(ctx);
              }}
            >
              {it.icon && <ListItemIcon>{it.icon}</ListItemIcon>}
              <ListItemText>{it.label ?? it.id}</ListItemText>
              {hasSub && (
                <span className="rtg__submenu-arrow" aria-hidden="true">
                  ›
                </span>
              )}
            </MenuItem>
          );
        })}
      {items
        .filter((it) => it.items?.length)
        .map((it) => (
          <Menu
            key={`sub-${it.id}`}
            open={sub?.id === it.id}
            anchorEl={sub?.id === it.id ? sub.anchor : null}
            onClose={() => setSub(null)}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            slotProps={{
              list: { dense: true },
              root: { sx: { pointerEvents: 'none' } },
              paper: { sx: { pointerEvents: 'auto' } },
            }}
            disableAutoFocus
            hideBackdrop
          >
            <MenuEntries
              items={(it.items ?? []).filter((x): x is ContextMenuItem<T> => typeof x !== 'string')}
              ctx={ctx}
              onDone={onDone}
            />
          </Menu>
        ))}
    </>
  );
}

export interface ContextMenuProps<T extends GridRowData> {
  position: { x: number; y: number } | null;
  ctx: ContextMenuContext<T> | null;
  items: ReadonlyArray<ContextMenuItem<T>>;
  onClose: () => void;
}

// million-ignore
export function ContextMenu<T extends GridRowData>({
  position,
  ctx,
  items,
  onClose,
}: ContextMenuProps<T>) {
  const open = Boolean(position && ctx);
  // Focus is returned by hand: MUI's own restore runs after the chosen action, so it would
  // steal focus from an editor the action just opened (e.g. "Add row below").
  const returnFocusTo = useRef<HTMLElement | null>(null);
  // Layout effect: runs before the menu's focus trap moves focus into the menu.
  useLayoutEffect(() => {
    if (open && !returnFocusTo.current)
      returnFocusTo.current = document.activeElement as HTMLElement | null;
  }, [open]);
  const close = () => {
    const prev = returnFocusTo.current;
    returnFocusTo.current = null;
    onClose();
    const restore = () => {
      const a = document.activeElement as HTMLElement | null;
      if (!a || a === document.body || a.closest('.MuiPopover-root'))
        prev?.focus({ preventScroll: true });
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restore);
    else restore();
  };
  return (
    <Menu
      open={open}
      onClose={close}
      disableRestoreFocus
      anchorReference="anchorPosition"
      anchorPosition={position ? { top: position.y, left: position.x } : undefined}
      slotProps={{ list: { dense: true, 'aria-label': 'Context menu' } }}
    >
      {ctx && <MenuEntries items={items} ctx={ctx} onDone={close} />}
    </Menu>
  );
}
