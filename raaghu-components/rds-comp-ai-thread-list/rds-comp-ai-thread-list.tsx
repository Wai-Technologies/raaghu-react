import { useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type Ref } from 'react';
import { Box, CircularProgress, Collapse, IconButton, List, ListItem, ListItemButton, ListItemText, TextField, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsSearch from '../../raaghu-elements/rds-search/rds-search';
import RdsMenu from '../../raaghu-elements/rds-menu/rds-menu';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import './rds-comp-ai-thread-list.scss';

export interface RdsAiThread {
  id: string;
  title?: string;
  updatedAt?: Date;
  pinned?: boolean;
  unread?: boolean;
  running?: boolean;
  archived?: boolean;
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
  archive: string;
  unarchive: string;
  delete: string;
  archived: string;
  unread: string;
  running: string;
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
  onArchive?: (id: string) => void;
  onUnarchive?: (id: string) => void;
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
  archive: 'Archive',
  unarchive: 'Unarchive',
  delete: 'Delete',
  archived: 'Archived',
  unread: 'Unread',
  running: 'Running',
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

const focusRow = (root: Element, id?: string) => {
  const row = Array.from(root.querySelectorAll<HTMLElement>('[data-thread-id]')).find((el) => el.dataset.threadId === id);
  (row ?? root.querySelector<HTMLElement>('button, input'))?.focus();
};

const RdsCompAiThreadList = ({
  threads,
  activeId,
  onSelect,
  onCreate,
  onRename,
  onArchive,
  onUnarchive,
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
  const [refocus, setRefocus] = useState<{ root: Element; id?: string } | null>(null);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const editing = useRef(false);
  const renamed = useRef<{ root: Element; id: string } | null>(null);

  useEffect(() => {
    if (draft || !renamed.current) return;
    focusRow(renamed.current.root, renamed.current.id);
    renamed.current = null;
  }, [draft]);

  const search = searchable ? query.trim().toLowerCase() : '';
  const titleOf = (thread?: RdsAiThread) => thread?.title?.trim() || labels.untitled;
  const matches = threads.filter((thread) => titleOf(thread).toLowerCase().includes(search));
  const visible = matches.filter((thread) => !thread.archived);
  const archived = sortThreads(matches.filter((thread) => thread.archived));
  const showArchived = archivedOpen || (!!search && archived.length > 0);
  const dated = threads.some((thread) => thread.updatedAt || thread.pinned);
  const headingId = useId();
  const hasActions = !!(onRename || onArchive || onDelete);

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
    const root = event.currentTarget.closest('.rds-comp-ai-thread-list');
    if (root && draft) renamed.current = { root, id: draft.id };
    finishRename(event.key === 'Enter');
  };

  const openMenu = (thread: RdsAiThread) => (event: MouseEvent<HTMLButtonElement>) =>
    setMenu({ anchor: event.currentTarget, thread });

  const moveThread = (action: (id: string) => void) => {
    if (!menu) return;
    const root = menu.anchor.closest('.rds-comp-ai-thread-list');
    if (root) {
      const ids = Array.from(root.querySelectorAll<HTMLElement>('[data-thread-id]'), (el) => el.dataset.threadId);
      const index = ids.indexOf(menu.thread.id);
      setRefocus({ root, id: ids[index + 1] ?? ids[index - 1] });
    }
    action(menu.thread.id);
    setMenu(null);
  };

  const handleMenuExited = () => {
    showRenameField();
    if (!refocus) return;
    focusRow(refocus.root, refocus.id);
    setRefocus(null);
  };

  const menuThread = menu?.thread;
  const menuItems = [
    ...(menuThread?.archived && onUnarchive
      ? [{ id: 'unarchive', label: labels.unarchive, onClick: () => moveThread(onUnarchive) }]
      : []),
    ...(onRename ? [{ id: 'rename', label: labels.rename, onClick: () => menuThread && startRename(menuThread) }] : []),
    ...(!menuThread?.archived && onArchive
      ? [{ id: 'archive', label: labels.archive, onClick: () => moveThread(onArchive) }]
      : []),
    ...(onDelete
      ? [{ id: 'delete', label: labels.delete, color: 'error', onClick: () => moveThread(onDelete) }]
      : []),
  ];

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
          (hasActions || (thread.archived && !!onUnarchive)) && (
            <IconButton size="small" edge="end" aria-label={labels.actions(titleOf(thread))} onClick={openMenu(thread)}>
              <MoreVertIcon fontSize="small" />
            </IconButton>
          )
        }
      >
        <ListItemButton
          className={clsx('rds-comp-ai-thread-list__button', thread.unread && 'rds-comp-ai-thread-list__button--unread')}
          data-thread-id={thread.id}
          selected={thread.id === activeId}
          aria-current={thread.id === activeId ? 'true' : undefined}
          onClick={() => onSelect(thread.id)}
        >
          <ListItemText primary={titleOf(thread)} slotProps={{ primary: { noWrap: true, title: titleOf(thread) } }} />
          {thread.running && (
            <span className="rds-comp-ai-thread-list__running" role="img" aria-label={labels.running}>
              <CircularProgress size="var(--rds-font-size-sm)" color="inherit" aria-hidden />
            </span>
          )}
          {thread.unread && <span className="rds-comp-ai-thread-list__unread" role="img" aria-label={labels.unread} />}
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
            <RdsSkeleton key={index} className="rds-comp-ai-thread-list__skeleton" variant="rounded" />
          ))}
        </div>
      ) : visible.length === 0 && archived.length === 0 ? (
        <Typography className="rds-comp-ai-thread-list__empty" role="status">
          {search ? labels.noResults : labels.empty}
        </Typography>
      ) : (
        <div className="rds-comp-ai-thread-list__items">
          {visible.length === 0 && !search && (
            <Typography className="rds-comp-ai-thread-list__empty" role="status">
              {labels.empty}
            </Typography>
          )}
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
          {archived.length > 0 && (
            <div>
              <RdsButton
                className="rds-comp-ai-thread-list__archived"
                variant="transparent"
                textCase="unset"
                showLeftIcon
                changeLeftIcon={<ExpandMoreIcon className={clsx(!showArchived && 'rds-comp-ai-thread-list__chevron--closed')} />}
                aria-expanded={showArchived}
                onClick={() => setArchivedOpen(!showArchived)}
              >
                {`${labels.archived} (${archived.length})`}
              </RdsButton>
              <Collapse in={showArchived} unmountOnExit>
                <List aria-label={labels.archived} disablePadding>
                  {archived.map(renderThread)}
                </List>
              </Collapse>
            </div>
          )}
        </div>
      )}
      {(hasActions || onUnarchive) && (
        <RdsMenu
          anchorEl={menu?.anchor}
          open={!!menu}
          onClose={() => setMenu(null)}
          disableRestoreFocus={!!(renaming || draft || refocus)}
          items={menuItems}
          slotProps={{
            paper: { className: 'rds-comp-ai-thread-list__menu' },
            transition: { onExited: handleMenuExited },
          }}
        />
      )}
    </Box>
  );
};

RdsCompAiThreadList.displayName = 'RdsCompAiThreadList';
export default RdsCompAiThreadList;
