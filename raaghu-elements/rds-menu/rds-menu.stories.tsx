import React, { type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChevronRight,
  CloudDownload,
  ContentCopy,
  ContentCut,
  ContentPaste,
  Delete,
  Description,
  Devices,
  Event,
  Folder,
  Group,
  KeyboardArrowDown,
  Logout,
  People,
  PersonAdd,
  Search,
  Security,
  Settings,
  SportsSoccer,
  Star,
  VideoLibrary,
  Weekend,
} from '@mui/icons-material';
import RdsMenu from './rds-menu';
import './rds-menu.stories.scss';
import RdsButton from '../rds-button/rds-button';
import RdsTooltip from '../rds-tooltip/rds-tooltip';
import RdsIconButton from '../rds-icon-button/rds-icon-button';
import RdsAvatar from '../rds-avatar/rds-avatar';
import RdsBox from '../rds-box/rds-box';
import RdsPaper from '../rds-paper/rds-paper';
import RdsStack from '../rds-stack/rds-stack';
import RdsTypography from '../rds-typography/rds-typography';
import RdsDivider from '../rds-divider/rds-divider';
import RdsChip from '../rds-chip/rds-chip';
import RdsCollapse from '../rds-collapse/rds-collapse';
import RdsTextField from '../rds-text-field/rds-text-field';

const meta: Meta = {
  title: 'Elements/Menu',
  component: RdsMenu,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: ['component', 'slots', 'slotProps'],
    },
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    open: { table: { disable: true } },
    size: {
      control: { type: 'select' },
      options: ['small', 'medium', 'large'],
      description: 'Size of the menu. Omit for the default density.',
      table: {
        defaultValue: { summary: 'undefined' },
      },
    },
  },
} satisfies Meta<typeof RdsMenu>;

export default meta;
type Story = StoryObj<typeof RdsMenu>;

const patternColorArgType = {
  control: { type: 'select' },
  options: ['default', 'primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'],
  description: 'Color theme for the pattern menubar (story-only)',
  table: { defaultValue: { summary: 'default' } },
} as const;


export const Default: Story = {
  args: {
    items: [
      { id: 1, label: 'Profile' },
      { id: 2, label: 'My account' },
      { id: 3, label: 'Logout' },
    ],
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    const items = (args.items || []).map(item => ({ ...item, onClick: handleClose }));

    return (
      <>
        <RdsButton changeLeftIcon="add"
          changeRightIcon="save"
          color="primary"
          layout="text-only"
          shape="rectangle"
          showLeftIcon
          size="medium"
          variant="outlined"
          textCase="uppercase" onClick={handleClick}
        >
          User
        </RdsButton>
        <RdsMenu
          {...{ ...args, items: undefined }}
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          items={items}
        />
      </>
    );
  },
};
Default.parameters = { controls: { include: ['size'] } };

export const WithIcon: Story = {
  parameters: { controls: { include: ['size'] } },
  args: {
    items: [
      { id: 1, label: 'Profile', icon: <RdsAvatar>M</RdsAvatar> },
      { id: 2, label: 'My account', icon: <RdsAvatar>M</RdsAvatar> },
      { id: 3, divider: true },
      { id: 4, label: 'Add another account', icon: <PersonAdd fontSize="small" /> },
      { id: 5, label: 'Settings', icon: <Settings fontSize="small" /> },
      { id: 6, label: 'Logout', icon: <Logout fontSize="small" /> },
    ],
    size: 'medium',
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const open = Boolean(anchorEl);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };
    const handleClose = () => {
      setAnchorEl(null);
    };

    const items = (args.items || []).map(item => ({
      ...item,
      onClick: handleClose,
    }));

    return (
      <>
        <RdsTooltip title="Account settings">
          <RdsIconButton
            onClick={handleClick}
            color="primary"
            size="medium"
          >
            <RdsAvatar>
              M
            </RdsAvatar>
          </RdsIconButton>

        </RdsTooltip>
        <RdsMenu
          anchorEl={anchorEl}
          open={open}
          onClose={handleClose}
          items={items}
          size={args.size}
        />
      </>
    );
  },
};

