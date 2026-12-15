import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChevronRight,
  CloudDownload,
  ContentCopy,
  Description,
  Devices,
  Event,
  Folder,
  Group,
  KeyboardArrowDown,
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
import RdsTextField from '../rds-text-field/rds-text-field';

/**
 * Composed page-pattern demos built with RdsMenu (menubar / mega / nested).
 * Element-level stories live under Elements/Menu.
 */
const meta: Meta = {
  title: 'Elements/Menu/Patterns',
  component: RdsMenu,
  parameters: {
    status: { type: 'stable' },
    layout: 'padded',
    controls: {
      exclude: ['component', 'slots', 'slotProps'],
    },
  },
  tags: ['stable'],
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
    color: {
      control: { type: 'select' },
      options: ['default', 'primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'],
      description: 'Color theme for the pattern menubar (story-only)',
      table: {
        defaultValue: { summary: 'default' },
      },
    },
  },
} satisfies Meta<typeof RdsMenu>;

export default meta;
type Story = StoryObj<typeof RdsMenu>;

interface MegaMenuLinkItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  badge?: string;
}

interface MegaMenuColumn {
  id: string;
  title: string;
  items: MegaMenuLinkItem[];
}

interface MegaMenuCategory {
  id: string;
  label: string;
  icon: React.ReactNode;
  disabled?: boolean;
  columns: MegaMenuColumn[];
}

const primeMegaMenuCategories: MegaMenuCategory[] = [
  {
    id: 'furniture',
    label: 'Furniture',
    icon: <Weekend fontSize="small" />,
    columns: [
      {
        id: 'living-room',
        title: 'Living Room',
        items: [
          { id: 'accessories', label: 'Accessories' },
          { id: 'armchair', label: 'Armchair' },
          { id: 'coffee-table', label: 'Coffee Table' },
          { id: 'couch', label: 'Couch' },
          { id: 'tv-stand', label: 'TV Stand' },
        ],
      },
      {
        id: 'kitchen',
        title: 'Kitchen',
        items: [
          { id: 'bar-stool', label: 'Bar Stool' },
          { id: 'chair', label: 'Chair' },
          { id: 'table', label: 'Table' },
        ],
      },
      {
        id: 'bedroom',
        title: 'Bedroom',
        items: [
          { id: 'bed', label: 'Bed' },
          { id: 'chaise-lounge', label: 'Chaise Lounge' },
          { id: 'cupboard', label: 'Cupboard' },
          { id: 'dresser', label: 'Dresser' },
          { id: 'wardrobe', label: 'Wardrobe' },
        ],
      },
      {
        id: 'office',
        title: 'Office',
        items: [
          { id: 'bookcase', label: 'Bookcase' },
          { id: 'cabinet', label: 'Cabinet' },
          { id: 'desk', label: 'Desk' },
          { id: 'office-chair', label: 'Executive Chair' },
        ],
      },
    ],
  },
  {
    id: 'electronics',
    label: 'Electronics',
    icon: <Devices fontSize="small" />,
    columns: [
      {
        id: 'computer',
        title: 'Computer',
        items: [
          { id: 'monitor', label: 'Monitor' },
          { id: 'mouse', label: 'Mouse' },
          { id: 'notebook', label: 'Notebook' },
          { id: 'keyboard', label: 'Keyboard' },
          { id: 'printer', label: 'Printer' },
        ],
      },
      {
        id: 'home-theater',
        title: 'Home Theater',
        items: [
          { id: 'projector', label: 'Projector' },
          { id: 'speakers', label: 'Speakers' },
          { id: 'tvs', label: 'TVs' },
        ],
      },
      {
        id: 'gaming',
        title: 'Gaming',
        items: [
          { id: 'consoles', label: 'Consoles' },
          { id: 'controllers', label: 'Controllers' },
          { id: 'headsets', label: 'Headsets' },
        ],
      },
    ],
  },
  {
    id: 'sports',
    label: 'Sports',
    icon: <SportsSoccer fontSize="small" />,
    columns: [
      {
        id: 'football',
        title: 'Football',
        items: [
          { id: 'kicking-tee', label: 'Kicking Tee' },
          { id: 'jerseys', label: 'Jerseys' },
          { id: 'cleats', label: 'Cleats' },
        ],
      },
      {
        id: 'tennis',
        title: 'Tennis',
        items: [
          { id: 'rackets', label: 'Rackets' },
          { id: 'balls', label: 'Tennis Balls' },
          { id: 'nets', label: 'Court Nets' },
        ],
      },
      {
        id: 'indoor',
        title: 'Indoor',
        items: [
          { id: 'yoga-mat', label: 'Yoga Mat' },
          { id: 'dumbbells', label: 'Dumbbells' },
          { id: 'jump-rope', label: 'Jump Rope' },
        ],
      },
    ],
  },
];

