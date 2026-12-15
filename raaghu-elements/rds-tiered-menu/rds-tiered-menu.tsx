import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { type SxProps, type Theme } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import clsx from 'clsx';
import RdsBox from '../rds-box/rds-box';
import RdsButton from '../rds-button/rds-button';
import './rds-tiered-menu.scss';

export interface RdsTieredMenuItem {
  id?: string | number;
  label?: string;
  icon?: ReactNode;
  disabled?: boolean;
  separator?: boolean;
  groupLabel?: boolean;
  command?: (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;
  onClick?: (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;
  items?: RdsTieredMenuItem[];
}

export interface RdsTieredMenuProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  items?: RdsTieredMenuItem[];
  popup?: boolean;
  triggerLabel?: string;
  trigger?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  'aria-label'?: string;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const B = 'rds-tiered-menu';
const ok = (it: RdsTieredMenuItem) => !it.separator && !it.groupLabel && !it.disabled;
const EMPTY = { i: null as number | null, p: false, f: false };

function Submenu({
  items,
  level,
  idPrefix,
  ariaLabel,
  onSelectItem,
  onCloseSelf,
  onCloseAll,
  autoFocusFirst,
  closeSignal,
}: {
  items: RdsTieredMenuItem[];
  level: number;
  idPrefix: string;
  ariaLabel?: string;
  onSelectItem: (item: RdsTieredMenuItem, e: MouseEvent | KeyboardEvent) => void;
  onCloseSelf?: () => void;
  onCloseAll: () => void;
  autoFocusFirst?: boolean;
  closeSignal: number;
}) {
  const [sub, setSub] = useState(EMPTY);
  const [pos, setPos] = useState<{ top?: string; left?: string }>();
  const listRef = useRef<HTMLUListElement>(null);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => setSub(EMPTY), [closeSignal]);

  useLayoutEffect(() => {
    if (!level || !listRef.current) return;
    const fn = () => {
      const el = listRef.current;
      const r = el?.parentElement?.getBoundingClientRect();
      if (!el || !r) return;
      if (r.right + el.offsetWidth + 8 > window.innerWidth) {
        setPos({ top: '100%', left: '0' });
        return;
      }
      const ov = r.top + el.offsetHeight + 8 - window.innerHeight;
      setPos(ov > 0 ? { top: `${Math.max(-ov, 8 - r.top)}px` } : undefined);
    };
    fn();
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, [level, items]);

  useEffect(() => {
    if (autoFocusFirst) refs.current[items.findIndex(ok)]?.focus();
  }, [autoFocusFirst, items]);

  const onKey = (i: number, item: RdsTieredMenuItem) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const hasSub = Boolean(item.items?.length);
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const d = k === 'ArrowDown' ? 1 : -1;
      for (let s = 1; s <= items.length; s++) {
        const n = (i + d * s + items.length) % items.length;
        if (ok(items[n])) {
          refs.current[n]?.focus();
          break;
        }
      }
    } else if (k === 'ArrowRight' && hasSub && !item.disabled) {
      e.preventDefault();
      e.stopPropagation();
      setSub({ i, p: false, f: true });
    } else if (k === 'ArrowLeft' && level > 0 && onCloseSelf) {
      e.preventDefault();
      e.stopPropagation();
      onCloseSelf();
    } else if (k === 'Home' || k === 'End') {
      e.preventDefault();
      e.stopPropagation();
      refs.current[k === 'Home' ? items.findIndex(ok) : items.reduce((a, it, j) => (ok(it) ? j : a), -1)]?.focus();
    } else if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      e.stopPropagation();
      if (item.disabled) return;
      if (hasSub) setSub({ i, p: false, f: true });
      else onSelectItem(item, e);
    } else if (k === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (sub.i !== null) {
        setSub(EMPTY);
        refs.current[i]?.focus();
      } else if (level > 0 && onCloseSelf) onCloseSelf();
      else onCloseAll();
    }
  };

  return (
    <ul
      ref={listRef}
      role="menu"
      aria-label={ariaLabel}
      className={clsx(`${B}__list`, level > 0 && `${B}__submenu`)}
      style={level > 0 ? pos : undefined}
    >
      {items.map((item, i) => {
        const key = item.id ?? `${idPrefix}-${level}-${i}`;
        if (item.separator) return <li key={key} role="separator" className={`${B}__separator`} />;
        if (item.groupLabel) return <li key={key} role="presentation" className={`${B}__group-label`}>{item.label}</li>;

        const hasSub = Boolean(item.items?.length);
        const isOpen = sub.i === i;

        return (
          <li
            key={key}
            role="none"
            className={`${B}__item-wrapper`}
            onMouseEnter={() => {
              if (!item.disabled && hasSub) setSub((s) => ({ i, p: s.p && s.i === i, f: false }));
              else if (!hasSub && !sub.p) setSub(EMPTY);
            }}
            onMouseLeave={() => {
              if (isOpen && !sub.p) setSub(EMPTY);
            }}
          >
            <button
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              aria-haspopup={hasSub ? 'menu' : undefined}
              aria-expanded={hasSub ? isOpen : undefined}
              className={clsx(`${B}__item`, isOpen && `${B}__item--active`, item.disabled && `${B}__item--disabled`)}
              onClick={(e) => {
                if (item.disabled) return;
                if (hasSub) setSub((s) => (s.p && s.i === i ? EMPTY : { i, p: true, f: false }));
                else onSelectItem(item, e);
              }}
              onKeyDown={onKey(i, item)}
            >
              {item.icon && <span className={`${B}__icon`} aria-hidden="true">{item.icon}</span>}
              <span className={`${B}__label`}>{item.label}</span>
              {hasSub && <span className={`${B}__chevron`} aria-hidden="true"><ChevronRightIcon fontSize="inherit" /></span>}
            </button>

            {hasSub && isOpen && item.items && (
              <Submenu
                items={item.items}
                level={level + 1}
                idPrefix={`${idPrefix}-${i}`}
                ariaLabel={item.label}
                onSelectItem={onSelectItem}
                onCloseSelf={() => {
                  setSub(EMPTY);
                  refs.current[i]?.focus();
                }}
                onCloseAll={onCloseAll}
                autoFocusFirst={sub.f}
                closeSignal={closeSignal}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

const RdsTieredMenu = ({
  items = [],
  popup = false,
  triggerLabel = 'Open Menu',
  trigger,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  onSelect,
  size = 'medium',
  disabled = false,
  'aria-label': ariaLabel = 'Tiered menu',
  className,
  sx,
  ref,
  ...rest
}: RdsTieredMenuProps) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [closeSignal, setCloseSignal] = useState(0);
  const isOpen = controlledOpen ?? uncontrolledOpen;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const idPrefix = useId();

  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const closeAll = (focusTrigger = false) => {
    setCloseSignal((n) => n + 1);
    if (popup) {
      setOpen(false);
      if (focusTrigger) triggerRef.current?.querySelector('button')?.focus();
    }
  };

  useEffect(() => {
    if (popup && !isOpen) return;
    const onOut = (e: globalThis.MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeAll();
    };
    const onEsc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') closeAll(true);
    };
    document.addEventListener('mousedown', onOut);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOut);
      document.removeEventListener('keydown', onEsc);
    };
  });

  const handleSelect = (item: RdsTieredMenuItem, e: MouseEvent | KeyboardEvent) => {
    item.command?.(item, e);
    item.onClick?.(item, e);
    onSelect?.(item, e);
    closeAll();
  };

  return (
    <RdsBox
      {...rest}
      ref={(node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref && 'current' in ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      sx={sx}
      className={clsx(B, `${B}--${size}`, popup && `${B}--popup`, disabled && `${B}--disabled`, className)}
    >
      {popup && (
        <RdsBox ref={triggerRef} className={`${B}__trigger`} onClick={() => !disabled && setOpen(!isOpen)}>
          {trigger ?? (
            <RdsButton variant="outlined" disabled={disabled} aria-haspopup="menu" aria-expanded={isOpen}>
              {triggerLabel?.trim() || 'Open Menu'}
            </RdsButton>
          )}
        </RdsBox>
      )}
      {(!popup || isOpen) && (
        <RdsBox className={clsx(`${B}__panel`, popup && `${B}__panel--popup`)}>
          <Submenu
            items={items}
            level={0}
            idPrefix={idPrefix}
            ariaLabel={ariaLabel}
            onSelectItem={handleSelect}
            onCloseAll={() => closeAll(true)}
            autoFocusFirst={popup && isOpen}
            closeSignal={closeSignal}
          />
        </RdsBox>
      )}
    </RdsBox>
  );
};

RdsTieredMenu.displayName = 'RdsTieredMenu';
export default RdsTieredMenu;
