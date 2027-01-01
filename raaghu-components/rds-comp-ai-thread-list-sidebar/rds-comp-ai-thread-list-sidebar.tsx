import { useId, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import MenuIcon from '@mui/icons-material/Menu';
import { useMediaQuery } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsDrawer from '../../raaghu-elements/rds-drawer/rds-drawer';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import { extendedBreakpointTokens } from '../../raaghu-react-themes/tokens/design-tokens';
import RdsCompAiThreadList, { type RdsCompAiThreadListProps } from '../rds-comp-ai-thread-list/rds-comp-ai-thread-list';
import './rds-comp-ai-thread-list-sidebar.scss';

type Slot = ReactNode | ((compact: boolean) => ReactNode);

export interface RdsCompAiThreadListSidebarLabels {
  sidebar: string;
  open: string;
  close: string;
}

export interface RdsCompAiThreadListSidebarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'onSelect'> {
  threadList: RdsCompAiThreadListProps;
  header?: Slot;
  footer?: Slot;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsible?: 'icons' | 'hidden';
  placement?: 'left' | 'right';
  variant?: 'sidebar' | 'floating' | 'inset';
  labels?: Partial<RdsCompAiThreadListSidebarLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiThreadListSidebarLabels = {
  sidebar: 'Chat history',
  open: 'Open sidebar',
  close: 'Close sidebar',
};

const SMALL_SCREEN_QUERY = `(max-width:${extendedBreakpointTokens['tablet-sm']})`;
const B = 'rds-comp-ai-thread-list-sidebar';

const RdsCompAiThreadListSidebar = ({
  threadList,
  header,
  footer,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  collapsible = 'icons',
  placement = 'left',
  variant = 'sidebar',
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiThreadListSidebarProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const small = useMediaQuery(SMALL_SCREEN_QUERY);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const panelId = useId();
  if (!small && drawerOpen) setDrawerOpen(false);
  const open = openProp ?? internalOpen;
  const expanded = small || open;
  const compact = !expanded && collapsible === 'icons';
  const hidden = !expanded && collapsible === 'hidden';

  const toggle = () => {
    if (small) {
      setDrawerOpen(false);
      return;
    }
    setInternalOpen(!open);
    onOpenChange?.(!open);
  };

  const closeDrawer = () => setDrawerOpen(false);
  const slot = (content: Slot) => (typeof content === 'function' ? content(compact) : content);
  const headerContent = !hidden && slot(header);
  const footerContent = !hidden && slot(footer);

  const panel = (
    <RdsBox
      component="nav"
      aria-label={labels.sidebar}
      className={clsx(`${B}__panel`, `${B}__panel--${variant}`, `${B}__panel--${placement}`, {
        [`${B}__panel--compact`]: compact,
        [`${B}__panel--hidden`]: hidden,
      })}
    >
      <RdsBox className={`${B}__head`}>
        {headerContent && <RdsBox className={`${B}__header`}>{headerContent}</RdsBox>}
        <RdsIconButton
          size="small"
          className={`${B}__toggle`}
          aria-label={expanded ? labels.close : labels.open}
          aria-expanded={expanded}
          aria-controls={expanded ? panelId : undefined}
          icon={small ? <CloseIcon /> : <MenuIcon />}
          onClick={toggle}
        />
      </RdsBox>
      {expanded && (
        <RdsBox id={panelId} className={`${B}__body`}>
          <RdsCompAiThreadList
            {...threadList}
            onSelect={(id) => {
              closeDrawer();
              threadList.onSelect(id);
            }}
            onCreate={
              threadList.onCreate &&
              (() => {
                closeDrawer();
                threadList.onCreate?.();
              })
            }
          />
        </RdsBox>
      )}
      {compact && threadList.onCreate && (
        <RdsIconButton
          size="small"
          aria-label={threadList.labels?.newThread ?? 'New chat'}
          icon={<AddIcon />}
          onClick={threadList.onCreate}
        />
      )}
      {footerContent && <RdsBox className={`${B}__footer`}>{footerContent}</RdsBox>}
    </RdsBox>
  );

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      {small ? (
        <>
          <RdsIconButton
            size="small"
            className={`${B}__trigger`}
            aria-label={labels.open}
            aria-expanded={drawerOpen}
            icon={<MenuIcon />}
            onClick={() => setDrawerOpen(true)}
          />
          <RdsDrawer
            anchor={placement}
            open={drawerOpen}
            onClose={closeDrawer}
            width="var(--rds-spacing-250)"
            slotProps={{ paper: { className: `${B} ${B}__drawer`, role: 'dialog', 'aria-label': labels.sidebar } }}
          >
            {panel}
          </RdsDrawer>
        </>
      ) : (
        panel
      )}
    </RdsBox>
  );
};

RdsCompAiThreadListSidebar.displayName = 'RdsCompAiThreadListSidebar';
export default RdsCompAiThreadListSidebar;
