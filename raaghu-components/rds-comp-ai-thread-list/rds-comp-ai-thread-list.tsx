import { useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type Ref } from 'react';
import { Box, IconButton, List, ListItem, ListItemButton, ListItemText, Menu, MenuItem, Skeleton, TextField, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsSearch from '../../raaghu-elements/rds-search/rds-search';
import './rds-comp-ai-thread-list.scss';

export interface RdsAiThread {
  id: string;
  title?: string;
  updatedAt?: Date;
  pinned?: boolean;
}

export interface RdsCompAiThreadListLabels {
  list: string;
  newThread: string;
  search: string;
  empty: string;
  noResults: string;
  actions: (title: string) => string;
  rename: string;
  renameField: string;
  delete: string;
  pinned: string;
  today: string;
  yesterday: string;
  earlier: string;
  untitled: string;
  loading: string;
}

export interface RdsCompAiThreadListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  threads: RdsAiThread[];
  activeId?: string;
  onSelect: (id: string) => void;
  onCreate?: () => void;
  onRename?: (id: string, title: string) => void;
  onDelete?: (id: string) => void;
  searchable?: boolean;
  loading?: boolean;
  labels?: Partial<RdsCompAiThreadListLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiThreadListLabels = {
  list: 'Chats',
  newThread: 'New chat',
  search: 'Search chats',
  empty: 'No chats yet',
  noResults: 'No matching chats',
  actions: (title) => `Actions for ${title}`,
  rename: 'Rename',
  renameField: 'Chat name',
  delete: 'Delete',
  pinned: 'Pinned',
  today: 'Today',
  yesterday: 'Yesterday',
  earlier: 'Earlier',
  untitled: 'New chat',
  loading: 'Loading chats',
};

const sortThreads = (threads: RdsAiThread[]) =>
  [...threads].sort(
    (a, b) =>
      Number(!!b.pinned) - Number(!!a.pinned) ||
      (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0),
  );

type ThreadGroup = 'pinned' | 'today' | 'yesterday' | 'earlier';

const groupThreads = (threads: RdsAiThread[]) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
  const groups = new Map<ThreadGroup, RdsAiThread[]>();
  for (const thread of sortThreads(threads)) {
    const time = thread.updatedAt?.getTime() ?? 0;
    const key = thread.pinned ? 'pinned' : time >= today ? 'today' : time >= yesterday ? 'yesterday' : 'earlier';
    groups.set(key, [...(groups.get(key) ?? []), thread]);
  }
  return [...groups];
};

