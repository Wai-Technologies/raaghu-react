import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import clsx from 'clsx';
import RdsBox, { type RdsBoxProps } from '../../raaghu-elements/rds-box/rds-box';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsSearch from '../../raaghu-elements/rds-search/rds-search';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-pick-list.scss';

/* ------------------------------------------------------------------ types */

/** Which of the two lists. */
export type RdsCompPickListList = 'source' | 'target';

/** Both lists of a pick list. */
export interface RdsCompPickListValue<T> {
  /** Items in the left ("available") list. */
  source: T[];
  /** Items in the right ("selected") list. */
  target: T[];
}

/** Second argument of `onChange`: what changed. */
export interface RdsCompPickListChangeDetails<T> {
  /** The action that changed the lists. */
  action: 'moveToTarget' | 'moveAllToTarget' | 'moveToSource' | 'moveAllToSource' | 'reorder';
  /** The items that were moved or reordered. */
  items: T[];
  /** The list the items came from (for `reorder`, the list that was reordered). */
  list: RdsCompPickListList;
}

/** State passed to `itemTemplate`. */
export interface RdsCompPickListItemState {
  /** The item is selected. */
  selected: boolean;
  /** The list the item is in. */
  list: RdsCompPickListList;
}

export interface RdsCompPickListProps<T = unknown>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
  /**
   * Source and target lists (controlled). Use with `onChange`.
   * Each item needs a unique `id` (or `key` / `value`) and a `label` (or `name` / `title`);
   * plain strings and numbers also work.
   */
  value?: RdsCompPickListValue<T>;
  /** Initial source and target lists when uncontrolled. @default { source: [], target: [] } */
  defaultValue?: RdsCompPickListValue<T>;
  /** Called with both lists after items are moved or reordered. */
  onChange?: (value: RdsCompPickListValue<T>, details: RdsCompPickListChangeDetails<T>) => void;
  /** Custom rendering of an item. Defaults to its label. */
  itemTemplate?: (item: T, state: RdsCompPickListItemState) => ReactNode;
  /** Header of the source list. @default 'Available' */
  sourceHeader?: ReactNode;
  /** Header of the target list. @default 'Selected' */
  targetHeader?: ReactNode;
  /** Shows a search box above each list. "Move all" then moves only the matching items. @default false */
  filter?: boolean;
  /** One item at a time, or several items with checkboxes. @default 'multiple' */
  selectionMode?: 'single' | 'multiple';
  /** Shows the move up / down / top / bottom buttons next to each list and allows reordering by drag. @default true */
  showReorderControls?: boolean;
  /**
   * Lets users drag items between the lists (and within a list when `showReorderControls`
   * is on). Items then show a grab cursor instead of the pointer. @default false
   */
  dragDrop?: boolean;
  /** Disables selecting, moving, reordering and searching. @default false */
  disabled?: boolean;
  /** Size of the buttons, items and list height. @default 'medium' */
  size?: 'small' | 'medium' | 'large';
  /** System styles applied to the root element. */
  sx?: RdsBoxProps['sx'];
  /** Ref forwarded to the root element. */
  ref?: Ref<HTMLDivElement>;
}

type Key = string | number;
type Direction = 'up' | 'down' | 'top' | 'bottom';

/* ---------------------------------------------------------------- helpers */

const readField = (item: unknown, fields: string[]): string | number | undefined => {
  if (item === null || typeof item !== 'object') return undefined;
  const record = item as Record<string, unknown>;
  for (const field of fields) {
    const v = record[field];
    if (typeof v === 'string' || typeof v === 'number') return v;
  }
  return undefined;
};

const getLabel = (item: unknown): string =>
  item !== null && typeof item === 'object' ? String(readField(item, ['label', 'name', 'title']) ?? '') : String(item ?? '');

const getKey = (item: unknown): Key =>
  item !== null && typeof item === 'object' ? (readField(item, ['id', 'key', 'value']) ?? getLabel(item)) : String(item);

const matches = (item: unknown, query: string) => {
  const q = query.trim().toLowerCase();
  return q === '' || getLabel(item).toLowerCase().includes(q);
};