const getBarColorClass = (color?: string) =>
  color && color !== 'default' ? `rds-menu-mega__bar--${color}` : '';

const megaPanelSlotProps = {
  paper: { className: 'rds-menu-mega__panel' },
};

export const HorizontalMenu: Story = {
  args: { color: 'default' },
  parameters: { controls: { include: ['size', 'color'] } },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const [activeCategory, setActiveCategory] = React.useState<string | null>(null);
    const [, setSelectedItem] = React.useState<string>('Videos > Video 1.1');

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

    const currentSection = horizontalSections.find((section) => section.id === activeCategory);

    const handleOpen = (categoryId: string) => (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
      setActiveCategory(categoryId);
    };

    const handleClose = () => {
      setAnchorEl(null);
      setActiveCategory(null);
    };

    return (
      <RdsBox className="rds-menu-mega">
        <RdsPaper className={`rds-menu-mega__bar ${getBarColorClass((args as { color?: string }).color)}`.trim()} elevation={0} role="menubar" aria-label="Horizontal navigation menu">
          <RdsBox component="ul" className="rds-menu-mega__nav">
            {horizontalSections.map((section) => {
              const isActive = activeCategory === section.id;
              return (
                <li key={section.id} role="none">
                  <RdsButton
                    variant="transparent"
                    size={args.size || 'medium'}
                    textCase="unset"
                    startIcon={section.icon}
                    endIcon={<KeyboardArrowDown fontSize="small" />}
                    onClick={handleOpen(section.id)}
                    aria-haspopup="true"
                    aria-expanded={isActive}
                    className={`rds-menu-mega__trigger ${isActive ? 'rds-menu-mega__trigger--active' : ''}`}
                  >
                    {section.label}
                  </RdsButton>
                </li>
              );
            })}
          </RdsBox>
        </RdsPaper>

        <RdsMenu
          anchorEl={anchorEl}
          open={Boolean(anchorEl && currentSection)}
          onClose={handleClose}
          size={args.size || 'medium'}
          items={(currentSection?.items || []).map((item) => ({
            ...item,
            onClick: item.label
              ? () => {
                  setSelectedItem(`${currentSection?.label} > ${item.label}`);
                  handleClose();
                }
              : undefined,
          }))}
        />
      </RdsBox>
    );
  },
};