const RdsCompAiThreadList = ({
  threads,
  activeId,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  searchable = false,
  loading = false,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiThreadListProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState<{ anchor: HTMLElement; thread: RdsAiThread } | null>(null);
  const [draft, setDraft] = useState<{ id: string; title: string } | null>(null);
  const [renaming, setRenaming] = useState<RdsAiThread | null>(null);
  const editing = useRef(false);

  const search = searchable ? query.trim().toLowerCase() : '';
  const titleOf = (thread?: RdsAiThread) => thread?.title?.trim() || labels.untitled;
  const visible = threads.filter((thread) => titleOf(thread).toLowerCase().includes(search));
  const dated = threads.some((thread) => thread.updatedAt || thread.pinned);
  const headingId = useId();
  const hasActions = !!(onRename || onDelete);

  const startRename = (thread: RdsAiThread) => {
    setRenaming(thread);
    setMenu(null);
  };

  const showRenameField = () => {
    if (!renaming) return;
    editing.current = true;
    setDraft({ id: renaming.id, title: renaming.title ?? '' });
    setRenaming(null);
  };

  const finishRename = (save: boolean) => {
    if (!editing.current || !draft) return;
    editing.current = false;
    const title = draft.title.trim();
    const current = threads.find((thread) => thread.id === draft.id)?.title;
    if (save && title && title !== current) onRename?.(draft.id, title);
    setDraft(null);
  };

  const handleRenameKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    finishRename(event.key === 'Enter');
  };

  const openMenu = (thread: RdsAiThread) => (event: MouseEvent<HTMLButtonElement>) =>
    setMenu({ anchor: event.currentTarget, thread });

  const renderThread = (thread: RdsAiThread) =>
    draft?.id === thread.id ? (
      <ListItem key={thread.id} className="rds-comp-ai-thread-list__item" disablePadding>
        <TextField
          className="rds-comp-ai-thread-list__rename"
          value={draft.title}
          onChange={(event) => setDraft({ id: thread.id, title: event.target.value })}
          onKeyDown={handleRenameKeyDown}
          onBlur={() => finishRename(true)}
          autoFocus
          fullWidth
          size="small"
          slotProps={{ htmlInput: { 'aria-label': labels.renameField } }}
        />
      </ListItem>
    ) : (
      <ListItem
        key={thread.id}
        className="rds-comp-ai-thread-list__item"
        disablePadding
        secondaryAction={
          hasActions && (
            <IconButton size="small" edge="end" aria-label={labels.actions(titleOf(thread))} onClick={openMenu(thread)}>
              <MoreVertIcon fontSize="small" />
            </IconButton>
          )
        }
      >
        <ListItemButton
          className="rds-comp-ai-thread-list__button"
          selected={thread.id === activeId}
          aria-current={thread.id === activeId ? 'true' : undefined}
          onClick={() => onSelect(thread.id)}
        >
          <ListItemText primary={titleOf(thread)} slotProps={{ primary: { noWrap: true, title: titleOf(thread) } }} />
        </ListItemButton>
      </ListItem>
    );

  return (
    <Box {...rest} ref={ref} className={clsx('rds-comp-ai-thread-list', className)} sx={sx}>
      {onCreate && (
        <RdsButton
          className="rds-comp-ai-thread-list__create"
          variant="transparent"
          textCase="unset"
          showLeftIcon
          changeLeftIcon={<AddIcon />}
          onClick={onCreate}
        >
          {labels.newThread}
        </RdsButton>
      )}
      {searchable && !loading && (
        <RdsSearch
          value={query}
          onChange={setQuery}
          placeholder={labels.search}
          fullWidth
          size="small"
          slotProps={{ htmlInput: { 'aria-label': labels.search } }}
        />
      )}
      {loading ? (
        <div className="rds-comp-ai-thread-list__loading" role="status" aria-label={labels.loading}>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="rds-comp-ai-thread-list__skeleton" variant="rounded" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Typography className="rds-comp-ai-thread-list__empty" role="status">
          {search ? labels.noResults : labels.empty}
        </Typography>
      ) : (
        <div className="rds-comp-ai-thread-list__items">
          {groupThreads(visible).map(([group, items]) => (
            <div key={group}>
              {dated && (
                <Typography className="rds-comp-ai-thread-list__heading" id={`${headingId}-${group}`}>
                  {labels[group]}
                </Typography>
              )}
              <List aria-label={dated ? undefined : labels.list} aria-labelledby={dated ? `${headingId}-${group}` : undefined} disablePadding>
                {items.map(renderThread)}
              </List>
            </div>
          ))}
        </div>
      )}
      {hasActions && (
        <Menu
          anchorEl={menu?.anchor}
          open={!!menu}
          onClose={() => setMenu(null)}
          disableRestoreFocus={!!(renaming || draft)}
          slotProps={{
            paper: { className: 'rds-comp-ai-thread-list__menu' },
            transition: { onExited: showRenameField },
          }}
        >
          {onRename && <MenuItem onClick={() => menu && startRename(menu.thread)}>{labels.rename}</MenuItem>}
          {onDelete && (
            <MenuItem
              onClick={() => {
                if (menu) onDelete(menu.thread.id);
                setMenu(null);
              }}
            >
              {labels.delete}
            </MenuItem>
          )}
        </Menu>
      )}
    </Box>
  );
};

RdsCompAiThreadList.displayName = 'RdsCompAiThreadList';
export default RdsCompAiThreadList;