/** Moves the selected items one step, or to the top / bottom, keeping their order. */
function reorder<T>(items: readonly T[], keys: ReadonlySet<Key>, direction: Direction): T[] {
  const isSel = (item: T) => keys.has(getKey(item));
  if (direction === 'top' || direction === 'bottom') {
    const sel = items.filter(isSel);
    const rest = items.filter((i) => !isSel(i));
    return direction === 'top' ? [...sel, ...rest] : [...rest, ...sel];
  }
  const next = [...items];
  if (direction === 'up') {
    for (let i = 1; i < next.length; i += 1) {
      if (isSel(next[i]) && !isSel(next[i - 1])) [next[i - 1], next[i]] = [next[i], next[i - 1]];
    }
  } else {
    for (let i = next.length - 2; i >= 0; i -= 1) {
      if (isSel(next[i]) && !isSel(next[i + 1])) [next[i], next[i + 1]] = [next[i + 1], next[i]];
    }
  }
  return next;
}

/** True when a reorder in that direction would change anything. */
function canReorder(items: readonly unknown[], keys: ReadonlySet<Key>, direction: Direction): boolean {
  const flags = items.map((item) => keys.has(getKey(item)));
  if (direction === 'up' || direction === 'top') {
    const firstFree = flags.indexOf(false);
    return firstFree !== -1 && flags.indexOf(true, firstFree) !== -1;
  }
  const lastFree = flags.lastIndexOf(false);
  return lastFree !== -1 && flags.slice(0, lastFree).includes(true);
}

/* ------------------------------------------------------------------ icons */

// Small inline icons (24×24 viewBox, currentColor) so the component needs no icon library.
const ICON_PATHS: Record<string, string> = {
  right: 'M9 6l6 6-6 6',
  left: 'M15 6l-6 6 6 6',
  doubleRight: 'M6 6l6 6-6 6M12 6l6 6-6 6',
  doubleLeft: 'M18 6l-6 6 6 6M12 6l-6 6 6 6',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  top: 'M5 4h14M7 14l5-5 5 5M12 9v11',
  bottom: 'M5 20h14M7 10l5 5 5-5M12 15V4',
  check: 'M7 12.5l3.5 3.5L17 9',
};

const Icon = ({ name, className }: { name: keyof typeof ICON_PATHS; className?: string }) => (
  <svg
    className={clsx('rds-comp-pick-list__icon', className)}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d={ICON_PATHS[name]} />
  </svg>
);

const ActionButton = ({
  label,
  icon,
  onClick,
  disabled,
  size,
  controls,
}: {
  label: string;
  icon: keyof typeof ICON_PATHS;
  onClick: () => void;
  disabled: boolean;
  size: 'small' | 'medium' | 'large';
  controls?: string;
}) => (
  // No tooltip: it stayed open after a click (the button often becomes disabled right
  // after moving), so the name is given by `aria-label` only.
  <RdsIconButton
    className="rds-comp-pick-list__action"
    aria-label={label}
    aria-controls={controls}
    variant="outlined"
    size={size}
    disabled={disabled}
    onClick={onClick}
    icon={<Icon name={icon} />}
  />
);

/* ------------------------------------------------------------------ panel */

interface PanelProps<T> {
  list: RdsCompPickListList;
  idPrefix: string;
  header: ReactNode;
  items: readonly T[];
  visibleItems: readonly T[];
  itemTemplate?: (item: T, state: RdsCompPickListItemState) => ReactNode;
  selection: ReadonlySet<Key>;
  onSelectionChange: (next: Set<Key>) => void;
  activeKey: Key | null;
  onActiveKeyChange: (key: Key | null) => void;
  onTransfer: (keys: Set<Key>) => void;
  onReorder: (direction: Direction) => void;
  multiple: boolean;
  disabled: boolean;
  filter: boolean;
  query: string;
  onQueryChange: (query: string) => void;
  showReorderControls: boolean;
  size: 'small' | 'medium' | 'large';
  dragDrop: boolean;
  /** Keys being dragged out of this list (to dim them), if any. */
  draggingKeys: ReadonlySet<Key> | null;
  /** Visible index where a drop would land in this list, or null. */
  dropIndex: number | null;
  onItemDragStart: (keys: Set<Key>) => void;
  /** Returns false when this list does not accept the current drag. */
  onDragOverIndex: (index: number) => boolean;
  onDropHere: () => void;
  onDragLeaveList: () => void;
  onDragEnd: () => void;
}

const REORDER_BUTTONS: Array<{ direction: Direction; label: string; icon: keyof typeof ICON_PATHS }> = [
  { direction: 'top', label: 'Move to top', icon: 'top' },
  { direction: 'up', label: 'Move up', icon: 'up' },
  { direction: 'down', label: 'Move down', icon: 'down' },
  { direction: 'bottom', label: 'Move to bottom', icon: 'bottom' },
];