export const VerticalMenu: Story = {
  args: { color: 'default' },
  parameters: { controls: { include: ['size', 'color'] } },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const [activeCategory, setActiveCategory] = React.useState<string | null>(null);
    const [selectedItem, setSelectedItem] = React.useState<string>('Furniture > Living Room > Armchair');

    const currentCategory = primeMegaMenuCategories.find((cat) => cat.id === activeCategory);

    const handleOpen = (categoryId: string) => (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
      setActiveCategory(categoryId);
    };

    const handleClose = () => {
      setAnchorEl(null);
      setActiveCategory(null);
    };

    return (
      <RdsBox className="rds-menu-mega rds-menu-mega__vertical-layout">
        <RdsPaper
          className={`rds-menu-mega__bar rds-menu-mega__bar--vertical ${getBarColorClass((args as { color?: string }).color)}`.trim()}
          elevation={0}
          role="menubar"
          aria-orientation="vertical"
          aria-label="Vertical mega menu"
        >
          <RdsBox component="ul" className="rds-menu-mega__nav rds-menu-mega__nav--vertical">
            {primeMegaMenuCategories.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <li key={category.id} role="none">
                  <RdsButton
                    variant="transparent"
                    size={args.size || 'medium'}
                    textCase="unset"
                    startIcon={category.icon}
                    endIcon={<ChevronRight fontSize="small" />}
                    onClick={handleOpen(category.id)}
                    aria-haspopup="true"
                    aria-expanded={isActive}
                    className={`rds-menu-mega__trigger rds-menu-mega__trigger--vertical ${
                      isActive ? 'rds-menu-mega__trigger--active' : ''
                    }`}
                    sx={{
                      justifyContent: 'flex-start',
                      alignItems: 'center',
                      '& .MuiButton-endIcon': { marginInlineStart: 'auto' },
                    }}
                  >
                    {category.label}
                  </RdsButton>
                </li>
              );
            })}
          </RdsBox>
        </RdsPaper>

        <RdsMenu
          anchorEl={anchorEl}
          open={Boolean(anchorEl && currentCategory)}
          onClose={handleClose}
          size={args.size || 'medium'}
          className="rds-menu-mega__panel-menu"
          slotProps={megaPanelSlotProps}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        >
          <RdsBox className="rds-menu-mega__columns">
            {currentCategory?.columns.map((column) => (
              <RdsBox key={column.id} className="rds-menu-mega__column">
                <RdsTypography variant="caption" className="rds-menu-mega__column-title">
                  {column.title}
                </RdsTypography>
                <RdsDivider />
                {column.items.map((item) => {
                  const fullPath = `${currentCategory.label} > ${column.title} > ${item.label}`;
                  const isSelected = selectedItem === fullPath;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`rds-menu-mega__column-item ${
                        isSelected ? 'rds-menu-mega__column-item--selected' : ''
                      }`}
                      onClick={() => {
                        setSelectedItem(fullPath);
                        handleClose();
                      }}
                    >
                      <span className="rds-menu-mega__column-item-label">{item.label}</span>
                    </button>
                  );
                })}
              </RdsBox>
            ))}
          </RdsBox>
        </RdsMenu>
      </RdsBox>
    );
  },
};

export const MegaMenuMultipleColumns: Story = {
  args: { color: 'default' },
  parameters: { controls: { include: ['size', 'color'] } },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const [activeCategory, setActiveCategory] = React.useState<string | null>(null);
    const [selectedItem, setSelectedItem] = React.useState<string>('Electronics > Computer > Notebook');

    const currentCategory = primeMegaMenuCategories.find((cat) => cat.id === activeCategory);

    const handleOpen = (categoryId: string) => (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
      setActiveCategory(categoryId);
    };

    const handleClose = () => {
      setAnchorEl(null);
      setActiveCategory(null);
    };

    return (
      <RdsBox className="rds-menu-mega">
        <RdsPaper className={`rds-menu-mega__bar ${getBarColorClass((args as { color?: string }).color)}`.trim()} elevation={0} role="menubar" aria-label="Multi-column mega menu">
          <RdsBox component="ul" className="rds-menu-mega__nav">
            {primeMegaMenuCategories.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <li key={category.id} role="none">
                  <RdsButton
                    variant="transparent"
                    size={args.size || 'medium'}
                    textCase="unset"
                    startIcon={category.icon}
                    endIcon={<KeyboardArrowDown fontSize="small" />}
                    onClick={handleOpen(category.id)}
                    aria-haspopup="true"
                    aria-expanded={isActive}
                    className={`rds-menu-mega__trigger ${isActive ? 'rds-menu-mega__trigger--active' : ''}`}
                  >
                    {category.label}
                  </RdsButton>
                </li>
              );
            })}
          </RdsBox>
        </RdsPaper>

        <RdsMenu
          anchorEl={anchorEl}
          open={Boolean(anchorEl && currentCategory)}
          onClose={handleClose}
          size={args.size || 'medium'}
          className="rds-menu-mega__panel-menu"
          slotProps={megaPanelSlotProps}
        >
          <RdsBox className="rds-menu-mega__columns">
            {currentCategory?.columns.map((column) => (
              <RdsBox key={column.id} className="rds-menu-mega__column">
                <RdsTypography variant="caption" className="rds-menu-mega__column-title">
                  {column.title}
                </RdsTypography>
                <RdsDivider />
                {column.items.map((item) => {
                  const fullPath = `${currentCategory.label} > ${column.title} > ${item.label}`;
                  const isSelected = selectedItem === fullPath;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`rds-menu-mega__column-item ${
                        isSelected ? 'rds-menu-mega__column-item--selected' : ''
                      }`}
                      onClick={() => {
                        setSelectedItem(fullPath);
                        handleClose();
                      }}
                    >
                      <span className="rds-menu-mega__column-item-label">{item.label}</span>
                    </button>
                  );
                })}
              </RdsBox>
            ))}
          </RdsBox>
        </RdsMenu>
      </RdsBox>
    );
  },
};

