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
import { Popper, type SxProps, type Theme } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import clsx from 'clsx';
import RdsBox from '../rds-box/rds-box';
import RdsButton from '../rds-button/rds-button';
import './rds-tiered-menu.scss';

type ItemHandler = (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;

export interface RdsTieredMenuItem {
  id?: string | number;
  label?: string;
  icon?: ReactNode;
  disabled?: boolean;
  separator?: boolean;
  groupLabel?: boolean;
  command?: ItemHandler;
  onClick?: ItemHandler;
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
  onSelect?: ItemHandler;
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  'aria-label'?: string;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const B = 'rds-tiered-menu';
const M = 8;
const ok = (it: RdsTieredMenuItem) => !it.separator && !it.groupLabel && !it.disabled;
const Z = { i: null as number | null, p: false, f: false };

function Submenu({
  items,
  lv,
  id,
  pfx,
  al,
  onSel,
  onBack,
  onAll,
  onSub,
  af,
  sig,
  dis,
}: {
  items: RdsTieredMenuItem[];
  lv: number;
  id?: string;
  pfx: string;
  al?: string;
  onSel: (item: RdsTieredMenuItem, e: MouseEvent | KeyboardEvent) => void;
  onBack?: () => void;
  onAll: () => void;
  onSub?: (open: boolean) => void;
  af?: boolean;
  sig: number;
  dis?: boolean;
}) {
  const [sub, setSub] = useState(Z);
  const [pos, setPos] = useState<{ top?: string; bottom?: string; left?: string }>();
  const ulRef = useRef<HTMLUListElement>(null);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const close = () => setSub(Z);
  useEffect(close, [sig]);
  useEffect(() => onSub?.(sub.i !== null), [sub.i, onSub]);

  useLayoutEffect(() => {
    if (!lv || !ulRef.current) return;
    const fn = () => {
      const el = ulRef.current;
      const r = el?.parentElement?.getBoundingClientRect();
      if (!el || !r) return;
      const h = el.offsetHeight;
      if (r.right + el.offsetWidth + M > window.innerWidth) {
        setPos(r.bottom + h + M > window.innerHeight && r.top - h - M >= 0 ? { top: 'auto', bottom: '100%', left: '0' } : { top: '100%', left: '0' });
        return;
      }
      const ov = r.top + h + M - window.innerHeight;
      setPos(ov > 0 ? { top: `${Math.max(-ov, M - r.top)}px` } : undefined);
    };
    fn();
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, [lv, items]);

  useEffect(() => {
    if (af) refs.current[items.findIndex(ok)]?.focus();
  }, [af, items]);

  const onKey = (i: number, item: RdsTieredMenuItem) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const hs = Boolean(item.items?.length);
    const k = e.key;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      stop();
      const d = k === 'ArrowDown' ? 1 : -1;
      for (let s = 1; s <= items.length; s++) {
        const n = (i + d * s + items.length) % items.length;
        if (ok(items[n])) { refs.current[n]?.focus(); break; }
      }
    } else if ((k === 'ArrowRight' || k === 'Enter' || k === ' ') && !item.disabled) {
      if (k === 'ArrowRight' && !hs) return;
      stop();
      if (hs) setSub({ i, p: false, f: true });
      else onSel(item, e);
    } else if (k === 'ArrowLeft' && lv > 0 && onBack) {
      stop();
      onBack();
    } else if (k === 'Home' || k === 'End') {
      stop();
      refs.current[k === 'Home' ? items.findIndex(ok) : items.reduce((a, it, j) => (ok(it) ? j : a), -1)]?.focus();
    } else if (k === 'Escape') {
      stop();
      if (sub.i !== null) { close(); refs.current[i]?.focus(); }
      else if (lv > 0 && onBack) onBack();
      else onAll();
    }
  };

  return (
    <ul id={id} ref={ulRef} role="menu" aria-label={al} className={clsx(`${B}__list`, lv > 0 && `${B}__submenu`)} style={lv > 0 ? pos : undefined}>
      {items.map((item, i) => {
        const key = item.id ?? `${pfx}-${lv}-${i}`;
        if (item.separator) return <li key={key} role="separator" className={`${B}__separator`} />;
        if (item.groupLabel) return <li key={key} role="presentation" className={`${B}__group-label`}>{item.label}</li>;
        const hs = Boolean(item.items?.length);
        const isOpen = sub.i === i;
        return (
          <li
            key={key}
            role="none"
            className={`${B}__item-wrapper`}
            onMouseEnter={() => {
              if (!dis && !item.disabled && hs) setSub((s) => ({ i, p: s.p && s.i === i, f: false }));
              else if (!hs && !sub.p) close();
            }}
            onMouseLeave={() => { if (isOpen && !sub.p) close(); }}
          >
            <button
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              role="menuitem"
              disabled={dis || item.disabled}
              aria-haspopup={hs ? 'menu' : undefined}
              aria-expanded={hs ? isOpen : undefined}
              className={clsx(`${B}__item`, isOpen && `${B}__item--active`)}
              onClick={(e) => {
                if (hs) setSub((s) => (s.p && s.i === i ? Z : { i, p: true, f: false }));
                else onSel(item, e);
              }}
              onKeyDown={onKey(i, item)}
            >
              {item.icon && <span className={`${B}__icon`} aria-hidden>{item.icon}</span>}
              <span className={`${B}__label`}>{item.label}</span>
              {hs && <span className={`${B}__chevron`} aria-hidden><ChevronRightIcon fontSize="inherit" /></span>}
            </button>
            {hs && isOpen && item.items && (
              <Submenu
                items={item.items}
                lv={lv + 1}
                pfx={`${pfx}-${i}`}
                al={item.label}
                onSel={onSel}
                onBack={() => { close(); refs.current[i]?.focus(); }}
                onAll={onAll}
                af={sub.f}
                sig={sig}
                dis={dis}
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
  open: ctrlOpen,
  defaultOpen = false,
  onOpenChange,
  onSelect,
  size = 'medium',
  disabled = false,
  'aria-label': al,
  className,
  sx,
  ref,
  ...rest
}: RdsTieredMenuProps) => {
  const [uOpen, setUOpen] = useState(defaultOpen);
  const [subOpen, setSubOpen] = useState(false);
  const [sig, setSig] = useState(0);
  const open = !disabled && (ctrlOpen ?? uOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  const trigRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const pfx = useId();
  const menuId = `${pfx}-m`;

  const setOpen = (v: boolean) => {
    if (ctrlOpen === undefined) setUOpen(v);
    onOpenChange?.(v);
  };

  const closeAll = (focus?: boolean) => {
    setSig((n) => n + 1);
    if (popup) {
      setOpen(false);
      if (focus) trigRef.current?.querySelector('button')?.focus();
    }
  };

  useEffect(() => {
    if (!(popup ? open : subOpen)) return;
    const onOut = (e: globalThis.MouseEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !popRef.current?.contains(t)) closeAll();
    };
    const onEsc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') closeAll(true); };
    const d = document;
    d.addEventListener('mousedown', onOut);
    d.addEventListener('keydown', onEsc);
    return () => { d.removeEventListener('mousedown', onOut); d.removeEventListener('keydown', onEsc); };
  });

  const toggle = () => !disabled && setOpen(!open);
  const menuEl = (
    <Submenu
      id={menuId}
      items={items}
      lv={0}
      pfx={pfx}
      al={al}
      onSel={(item, e) => { (item.command ?? item.onClick)?.(item, e); onSelect?.(item, e); closeAll(); }}
      onAll={() => closeAll(true)}
      onSub={setSubOpen}
      af={popup && open}
      sig={sig}
      dis={disabled}
    />
  );

  const baseCls = clsx(B, `${B}--${size}`);
  return (
    <RdsBox
      {...rest}
      ref={(n: HTMLDivElement | null) => {
        rootRef.current = n;
        if (typeof ref === 'function') ref(n);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = n;
      }}
      sx={sx}
      className={clsx(baseCls, popup && `${B}--popup`, disabled && `${B}--disabled`, className)}
    >
      {popup && (
        <RdsBox ref={trigRef} className={`${B}__trigger`} onClick={trigger ? toggle : undefined} onKeyDown={trigger ? (e: KeyboardEvent<HTMLDivElement>) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(); } } : undefined}>
          {trigger ?? <RdsButton variant="outlined" disabled={disabled} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={toggle}>{triggerLabel?.trim() || 'Open Menu'}</RdsButton>}
        </RdsBox>
      )}
      {popup ? (
        <Popper ref={popRef} open={open} anchorEl={trigRef.current} placement="bottom-start" className={clsx(baseCls, `${B}__panel--popup`)}>
          {menuEl}
        </Popper>
      ) : (
        menuEl
      )}
    </RdsBox>
  );
};

RdsTieredMenu.displayName = 'RdsTieredMenu';
export default RdsTieredMenu;