function Panel<T>({
  list,
  idPrefix,
  header,
  items,
  visibleItems,
  itemTemplate,
  selection,
  onSelectionChange,
  activeKey,
  onActiveKeyChange,
  onTransfer,
  onReorder,
  multiple,
  disabled,
  filter,
  query,
  onQueryChange,
  showReorderControls,
  size,
  dragDrop,
  draggingKeys,
  dropIndex,
  onItemDragStart,
  onDragOverIndex,
  onDropHere,
  onDragLeaveList,
  onDragEnd,
}: PanelProps<T>) {
  const listboxRef = useRef<HTMLUListElement>(null);
  const anchorRef = useRef<number | null>(null);
  const headerId = `${idPrefix}-header`;
  const listboxId = `${idPrefix}-listbox`;
  const optionId = (index: number) => `${idPrefix}-option-${index}`;
  const name = list === 'source' ? 'available' : 'selected';

  const keys = visibleItems.map(getKey);
  const activeIndex = activeKey === null ? -1 : keys.indexOf(activeKey);

  // Keep the keyboard cursor in view.
  useEffect(() => {
    if (activeIndex < 0) return;
    listboxRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex]);

  const rangeFrom = (from: number, to: number) => {
    const next = new Set(selection);
    for (let i = Math.min(from, to); i <= Math.max(from, to); i += 1) next.add(keys[i]);
    return next;
  };

  const toggle = (key: Key) => {
    if (!multiple) return onSelectionChange(new Set([key]));
    const next = new Set(selection);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onSelectionChange(next);
  };

  const moveCursor = (index: number, extend: boolean) => {
    if (keys.length === 0) return;
    const i = Math.max(0, Math.min(index, keys.length - 1));
    onActiveKeyChange(keys[i]);
    if (!multiple) onSelectionChange(new Set([keys[i]]));
    else if (extend) {
      anchorRef.current ??= activeIndex >= 0 ? activeIndex : i;
      onSelectionChange(rangeFrom(anchorRef.current, i));
    } else anchorRef.current = i;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (disabled) return;
    const { key, shiftKey, altKey, ctrlKey, metaKey } = event;
    const handled = () => event.preventDefault();

    if (altKey && (key === 'ArrowUp' || key === 'ArrowDown')) {
      if (!showReorderControls) return;
      handled();
      onReorder(key === 'ArrowUp' ? 'up' : 'down');
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      handled();
      moveCursor(activeIndex < 0 ? 0 : activeIndex + (key === 'ArrowDown' ? 1 : -1), shiftKey);
    } else if (key === 'Home' || key === 'End') {
      handled();
      moveCursor(key === 'Home' ? 0 : keys.length - 1, shiftKey);
    } else if (key === ' ' && activeIndex >= 0) {
      handled();
      anchorRef.current = activeIndex;
      toggle(keys[activeIndex]);
    } else if (key === 'Enter') {
      const toMove = selection.size > 0 ? new Set(selection) : activeIndex >= 0 ? new Set([keys[activeIndex]]) : null;
      if (!toMove) return;
      handled();
      onTransfer(toMove);
    } else if (multiple && (ctrlKey || metaKey) && key.toLowerCase() === 'a') {
      handled();
      onSelectionChange(new Set(keys));
    }
  };

  const handleFocus = () => {
    if (activeIndex >= 0 || keys.length === 0) return;
    onActiveKeyChange(keys.find((k) => selection.has(k)) ?? keys[0]);
  };

  const handleClick = (event: MouseEvent<HTMLLIElement>, index: number) => {
    if (disabled) return;
    onActiveKeyChange(keys[index]);
    if (multiple && event.shiftKey && anchorRef.current !== null) {
      onSelectionChange(rangeFrom(anchorRef.current, index));
      return;
    }
    anchorRef.current = index;
    toggle(keys[index]);
  };

  /* Drag and drop (native HTML5; keyboard users have the buttons / Enter / Alt+Arrow). */
  const handleDragStart = (event: DragEvent<HTMLLIElement>, index: number) => {
    if (disabled || !dragDrop) return event.preventDefault();
    const key = keys[index];
    // Dragging a selected item drags the whole selection.
    const dragged = multiple && selection.has(key) ? new Set(selection) : new Set([key]);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', getLabel(visibleItems[index])); // required by Firefox
    onItemDragStart(dragged);
  };

  const handleItemDragOver = (event: DragEvent<HTMLLIElement>, index: number) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2;
    if (onDragOverIndex(after ? index + 1 : index)) {
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = 'move';
    }
  };

  // Empty area below the items: drop at the end.
  const handleListDragOver = (event: DragEvent<HTMLUListElement>) => {
    if (onDragOverIndex(visibleItems.length)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    }
  };

  const handleDrop = (event: DragEvent<HTMLUListElement>) => {
    event.preventDefault();
    onDropHere();
  };

  const handleDragLeave = (event: DragEvent<HTMLUListElement>) => {
    const next = event.relatedTarget as Node | null;
    if (!next || !event.currentTarget.contains(next)) onDragLeaveList();
  };

  const emptyText = items.length > 0 && visibleItems.length === 0 ? 'No matching items' : 'No items';

  return (
    <div className={clsx('rds-comp-pick-list__panel', `rds-comp-pick-list__panel--${list}`)}>
      {showReorderControls && (
        <div
          className="rds-comp-pick-list__controls rds-comp-pick-list__controls--reorder"
          role="group"
          aria-label={`Reorder ${name} items`}
        >
          {REORDER_BUTTONS.map(({ direction, label, icon }) => (
            <ActionButton
              key={direction}
              label={label}
              icon={icon}
              size={size}
              controls={listboxId}
              disabled={disabled || !canReorder(items, selection, direction)}
              onClick={() => onReorder(direction)}
            />
          ))}
        </div>
      )}

      <div className="rds-comp-pick-list__list-container">
        <div className="rds-comp-pick-list__header">
          <RdsTypography id={headerId} component="div" className="rds-comp-pick-list__header-title">
            {header}
          </RdsTypography>
          <span className="rds-comp-pick-list__count">
            {selection.size > 0 ? `${selection.size}/${items.length}` : items.length}
          </span>
        </div>

        {filter && (
          <div className="rds-comp-pick-list__filter">
            <RdsSearch
              value={query}
              onChange={(value) => onQueryChange(value)}
              placeholder="Search"
              disabled={disabled}
              fullWidth
              size="small"
              showSearchIcon={false}
              slotProps={{ htmlInput: { 'aria-label': `Filter ${name} items`, 'aria-controls': listboxId } }}
            />
          </div>
        )}

        <div className="rds-comp-pick-list__body">
          <ul
            ref={listboxRef}
            id={listboxId}
            className={clsx(
              'rds-comp-pick-list__list',
              dropIndex !== null && 'rds-comp-pick-list__list--drop-target',
              dropIndex !== null && dropIndex >= visibleItems.length && visibleItems.length > 0 && 'rds-comp-pick-list__list--drop-end',
            )}
            role="listbox"
            aria-labelledby={headerId}
            aria-multiselectable={multiple || undefined}
            aria-disabled={disabled || undefined}
            aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
            tabIndex={disabled ? -1 : 0}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onDragOver={handleListDragOver}
            onDrop={handleDrop}
            onDragLeave={handleDragLeave}
          >
            {visibleItems.map((item, index) => {
              const selected = selection.has(keys[index]);
              return (
                <li
                  key={String(keys[index])}
                  id={optionId(index)}
                  data-index={index}
                  role="option"
                  aria-selected={selected}
                  className={clsx(
                    'rds-comp-pick-list__item',
                    selected && 'rds-comp-pick-list__item--selected',
                    index === activeIndex && 'rds-comp-pick-list__item--active',
                    dropIndex === index && 'rds-comp-pick-list__item--drop-before',
                    draggingKeys?.has(keys[index]) && 'rds-comp-pick-list__item--dragging',
                  )}
                  draggable={dragDrop && !disabled}
                  onDragStart={(event) => handleDragStart(event, index)}
                  onDragOver={(event) => handleItemDragOver(event, index)}
                  onDragEnd={onDragEnd}
                  onClick={(event) => handleClick(event, index)}
                  onDoubleClick={() => !disabled && onTransfer(new Set([keys[index]]))}
                >
                  {multiple && (
                    // Decorative: `aria-selected` carries the state (a real checkbox
                    // inside an option is a nested interactive control).
                    <span
                      className={clsx('rds-comp-pick-list__check', selected && 'rds-comp-pick-list__check--checked')}
                      aria-hidden="true"
                    >
                      {selected && <Icon name="check" />}
                    </span>
                  )}
                  <span className="rds-comp-pick-list__item-content">
                    {itemTemplate ? itemTemplate(item, { selected, list }) : getLabel(item)}
                  </span>
                </li>
              );
            })}
          </ul>
          {visibleItems.length === 0 && (
            <div className="rds-comp-pick-list__empty" role="status">
              {emptyText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- component */

const EMPTY = { source: [], target: [] };

/**
 * Two lists side by side: move items between them with the centre buttons,
 * drag and drop, double-click or Enter, and reorder each list with the
 * up / down / top / bottom buttons or by dragging.
 */
function RdsCompPickList<T = unknown>({
  value: valueProp,
  defaultValue,
  onChange,
  itemTemplate,
  sourceHeader = 'Available',
  targetHeader = 'Selected',
  filter = false,
  selectionMode = 'multiple',
  showReorderControls = true,
  dragDrop = false,
  disabled = false,
  size = 'medium',
  className,
  sx,
  ref,
  ...rest
}: RdsCompPickListProps<T>) {
  const idPrefix = `rds-pick-list-${useId().replace(/:/g, '')}`;
  const multiple = selectionMode === 'multiple';

  const isControlled = valueProp !== undefined;
  const [innerValue, setInnerValue] = useState<RdsCompPickListValue<T>>(
    () => defaultValue ?? (EMPTY as RdsCompPickListValue<T>),
  );
  const value = isControlled ? valueProp : innerValue;

  const [selection, setSelection] = useState<Record<RdsCompPickListList, Set<Key>>>(() => ({
    source: new Set(),
    target: new Set(),
  }));
  const [activeKey, setActiveKey] = useState<Record<RdsCompPickListList, Key | null>>({ source: null, target: null });
  const [query, setQuery] = useState<Record<RdsCompPickListList, string>>({ source: '', target: '' });

  const visible = useMemo(
    () => ({
      source: filter ? value.source.filter((item) => matches(item, query.source)) : value.source,
      target: filter ? value.target.filter((item) => matches(item, query.target)) : value.target,
    }),
    [filter, value, query],
  );

  // Only visible items that are still in the list count as selected.
  const selected = useMemo(() => {
    const prune = (list: RdsCompPickListList) => {
      const present = new Set(visible[list].map(getKey));
      return new Set([...selection[list]].filter((key) => present.has(key)));
    };
    return { source: prune('source'), target: prune('target') };
  }, [selection, visible]);

  const commit = (next: RdsCompPickListValue<T>, details: RdsCompPickListChangeDetails<T>) => {
    if (!isControlled) setInnerValue(next);
    onChange?.(next, details);
  };

  const transfer = (from: RdsCompPickListList, keys: Set<Key>, all: boolean) => {
    if (disabled) return;
    const to: RdsCompPickListList = from === 'source' ? 'target' : 'source';
    const visibleKeys = new Set(visible[from].map(getKey));
    const moving = new Set([...keys].filter((key) => visibleKeys.has(key)));
    const moved = value[from].filter((item) => moving.has(getKey(item)));
    if (moved.length === 0) return;

    setSelection((prev) => ({ ...prev, [from]: new Set([...prev[from]].filter((key) => !moving.has(key))) }));
    setActiveKey((prev) => ({ ...prev, [from]: prev[from] !== null && moving.has(prev[from]) ? null : prev[from] }));
    const next = {
      [from]: value[from].filter((item) => !moving.has(getKey(item))),
      [to]: [...value[to], ...moved],
    } as unknown as RdsCompPickListValue<T>;
    const action = from === 'source'
      ? (all ? 'moveAllToTarget' : 'moveToTarget')
      : (all ? 'moveAllToSource' : 'moveToSource');
    commit(next, { action, items: moved, list: from });
  };

  const reorderList = (list: RdsCompPickListList, direction: Direction) => {
    const keys = selected[list];
    if (disabled || !canReorder(value[list], keys, direction)) return;
    const moved = value[list].filter((item) => keys.has(getKey(item)));
    commit({ ...value, [list]: reorder(value[list], keys, direction) }, { action: 'reorder', items: moved, list });
  };

  /* Drag and drop between and within the lists. */
  const [drag, setDrag] = useState<{ from: RdsCompPickListList; keys: Set<Key> } | null>(null);
  const [dropAt, setDropAt] = useState<{ list: RdsCompPickListList; index: number } | null>(null);

  const endDrag = () => {
    setDrag(null);
    setDropAt(null);
  };

  // Reordering by drag follows `showReorderControls`; moving between lists is always allowed.
  const accepts = (list: RdsCompPickListList) =>
    dragDrop && drag !== null && !disabled && (drag.from !== list || showReorderControls);

  const dragOver = (list: RdsCompPickListList, index: number) => {
    if (!accepts(list)) return false;
    if (dropAt?.list !== list || dropAt.index !== index) setDropAt({ list, index });
    return true;
  };

  const dropInto = (list: RdsCompPickListList) => {
    if (!drag || !dropAt || dropAt.list !== list || !accepts(list)) return endDrag();
    const { from, keys } = drag;
    const moved = value[from].filter((item) => keys.has(getKey(item)));
    // Insert before the first visible item at/after the drop point that is not being moved.
    const anchor = visible[list].slice(dropAt.index).find((item) => !keys.has(getKey(item)));
    const base = value[list].filter((item) => !keys.has(getKey(item)));
    const at = anchor === undefined ? base.length : base.indexOf(anchor);
    const inserted = [...base.slice(0, at), ...moved, ...base.slice(at)];
    endDrag();
    if (moved.length === 0) return;

    if (from === list) {
      if (inserted.every((item, i) => item === value[list][i])) return;
      commit({ ...value, [list]: inserted }, { action: 'reorder', items: moved, list });
      return;
    }
    setSelection((prev) => ({ ...prev, [from]: new Set([...prev[from]].filter((key) => !keys.has(key))) }));
    setActiveKey((prev) => ({ ...prev, [from]: prev[from] !== null && keys.has(prev[from]) ? null : prev[from] }));
    const next = {
      [from]: value[from].filter((item) => !keys.has(getKey(item))),
      [list]: inserted,
    } as unknown as RdsCompPickListValue<T>;
    commit(next, { action: from === 'source' ? 'moveToTarget' : 'moveToSource', items: moved, list: from });
  };

  const panel = (list: RdsCompPickListList) => (
    <Panel<T>
      list={list}
      idPrefix={`${idPrefix}-${list}`}
      header={list === 'source' ? sourceHeader : targetHeader}
      items={value[list]}
      visibleItems={visible[list]}
      itemTemplate={itemTemplate}
      selection={selected[list]}
      onSelectionChange={(next) => setSelection((prev) => ({ ...prev, [list]: next }))}
      activeKey={activeKey[list]}
      onActiveKeyChange={(key) => setActiveKey((prev) => ({ ...prev, [list]: key }))}
      onTransfer={(keys) => transfer(list, keys, false)}
      onReorder={(direction) => reorderList(list, direction)}
      multiple={multiple}
      disabled={disabled}
      filter={filter}
      query={query[list]}
      onQueryChange={(q) => setQuery((prev) => ({ ...prev, [list]: q }))}
      showReorderControls={showReorderControls}
      size={size}
      dragDrop={dragDrop}
      draggingKeys={drag?.from === list ? drag.keys : null}
      dropIndex={dropAt?.list === list ? dropAt.index : null}
      onItemDragStart={(keys) => setDrag({ from: list, keys })}
      onDragOverIndex={(index) => dragOver(list, index)}
      onDropHere={() => dropInto(list)}
      onDragLeaveList={() => setDropAt((prev) => (prev?.list === list ? null : prev))}
      onDragEnd={endDrag}
    />
  );

  return (
    <RdsBox
      {...rest}
      ref={ref}
      sx={sx}
      className={clsx(
        'rds-comp-pick-list',
        `rds-comp-pick-list--${size}`,
        disabled && 'rds-comp-pick-list--disabled',
        className,
      )}
      aria-disabled={disabled || undefined}
    >
      {panel('source')}

      <div
        className="rds-comp-pick-list__controls rds-comp-pick-list__controls--transfer"
        role="group"
        aria-label="Move items between lists"
      >
        <ActionButton
          label="Move selected to target"
          icon="right"
          size={size}
          disabled={disabled || selected.source.size === 0}
          onClick={() => transfer('source', selected.source, false)}
        />
        <ActionButton
          label="Move all to target"
          icon="doubleRight"
          size={size}
          disabled={disabled || visible.source.length === 0}
          onClick={() => transfer('source', new Set(visible.source.map(getKey)), true)}
        />
        <ActionButton
          label="Move selected to source"
          icon="left"
          size={size}
          disabled={disabled || selected.target.size === 0}
          onClick={() => transfer('target', selected.target, false)}
        />
        <ActionButton
          label="Move all to source"
          icon="doubleLeft"
          size={size}
          disabled={disabled || visible.target.length === 0}
          onClick={() => transfer('target', new Set(visible.target.map(getKey)), true)}
        />
      </div>

      {panel('target')}
    </RdsBox>
  );
}

RdsCompPickList.displayName = 'RdsCompPickList';
export default RdsCompPickList;