export const NestedSubmenus: Story = {
  args: { color: 'default' },
  parameters: { controls: { include: ['size', 'color'] } },
  render: (args) => {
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

    const submenuAnchorOrigin = isNarrow
      ? ({ vertical: 'bottom', horizontal: 'left' } as const)
      : ({ vertical: 'top', horizontal: 'right' } as const);
    const submenuTransformOrigin = { vertical: 'top', horizontal: 'left' } as const;
    const submenuPaperClassName = isNarrow
      ? 'rds-menu-nested__paper'
      : 'rds-menu-nested__paper rds-menu-nested__paper--offset';

    const closeAll = () => {
      setMoreAnchorEl(null);
      setExportAnchorEl(null);
      setRootAnchorEl(null);
    };

    const handleSelect = (path: string) => {
      setSelectedAction(path);
      closeAll();
    };

    return (
      <RdsBox className="rds-menu-mega">
        <RdsPaper className={`rds-menu-mega__bar ${getBarColorClass((args as { color?: string }).color)}`.trim()} elevation={0}>
          <RdsButton
            variant="outlined"
            color="primary"
            size={args.size || 'medium'}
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
          size={args.size || 'medium'}
          marginThreshold={0}
          slotProps={{ paper: { className: 'rds-menu-nested__paper' } }}
          items={[
            {
              id: 'new',
              label: 'New Document',
              icon: <Description fontSize="small" />,
              shortcut: 'Ctrl+N',
              onClick: () => handleSelect('File > New Document'),
            },
            {
              id: 'copy',
              label: 'Duplicate',
              icon: <ContentCopy fontSize="small" />,
              shortcut: 'Ctrl+D',
              onClick: () => handleSelect('File > Duplicate'),
            },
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
          className="rds-menu-nested"
          anchorEl={exportAnchorEl}
          open={Boolean(exportAnchorEl)}
          onClose={() => {
            setMoreAnchorEl(null);
            setExportAnchorEl(null);
          }}
          size={args.size || 'medium'}
          marginThreshold={0}
          anchorOrigin={submenuAnchorOrigin}
          transformOrigin={submenuTransformOrigin}
          slotProps={{
            paper: { className: submenuPaperClassName },
            list: { sx: { minWidth: 165 } },
          }}
          items={[
            {
              id: 'pdf',
              label: 'PDF Document',
              onClick: () => handleSelect('File > Export > PDF Document'),
            },
            {
              id: 'word',
              label: 'Word (.docx)',
              onClick: () => handleSelect('File > Export > Word (.docx)'),
            },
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
          className="rds-menu-nested"
          anchorEl={moreAnchorEl}
          open={Boolean(moreAnchorEl)}
          onClose={() => setMoreAnchorEl(null)}
          size={args.size || 'medium'}
          marginThreshold={0}
          anchorOrigin={submenuAnchorOrigin}
          transformOrigin={submenuTransformOrigin}
          slotProps={{
            paper: { className: submenuPaperClassName },
            list: { sx: { minWidth: 165 } },
          }}
          items={[
            { id: 'epub', label: 'EPUB', onClick: () => handleSelect('File > Export > More Formats > EPUB') },
            { id: 'markdown', label: 'Markdown (.md)', onClick: () => handleSelect('File > Export > More Formats > Markdown (.md)') },
            { id: 'latex', label: 'LaTeX (.tex)', onClick: () => handleSelect('File > Export > More Formats > LaTeX (.tex)') },
          ]}
        />
      </RdsBox>
    );
  },
};

export const CustomTemplates: Story = {
  args: { color: 'default' },
  parameters: { controls: { include: ['size', 'color'] } },
  render: (args) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const [activeCategory, setActiveCategory] = React.useState<string | null>(null);
    const [searchTerm, setSearchTerm] = React.useState<string>('');
    const [selectedItem, setSelectedItem] = React.useState<string>('Furniture > Living Room > Couch');

    const currentCategory = primeMegaMenuCategories.find((cat) => cat.id === activeCategory);

    const handleClose = () => {
      setAnchorEl(null);
      setActiveCategory(null);
    };

    return (
      <RdsBox className="rds-menu-mega">
        <RdsPaper className={`rds-menu-mega__bar ${getBarColorClass((args as { color?: string }).color)}`.trim()} elevation={0} role="menubar" aria-label="Custom template mega menu">
          <RdsBox className="rds-menu-mega__slot">
            <RdsAvatar size="small">R</RdsAvatar>
            <RdsTypography variant="subtitle1" fontWeight={600}>
              Raaghu Store
            </RdsTypography>
          </RdsBox>

          <RdsBox component="ul" className="rds-menu-mega__nav">
            {primeMegaMenuCategories.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <li key={category.id} role="none">
                  <RdsButton
                    variant="transparent"
                    size={args.size || 'medium'}
                    textCase="unset"
                    startIcon={category.icon}
                    endIcon={<KeyboardArrowDown fontSize="small" />}
                    onClick={(event) => {
                      setAnchorEl(event.currentTarget);
                      setActiveCategory(category.id);
                    }}
                    className={`rds-menu-mega__trigger ${isActive ? 'rds-menu-mega__trigger--active' : ''}`}
                  >
                    {category.label}
                  </RdsButton>
                </li>
              );
            })}
          </RdsBox>

          <RdsBox className="rds-menu-mega__slot">
            <RdsTextField
              size="small"
              placeholder="Search menu..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="rds-menu-mega__search"
              slotProps={{
                input: {
                  startAdornment: <Search fontSize="small" />,
                },
              }}
            />
            <RdsTooltip title="Account">
              <RdsIconButton size="small" color="primary" aria-label="User profile">
                <RdsAvatar size="small">JD</RdsAvatar>
              </RdsIconButton>
            </RdsTooltip>
          </RdsBox>
        </RdsPaper>

        <RdsMenu
          anchorEl={anchorEl}
          open={Boolean(anchorEl && currentCategory)}
          onClose={handleClose}
          size={args.size || 'medium'}
          className="rds-menu-mega__panel-menu"
          slotProps={megaPanelSlotProps}
        >
          <RdsBox className="rds-menu-mega__columns">
            {currentCategory?.columns.slice(0, 2).map((column) => (
              <RdsBox key={column.id} className="rds-menu-mega__column">
                <RdsTypography variant="caption" className="rds-menu-mega__column-title">
                  {column.title}
                </RdsTypography>
                <RdsDivider />
                {column.items
                  .filter((item) => item.label.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map((item) => {
                    const fullPath = `${currentCategory.label} > ${column.title} > ${item.label}`;
                    const isSelected = selectedItem === fullPath;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`rds-menu-mega__column-item ${
                          isSelected ? 'rds-menu-mega__column-item--selected' : ''
                        }`}
                        onClick={() => {
                          setSelectedItem(fullPath);
                          handleClose();
                        }}
                      >
                        <span className="rds-menu-mega__column-item-label">{item.label}</span>
                      </button>
                    );
                  })}
              </RdsBox>
            ))}

            <RdsBox className="rds-menu-mega__promo">
              <RdsStack spacing={1}>
                <RdsChip label="Featured" size="small" color="primary" />
                <RdsTypography variant="subtitle2">Seasonal Collection</RdsTypography>
                <RdsTypography variant="body2" color="text.secondary">
                  Explore curated {currentCategory?.label.toLowerCase()} picks with up to 25% off.
                </RdsTypography>
              </RdsStack>
              <RdsButton
                variant="filled"
                color="primary"
                size="small"
                onClick={() => {
                  setSelectedItem(`${currentCategory?.label} > Seasonal Collection`);
                  handleClose();
                }}
              >
                Explore Now
              </RdsButton>
            </RdsBox>
          </RdsBox>
        </RdsMenu>
      </RdsBox>
    );
  },
};
