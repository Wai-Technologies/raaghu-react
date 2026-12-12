import {
  useCallback,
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

/** A single item, group header, or separator in an {@link RdsTieredMenu}. */
export interface RdsTieredMenuItem {
  /** Optional unique identifier for the item. */
  id?: string | number;
  /** Visible text label of the item or group heading. */
  label?: string;
  /** Optional leading icon element. */
  icon?: ReactNode;
  /** Disables interaction for this item. */
  disabled?: boolean;
  /** Renders a horizontal divider instead of a menu item. */
  separator?: boolean;
  /** Renders a non-interactive section heading (e.g. "Document", "Social"). */
  groupLabel?: boolean;
  /** Callback invoked when the item is activated. */
  command?: (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;
  /** Alias for `command`, invoked when the item is activated. */
  onClick?: (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;
  /** Nested submenu items that open as the next tier. */
  items?: RdsTieredMenuItem[];
}

export interface RdsTieredMenuProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  /** Hierarchical list of menu items, separators, and group headings. */
  items?: RdsTieredMenuItem[];
  /**
   * When true, renders a trigger button that opens the tiered menu as a popup overlay.
   * @default false
   */
  popup?: boolean;
  /**
   * Label for the default trigger button when `popup` is true and `trigger` is not provided.
   * @default 'Open Menu'
   */
  triggerLabel?: string;
  /** Custom trigger element used in popup mode instead of the default `RdsButton`. */
  trigger?: ReactNode;
  /** Controlled open state for popup mode. */
  open?: boolean;
  /**
   * Initial open state for uncontrolled popup mode.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called whenever the popup open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Called when any leaf item is selected. */
  onSelect?: (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;
  /**
   * Visual size of the menu items.
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large';
  /**
   * Disables the entire menu (and the popup trigger button).
   * @default false
   */
  disabled?: boolean;
  /** Accessible label for the root menu. */
  'aria-label'?: string;
  /** MUI system styles applied to the root element. */
  sx?: SxProps<Theme>;
  /** Ref forwarded to the root element. */
  ref?: Ref<HTMLDivElement>;
}

interface SubmenuPanelProps {
  items: RdsTieredMenuItem[];
  level: number;
  idPrefix: string;
  ariaLabel?: string;
  onSelectItem: (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => void;
  onRequestCloseSelf?: () => void;
  onCloseAll: () => void;
  autoFocusFirst?: boolean;
}

function isActionableItem(item: RdsTieredMenuItem): boolean {
  return !item.separator && !item.groupLabel && !item.disabled;
}

function SubmenuPanel({
  items,
  level,
  idPrefix,
  ariaLabel,
  onSelectItem,
  onRequestCloseSelf,
  onCloseAll,
  autoFocusFirst = false,
}: SubmenuPanelProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [focusSubmenuFirst, setFocusSubmenuFirst] = useState(false);
  const [placement, setPlacement] = useState<'right' | 'left' | 'stacked'>('right');
  const [horizontalOffset, setHorizontalOffset] = useState(0);
  const [verticalOffset, setVerticalOffset] = useState(0);

  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useLayoutEffect(() => {
    if (level === 0 || !listRef.current) return;

    const updatePosition = () => {
      const listEl = listRef.current;
      const parentEl = listEl?.parentElement;
      if (!listEl || !parentEl) return;

      const parentRect = parentEl.getBoundingClientRect();
      const submenuWidth = listEl.offsetWidth;
      const submenuHeight = listEl.offsetHeight;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const margin = 8;

      if (parentRect.right + submenuWidth + margin <= viewportWidth) {
        setPlacement('right');
        setHorizontalOffset(0);
      } else if (parentRect.left - submenuWidth - margin >= 0) {
        setPlacement('left');
        setHorizontalOffset(0);
      } else {
        setPlacement('right');
        const desiredLeft = parentRect.right;
        const maxLeft = Math.max(margin, viewportWidth - submenuWidth - margin);
        setHorizontalOffset(Math.min(0, maxLeft - desiredLeft));
      }

      if (parentRect.top + submenuHeight + margin > viewportHeight) {
        const overflow = parentRect.top + submenuHeight + margin - viewportHeight;
        setVerticalOffset(Math.max(-overflow, -(parentRect.top - margin)));
      } else {
        setVerticalOffset(0);
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [level, items]);

  useEffect(() => {
    if (!autoFocusFirst) return;
    const firstIdx = items.findIndex(isActionableItem);
    if (firstIdx >= 0) {
      itemRefs.current[firstIdx]?.focus();
    }
  }, [autoFocusFirst, items]);

  const focusItemAt = useCallback(
    (startIndex: number, direction: 1 | -1) => {
      const len = items.length;
      for (let step = 1; step <= len; step++) {
        const nextIdx = (startIndex + direction * step + len) % len;
        if (isActionableItem(items[nextIdx])) {
          itemRefs.current[nextIdx]?.focus();
          return;
        }
      }
    },
    [items],
  );

  const handleItemKeyDown = (index: number, item: RdsTieredMenuItem) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const hasSubmenu = Boolean(item.items && item.items.length > 0);

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        event.stopPropagation();
        focusItemAt(index, 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        event.stopPropagation();
        focusItemAt(index, -1);
        break;
      case 'ArrowRight':
        if (hasSubmenu && !item.disabled) {
          event.preventDefault();
          event.stopPropagation();
          setOpenIndex(index);
          setFocusSubmenuFirst(true);
        }
        break;
      case 'ArrowLeft':
        if (level > 0 && onRequestCloseSelf) {
          event.preventDefault();
          event.stopPropagation();
          onRequestCloseSelf();
        }
        break;
      case 'Home': {
        event.preventDefault();
        event.stopPropagation();
        const firstIdx = items.findIndex(isActionableItem);
        if (firstIdx >= 0) itemRefs.current[firstIdx]?.focus();
        break;
      }
      case 'End': {
        event.preventDefault();
        event.stopPropagation();
        for (let i = items.length - 1; i >= 0; i--) {
          if (isActionableItem(items[i])) {
            itemRefs.current[i]?.focus();
            break;
          }
        }
        break;
      }
      case 'Enter':
      case ' ':
        event.preventDefault();
        event.stopPropagation();
        if (item.disabled) return;
        if (hasSubmenu) {
          setOpenIndex(index);
          setFocusSubmenuFirst(true);
        } else {
          onSelectItem(item, event);
        }
        break;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        if (openIndex !== null) {
          setOpenIndex(null);
          itemRefs.current[index]?.focus();
        } else if (level > 0 && onRequestCloseSelf) {
          onRequestCloseSelf();
        } else {
          onCloseAll();
        }
        break;
      default:
        break;
    }
  };

  return (
    <ul
      ref={listRef}
      role="menu"
      aria-label={ariaLabel}
      className={clsx(
        'rds-tiered-menu__list',
        level > 0 && 'rds-tiered-menu__submenu',
        level > 0 && placement === 'left' && 'rds-tiered-menu__submenu--left',
        level > 0 && placement === 'stacked' && 'rds-tiered-menu__submenu--stacked',
      )}
      style={
        level > 0 && placement !== 'stacked' && (horizontalOffset !== 0 || verticalOffset !== 0)
          ? {
              ...(horizontalOffset !== 0
                ? { left: `calc(100% + var(--rds-spacing-xxs) + ${horizontalOffset}px)` }
                : {}),
              ...(verticalOffset !== 0 ? { top: `${verticalOffset}px` } : {}),
            }
          : undefined
      }
    >
      {items.map((item, index) => {
        const key = item.id ?? `${idPrefix}-${level}-${index}`;

        if (item.separator) {
          return <li key={key} role="separator" className="rds-tiered-menu__separator" />;
        }

        if (item.groupLabel) {
          return (
            <li key={key} role="presentation" className="rds-tiered-menu__group-label">
              {item.label}
            </li>
          );
        }

        const hasSubmenu = Boolean(item.items && item.items.length > 0);
        const isSubmenuOpen = openIndex === index;

        return (
          <li
            key={key}
            role="none"
            className="rds-tiered-menu__item-wrapper"
            onMouseEnter={() => {
              if (!item.disabled && hasSubmenu) {
                setOpenIndex(index);
                setFocusSubmenuFirst(false);
              } else if (!hasSubmenu) {
                setOpenIndex(null);
              }
            }}
            onMouseLeave={() => {
              if (isSubmenuOpen) {
                setOpenIndex(null);
              }
            }}
          >
            <button
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              aria-disabled={item.disabled || undefined}
              aria-haspopup={hasSubmenu ? 'menu' : undefined}
              aria-expanded={hasSubmenu ? isSubmenuOpen : undefined}
              className={clsx(
                'rds-tiered-menu__item',
                isSubmenuOpen && 'rds-tiered-menu__item--active',
                item.disabled && 'rds-tiered-menu__item--disabled',
              )}
              onClick={(event) => {
                if (item.disabled) return;
                if (hasSubmenu) {
                  setOpenIndex((prev) => (prev === index ? null : index));
                  setFocusSubmenuFirst(false);
                } else {
                  onSelectItem(item, event);
                }
              }}
              onKeyDown={handleItemKeyDown(index, item)}
            >
              {item.icon && (
                <span className="rds-tiered-menu__icon" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span className="rds-tiered-menu__label">{item.label}</span>
              {hasSubmenu && (
                <span className="rds-tiered-menu__chevron" aria-hidden="true">
                  <ChevronRightIcon fontSize="inherit" />
                </span>
              )}
            </button>

            {hasSubmenu && isSubmenuOpen && item.items && (
              <SubmenuPanel
                items={item.items}
                level={level + 1}
                idPrefix={`${idPrefix}-${index}`}
                ariaLabel={item.label}
                onSelectItem={onSelectItem}
                onRequestCloseSelf={() => {
                  setOpenIndex(null);
                  itemRefs.current[index]?.focus();
                }}
                onCloseAll={onCloseAll}
                autoFocusFirst={focusSubmenuFirst}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Multi-level navigation menu with nested submenus that open as tiers,
 * supporting both inline and popup modes with full keyboard navigation.
 */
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
  const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerWrapperRef = useRef<HTMLDivElement>(null);
  const idPrefix = useId();

  const setPopupOpen = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange],
  );

  useEffect(() => {
    if (!popup || !isOpen) return;

    const handleOutsideClick = (event: globalThis.MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setPopupOpen(false);
      }
    };

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPopupOpen(false);
        const triggerBtn = triggerWrapperRef.current?.querySelector('button');
        triggerBtn?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [popup, isOpen, setPopupOpen]);

  const handleSelectItem = useCallback(
    (item: RdsTieredMenuItem, event: MouseEvent | KeyboardEvent) => {
      item.command?.(item, event);
      item.onClick?.(item, event);
      onSelect?.(item, event);
      if (popup) {
        setPopupOpen(false);
      }
    },
    [onSelect, popup, setPopupOpen],
  );

  const handleCloseAll = useCallback(() => {
    if (popup) {
      setPopupOpen(false);
      const triggerBtn = triggerWrapperRef.current?.querySelector('button');
      triggerBtn?.focus();
    }
  }, [popup, setPopupOpen]);

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref && 'current' in ref) {
        (ref as { current: HTMLDivElement | null }).current = node;
      }
    },
    [ref],
  );

  return (
    <RdsBox
      {...rest}
      ref={setMergedRef}
      sx={sx}
      className={clsx(
        'rds-tiered-menu',
        `rds-tiered-menu--${size}`,
        popup && 'rds-tiered-menu--popup',
        disabled && 'rds-tiered-menu--disabled',
        className,
      )}
    >
      {popup && (
        <RdsBox
          ref={triggerWrapperRef}
          className="rds-tiered-menu__trigger"
          onClick={() => {
            if (!disabled) setPopupOpen(!isOpen);
          }}
        >
          {trigger ?? (
            <RdsButton
              variant="outlined"
              disabled={disabled}
              aria-haspopup="menu"
              aria-expanded={isOpen}
            >
              {triggerLabel?.trim() || 'Open Menu'}
            </RdsButton>
          )}
        </RdsBox>
      )}

      {(!popup || isOpen) && (
        <RdsBox className={clsx('rds-tiered-menu__panel', popup && 'rds-tiered-menu__panel--popup')}>
          <SubmenuPanel
            items={items}
            level={0}
            idPrefix={idPrefix}
            ariaLabel={ariaLabel}
            onSelectItem={handleSelectItem}
            onCloseAll={handleCloseAll}
            autoFocusFirst={popup && isOpen}
          />
        </RdsBox>
      )}
    </RdsBox>
  );
};

RdsTieredMenu.displayName = 'RdsTieredMenu';
export default RdsTieredMenu;