export const WithCustomColor: Story = {
  args: {
    size: 'medium',
    color: 'primary',
    items: [
      { id: 1, label: 'Primary', icon: <ContentCopy fontSize="small" /> },
      { id: 2, label: 'Success', icon: <ContentPaste fontSize="small" /> },
      { id: 3, label: 'Danger', icon: <Delete fontSize="small" /> },
    ],
  },
  argTypes: {
    color: {
      control: { type: 'select' },
      options: ['primary', 'success', 'error', 'info', 'warning'],
      description: 'Color theme for all menu items',
    },
  },
  parameters: { controls: { include: ['size', 'color'] } },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    const items = (args.items || []).map(item => ({ ...item, color: args.color, onClick: handleClose }));

    return (
      <>
        <RdsButton color="primary" layout="text-only" shape="rectangle" size="medium" variant="outlined" textCase="uppercase" onClick={handleClick}>Custom Color</RdsButton>
        <RdsMenu
          {...{ ...args, items: undefined }}
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          size={args.size || 'medium'}
          items={items}
        />
      </>
    );
  },
};

export const WithDisabled: Story = {
  parameters: { controls: { include: ['size'] } },
  args: {
    items: [
      { id: 1, label: 'Enabled Item' },
      { id: 2, label: 'Disabled Item', disabled: true },
      { id: 3, label: 'Another Enabled Item' },
    ],
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    const items = (args.items || []).map(item => ({ ...item, onClick: handleClose }));

    return (
      <>
        <RdsButton color="primary" layout="text-only" shape="rectangle" size="medium" variant="outlined" textCase="uppercase" onClick={handleClick}>With Disabled</RdsButton>
        <RdsMenu
          {...{ ...args, items: undefined }}
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          items={items}
          size={args.size}
        />
      </>
    );
  },
};

export const CustomizedMenu: Story = {
  parameters: { controls: { include: ['size'] } },
  args: {
    items: [
      { id: 1, header: 'Header 1' },
      { id: 2, label: 'Item 1', color: 'primary', icon: <ContentCut fontSize="small" />, shortcut: '⌘X' },
      { id: 3, label: 'Item 2', color: 'success', icon: <ContentCopy fontSize="small" />, shortcut: '⌘C' },
      { id: 4, divider: true },
      { id: 5, label: 'Item 3', color: 'error', disabled: true, icon: <Delete fontSize="small" /> },
      { id: 6, label: 'Item 4', color: 'info', icon: <ContentPaste fontSize="small" />, shortcut: '⌘V' },
      { id: 7, header: 'Header 2' },
      { id: 8, label: 'Item 5', color: 'warning', icon: <ContentCopy fontSize="small" /> },
    ],
    size: 'medium',
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const open = Boolean(anchorEl);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    const items = (args.items || []).map(item => ({
      ...item,
      onClick: handleClose,
    }));

    return (
      <div>
        <RdsButton
          id="demo-customized-button"
          aria-controls={open ? 'demo-customized-menu' : undefined}
          aria-haspopup="true"
          aria-expanded={open ? 'true' : undefined}
          onClick={handleClick}
          endIcon={<KeyboardArrowDown />}
          color="primary"
          layout="text-only"
          shape="rectangle"
          size="medium"
          variant="outlined"
          textCase="uppercase"
        >
          Options
        </RdsButton>
        <RdsMenu
          anchorEl={anchorEl}
          open={open}
          onClose={handleClose}
          items={items}
          size={args.size}
        />
      </div>
    );
  },
};


type MenuProps = React.ComponentProps<typeof RdsMenu>;

interface NavEntry {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface MegaColumn {
  id: string;
  title: string;
  items: { id: string; label: string }[];
}

interface MegaCategory extends NavEntry {
  columns: MegaColumn[];
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const megaCategory = (label: string, icon: React.ReactNode, columns: Record<string, string[]>): MegaCategory => ({
  id: slug(label),
  label,
  icon,
  columns: Object.entries(columns).map(([title, labels]) => ({
    id: slug(title),
    title,
    items: labels.map((itemLabel) => ({ id: slug(itemLabel), label: itemLabel })),
  })),
});

const megaCategories: MegaCategory[] = [
  megaCategory('Furniture', <Weekend fontSize="small" />, {
    'Living Room': ['Accessories', 'Armchair', 'Coffee Table', 'Couch', 'TV Stand'],
    Kitchen: ['Bar Stool', 'Chair', 'Table'],
    Bedroom: ['Bed', 'Chaise Lounge', 'Cupboard', 'Dresser', 'Wardrobe'],
    Office: ['Bookcase', 'Cabinet', 'Desk', 'Executive Chair'],
  }),
  megaCategory('Electronics', <Devices fontSize="small" />, {
    Computer: ['Monitor', 'Mouse', 'Notebook', 'Keyboard', 'Printer'],
    'Home Theater': ['Projector', 'Speakers', 'TVs'],
    Gaming: ['Consoles', 'Controllers', 'Headsets'],
  }),
  megaCategory('Sports', <SportsSoccer fontSize="small" />, {
    Football: ['Kicking Tee', 'Jerseys', 'Cleats'],
    Tennis: ['Rackets', 'Tennis Balls', 'Court Nets'],
    Indoor: ['Yoga Mat', 'Dumbbells', 'Jump Rope'],
  }),
];

const horizontalSections = [
  {
    id: 'videos',
    label: 'Videos',
    icon: <VideoLibrary fontSize="small" />,
    items: [
      { id: 'v-h1', header: 'Featured' },
      { id: 'v1', label: 'Video 1.1', icon: <VideoLibrary fontSize="small" /> },
      { id: 'v2', label: 'Video 1.2', icon: <VideoLibrary fontSize="small" /> },
      { id: 'v-d1', divider: true },
      { id: 'v-h2', header: 'Playlists' },
      { id: 'v3', label: 'Tutorials', icon: <Star fontSize="small" /> },
    ],
  },
  {
    id: 'users',
    label: 'Users',
    icon: <People fontSize="small" />,
    items: [
      { id: 'u1', label: 'All Users', icon: <Group fontSize="small" /> },
      { id: 'u2', label: 'Invite Member', icon: <PersonAdd fontSize="small" /> },
      { id: 'u3', label: 'Roles & Permissions', icon: <Security fontSize="small" /> },
    ],
  },
  {
    id: 'events',
    label: 'Events',
    icon: <Event fontSize="small" />,
    items: [
      { id: 'e1', label: 'Upcoming Events', icon: <Event fontSize="small" /> },
      { id: 'e2', label: 'Past Webinars', icon: <VideoLibrary fontSize="small" /> },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: <Settings fontSize="small" />,
    items: [
      { id: 's1', label: 'Workspace Settings', icon: <Settings fontSize="small" /> },
      { id: 's2', label: 'Security', icon: <Security fontSize="small" /> },
    ],
  },
];

const colorOf = (args: unknown) => (args as { color?: string }).color;

const barClassName = (color?: string, modifier?: string) =>
  [
    'rds-menu-mega__bar',
    modifier && `rds-menu-mega__bar--${modifier}`,
    color && color !== 'default' && `rds-menu-mega__bar--${color}`,
  ]
    .filter(Boolean)
    .join(' ');

const useMenuBar = (anchorToBar = false) => {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [activeId, setActiveId] = React.useState<string | null>(null);

  const open = (id: string) => (event: React.MouseEvent<HTMLButtonElement>) => {
    const trigger = event.currentTarget;
    setAnchorEl(anchorToBar ? (trigger.closest<HTMLElement>('[role="menubar"]') ?? trigger) : trigger);
    setActiveId(id);
  };

  const close = () => {
    setAnchorEl(null);
    setActiveId(null);
  };

  React.useEffect(() => {
    const id = window.setTimeout(() => {
      if (new URLSearchParams(window.location.search).get('viewMode') !== 'story') return;
      rootRef.current?.querySelector<HTMLButtonElement>('button[aria-haspopup]')?.click();
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  return { rootRef, anchorEl, activeId, open, close };
};

const MenuBarNav = ({
  entries,
  activeId,
  onOpen,
  size,
  vertical = false,
}: {
  entries: NavEntry[];
  activeId: string | null;
  onOpen: (id: string) => (event: React.MouseEvent<HTMLButtonElement>) => void;
  size: MenuProps['size'];
  vertical?: boolean;
}) => (
  <RdsBox component="ul" className={vertical ? 'rds-menu-mega__nav rds-menu-mega__nav--vertical' : 'rds-menu-mega__nav'}>
    {entries.map((entry) => {
      const isActive = activeId === entry.id;
      return (
        <li key={entry.id} role="none">
          <RdsButton
            variant="transparent"
            size={size}
            textCase="unset"
            startIcon={entry.icon}
            endIcon={vertical ? <ChevronRight fontSize="small" /> : <KeyboardArrowDown fontSize="small" />}
            onClick={onOpen(entry.id)}
            aria-haspopup="true"
            aria-expanded={isActive}
            className={[
              'rds-menu-mega__trigger',
              vertical && 'rds-menu-mega__trigger--vertical',
              isActive && 'rds-menu-mega__trigger--active',
            ]
              .filter(Boolean)
              .join(' ')}
            sx={
              vertical
                ? { justifyContent: 'flex-start', alignItems: 'center', '& .MuiButton-endIcon': { marginInlineStart: 'auto' } }
                : undefined
            }
          >
            {entry.label}
          </RdsButton>
        </li>
      );
    })}
  </RdsBox>
);

const dropdownPlacement = {
  below: {
    anchorOrigin: { vertical: 'bottom', horizontal: 'left' },
    transformOrigin: { vertical: 'top', horizontal: 'left' },
  },
  side: {
    anchorOrigin: { vertical: 'top', horizontal: 'right' },
    transformOrigin: { vertical: 'top', horizontal: 'left' },
  },
} as const;

const MegaPanel = ({
  placement,
  children,
  ...props
}: Pick<MenuProps, 'anchorEl' | 'open' | 'onClose' | 'size' | 'children'> & { placement: 'below' | 'side' }) => {
  const { anchorEl } = props;
  const sideOffset =
    placement === 'side' && anchorEl instanceof HTMLElement ? Math.round(anchorEl.getBoundingClientRect().right) : undefined;

  return (
    <RdsMenu
      {...props}
      {...dropdownPlacement[placement]}
      className="rds-menu-mega__panel-menu"
      slotProps={{
        paper: {
          className: `rds-menu-mega__panel rds-menu-mega__panel--${placement}`,
          style: sideOffset === undefined ? undefined : ({ '--rds-menu-mega-side-offset': `${sideOffset}px` } as CSSProperties),
        },
      }}
    >
      {children}
    </RdsMenu>
  );
};

const MegaColumns = ({
  category,
  columns = category.columns,
  filter = '',
  selected,
  onPick,
  children,
  ...boxProps
}: {
  category: MegaCategory;
  columns?: MegaColumn[];
  filter?: string;
  selected: string;
  onPick: (path: string) => void;
  children?: React.ReactNode;
} & Omit<React.ComponentProps<typeof RdsBox>, 'children'>) => (
  <RdsBox {...boxProps} className="rds-menu-mega__columns">
    {columns.map((column) => (
      <RdsBox key={column.id} className="rds-menu-mega__column">
        <RdsTypography variant="caption" className="rds-menu-mega__column-title">
          {column.title}
        </RdsTypography>
        <RdsDivider />
        {column.items
          .filter((item) => item.label.toLowerCase().includes(filter.toLowerCase()))
          .map((item) => {
            const path = `${category.label} > ${column.title} > ${item.label}`;
            return (
              <button
                key={item.id}
                type="button"
                className={`rds-menu-mega__column-item ${selected === path ? 'rds-menu-mega__column-item--selected' : ''}`}
                onClick={() => onPick(path)}
              >
                <span className="rds-menu-mega__column-item-label">{item.label}</span>
              </button>
            );
          })}
      </RdsBox>
    ))}
    {children}
  </RdsBox>
);

const patternStory = {
  args: { color: 'default' },
  argTypes: { color: patternColorArgType },
  parameters: { controls: { include: ['size', 'color'] } },
} satisfies Story;

export const HorizontalMenu: Story = {
  ...patternStory,
  render: (args) => {
    const size = args.size || 'medium';
    const { rootRef, anchorEl, activeId, open, close } = useMenuBar();
    const [, setSelectedItem] = React.useState<string>('Videos > Video 1.1');
    const section = horizontalSections.find((s) => s.id === activeId);

    return (
      <RdsBox ref={rootRef} className="rds-menu-mega">
        <RdsPaper className={barClassName(colorOf(args))} elevation={0} role="menubar" aria-label="Horizontal navigation menu">
          <MenuBarNav entries={horizontalSections} activeId={activeId} onOpen={open} size={size} />
        </RdsPaper>

        <RdsMenu
          anchorEl={anchorEl}
          open={Boolean(anchorEl && section)}
          onClose={close}
          size={size}
          {...dropdownPlacement.below}
          slotProps={{ paper: { className: 'rds-menu-mega__panel--below' } }}
          items={(section?.items || []).map((item) => ({
            ...item,
            onClick: item.label
              ? () => {
                  setSelectedItem(`${section?.label} > ${item.label}`);
                  close();
                }
              : undefined,
          }))}
        />
      </RdsBox>
    );
  },
};

const useIsNarrow = () => {
  const [isNarrow, setIsNarrow] = React.useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  React.useEffect(() => {
    const handleResize = () => setIsNarrow(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return isNarrow;
};

/**
 * Vertical menu. On wider screens a category's options open in a floating panel beside the
 * sidebar. On mobile it becomes an accordion: the options open directly below the category
 * and the other category headers stay visible (above and below). Only one category is open at a time.
 */
export const VerticalMenu: Story = {
  ...patternStory,
  render: (args) => {
    const size = args.size || 'medium';
    const isNarrow = useIsNarrow();
    const { rootRef, anchorEl, activeId, open, close } = useMenuBar(true);
    const [openIds, setOpenIds] = React.useState<string[]>([megaCategories[0].id]);
    const toggleAccordion = (id: string) => setOpenIds((current) => (current.includes(id) ? [] : [id]));
    const [selected, setSelected] = React.useState('Furniture > Living Room > Armchair');
    const category = megaCategories.find((c) => c.id === activeId);

    return (
      <RdsBox ref={rootRef} className="rds-menu-mega rds-menu-mega__vertical-layout">
        <RdsPaper
          className={barClassName(colorOf(args), 'vertical')}
          elevation={0}
          role={isNarrow ? 'navigation' : 'menubar'}
          aria-orientation={isNarrow ? undefined : 'vertical'}
          aria-label="Vertical mega menu"
        >
          {isNarrow ? (
            <RdsBox component="ul" className="rds-menu-mega__nav rds-menu-mega__nav--vertical">
              {megaCategories.map((entry) => {
                const isActive = openIds.includes(entry.id);
                const panelId = `rds-menu-mega-panel-${entry.id}`;
                return (
                  <li key={entry.id}>
                    <RdsButton
                      variant="transparent"
                      size={size}
                      textCase="unset"
                      startIcon={entry.icon}
                      endIcon={<KeyboardArrowDown fontSize="small" />}
                      onClick={() => toggleAccordion(entry.id)}
                      aria-expanded={isActive}
                      aria-controls={panelId}
                      className={['rds-menu-mega__trigger', 'rds-menu-mega__trigger--vertical', isActive && 'rds-menu-mega__trigger--active']
                        .filter(Boolean)
                        .join(' ')}
                      sx={{ justifyContent: 'flex-start', alignItems: 'center', '& .MuiButton-endIcon': { marginInlineStart: 'auto' } }}
                    >
                      {entry.label}
                    </RdsButton>
                    <RdsCollapse hideToggle in={isActive} id={panelId}>
                      <RdsBox className="rds-menu-mega__accordion-panel">
                        <MegaColumns
                          category={entry}
                          selected={selected}
                          onPick={(path) => {
                            setSelected(path);
                            setOpenIds((current) => current.filter((openId) => openId !== entry.id));
                          }}
                        />
                      </RdsBox>
                    </RdsCollapse>
                  </li>
                );
              })}
            </RdsBox>
          ) : (
            <MenuBarNav entries={megaCategories} activeId={activeId} onOpen={open} size={size} vertical />
          )}
        </RdsPaper>

        {!isNarrow && (
          <MegaPanel placement="side" anchorEl={anchorEl} open={Boolean(anchorEl && category)} onClose={close} size={size}>
            {category && (
              <MegaColumns
                category={category}
                selected={selected}
                onPick={(path) => {
                  setSelected(path);
                  close();
                }}
              />
            )}
          </MegaPanel>
        )}
      </RdsBox>
    );
  },
};

export const MegaMenuMultipleColumns: Story = {
  ...patternStory,
  render: (args) => {
    const size = args.size || 'medium';
    const { rootRef, anchorEl, activeId, open, close } = useMenuBar();
    const [selected, setSelected] = React.useState('Electronics > Computer > Notebook');
    const category = megaCategories.find((c) => c.id === activeId);

    return (
      <RdsBox ref={rootRef} className="rds-menu-mega">
        <RdsPaper className={barClassName(colorOf(args))} elevation={0} role="menubar" aria-label="Multi-column mega menu">
          <MenuBarNav entries={megaCategories} activeId={activeId} onOpen={open} size={size} />
        </RdsPaper>

        <MegaPanel placement="below" anchorEl={anchorEl} open={Boolean(anchorEl && category)} onClose={close} size={size}>
          {category && (
            <MegaColumns
              category={category}
              selected={selected}
              onPick={(path) => {
                setSelected(path);
                close();
              }}
            />
          )}
        </MegaPanel>
      </RdsBox>
    );
  },
};

export const NestedSubmenus: Story = {
  ...patternStory,
  render: (args) => {
    const size = args.size || 'medium';
    const { rootRef } = useMenuBar();
    const [rootAnchorEl, setRootAnchorEl] = React.useState<null | HTMLElement>(null);
    const [exportAnchorEl, setExportAnchorEl] = React.useState<null | HTMLElement>(null);
    const [moreAnchorEl, setMoreAnchorEl] = React.useState<null | HTMLElement>(null);
    const [, setSelectedAction] = React.useState<string>('File > Export > PDF');
    const [isNarrow, setIsNarrow] = React.useState<boolean>(
      typeof window !== 'undefined' ? window.innerWidth < 768 : false,
    );

    React.useEffect(() => {
      const handleResize = () => setIsNarrow(window.innerWidth < 768);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, []);

    const submenuProps = {
      size,
      marginThreshold: 0,
      className: 'rds-menu-nested',
      ...(isNarrow ? dropdownPlacement.below : dropdownPlacement.side),
      slotProps: {
        paper: { className: isNarrow ? 'rds-menu-nested__paper' : 'rds-menu-nested__paper rds-menu-nested__paper--offset' },
        list: { sx: { minWidth: 'var(--rds-menu-submenu-min-width)' } },
      },
    };

    const closeAll = () => {
      setMoreAnchorEl(null);
      setExportAnchorEl(null);
      setRootAnchorEl(null);
    };

    const handleSelect = (path: string) => () => {
      setSelectedAction(path);
      closeAll();
    };

    return (
      <RdsBox ref={rootRef} className="rds-menu-mega">
        <RdsPaper className={barClassName(colorOf(args))} elevation={0}>
          <RdsButton
            variant="outlined"
            color="primary"
            size={size}
            startIcon={<Folder fontSize="small" />}
            endIcon={<KeyboardArrowDown fontSize="small" />}
            onClick={(event) => setRootAnchorEl(event.currentTarget)}
            aria-haspopup="true"
            aria-expanded={Boolean(rootAnchorEl)}
          >
            File
          </RdsButton>
        </RdsPaper>

        <RdsMenu
          className="rds-menu-nested"
          anchorEl={rootAnchorEl}
          open={Boolean(rootAnchorEl)}
          onClose={closeAll}
          size={size}
          marginThreshold={0}
          {...dropdownPlacement.below}
          slotProps={{ paper: { className: 'rds-menu-nested__paper rds-menu-mega__panel--below' } }}
          items={[
            { id: 'new', label: 'New Document', icon: <Description fontSize="small" />, shortcut: 'Ctrl+N', onClick: handleSelect('File > New Document') },
            { id: 'copy', label: 'Duplicate', icon: <ContentCopy fontSize="small" />, shortcut: 'Ctrl+D', onClick: handleSelect('File > Duplicate') },
            { id: 'sep-1', divider: true },
            {
              id: 'export',
              label: 'Export',
              icon: <CloudDownload fontSize="small" />,
              shortcut: <ChevronRight fontSize="small" />,
              onClick: (event) => setExportAnchorEl(event.currentTarget),
            },
          ]}
        />

        <RdsMenu
          {...submenuProps}
          anchorEl={exportAnchorEl}
          open={Boolean(exportAnchorEl)}
          onClose={() => {
            setMoreAnchorEl(null);
            setExportAnchorEl(null);
          }}
          items={[
            { id: 'pdf', label: 'PDF Document', onClick: handleSelect('File > Export > PDF Document') },
            { id: 'word', label: 'Word (.docx)', onClick: handleSelect('File > Export > Word (.docx)') },
            { id: 'sep-2', divider: true },
            {
              id: 'more',
              label: 'More Formats',
              shortcut: <ChevronRight fontSize="small" />,
              onClick: (event) => setMoreAnchorEl(event.currentTarget),
            },
          ]}
        />

        <RdsMenu
          {...submenuProps}
          anchorEl={moreAnchorEl}
          open={Boolean(moreAnchorEl)}
          onClose={() => setMoreAnchorEl(null)}
          items={['EPUB', 'Markdown (.md)', 'LaTeX (.tex)'].map((label) => ({
            id: slug(label),
            label,
            onClick: handleSelect(`File > Export > More Formats > ${label}`),
          }))}
        />
      </RdsBox>
    );
  },
};

export const CustomTemplates: Story = {
  ...patternStory,
  render: (args) => {
    const size = args.size || 'medium';
    const { rootRef, anchorEl, activeId, open, close } = useMenuBar();
    const [searchTerm, setSearchTerm] = React.useState('');
    const [selected, setSelected] = React.useState('Furniture > Living Room > Couch');
    const category = megaCategories.find((c) => c.id === activeId);

    const select = (path: string) => {
      setSelected(path);
      close();
    };

    return (
      <RdsBox ref={rootRef} className="rds-menu-mega">
        <RdsPaper className={barClassName(colorOf(args))} elevation={0} role="menubar" aria-label="Custom template mega menu">
          <RdsBox className="rds-menu-mega__slot">
            <RdsAvatar size="small">R</RdsAvatar>
            <RdsTypography variant="subtitle1" fontWeight={600}>
              Raaghu Store
            </RdsTypography>
          </RdsBox>

          <MenuBarNav entries={megaCategories} activeId={activeId} onOpen={open} size={size} />

          <RdsBox className="rds-menu-mega__slot">
            <RdsTextField
              size="small"
              placeholder="Search menu..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="rds-menu-mega__search"
              slotProps={{ input: { startAdornment: <Search fontSize="small" /> } }}
            />
            <RdsTooltip title="Account">
              <RdsIconButton size="small" color="primary" aria-label="User profile">
                <RdsAvatar size="small">JD</RdsAvatar>
              </RdsIconButton>
            </RdsTooltip>
          </RdsBox>
        </RdsPaper>

        <MegaPanel placement="below" anchorEl={anchorEl} open={Boolean(anchorEl && category)} onClose={close} size={size}>
          {category && (
            <MegaColumns
              category={category}
              columns={category.columns.slice(0, 2)}
              filter={searchTerm}
              selected={selected}
              onPick={select}
            >
              <RdsBox className="rds-menu-mega__promo">
                <RdsStack spacing={1}>
                  <RdsChip label="Featured" size="small" color="primary" variant="outlined" className="rds-menu-mega__promo-badge" />
                  <RdsTypography variant="subtitle2">Seasonal Collection</RdsTypography>
                  <RdsTypography variant="body2" color="text.secondary">
                    Explore curated {category.label.toLowerCase()} picks with up to 25% off.
                  </RdsTypography>
                </RdsStack>
                <RdsButton variant="filled" color="primary" size="small" onClick={() => select(`${category.label} > Seasonal Collection`)}>
                  Explore Now
                </RdsButton>
              </RdsBox>
            </MegaColumns>
          )}
        </MegaPanel>
      </RdsBox>
    );
  },
};
