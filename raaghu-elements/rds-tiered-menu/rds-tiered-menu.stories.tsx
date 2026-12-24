import type { Meta, StoryObj } from '@storybook/react-vite';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import CloudOutlinedIcon from '@mui/icons-material/CloudOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import IosShareOutlinedIcon from '@mui/icons-material/IosShareOutlined';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import TwitterIcon from '@mui/icons-material/Twitter';
import FacebookIcon from '@mui/icons-material/Facebook';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import RdsTieredMenu, { type RdsTieredMenuItem } from './rds-tiered-menu';

const documentItems: RdsTieredMenuItem[] = [
  { id: 'doc-header', label: 'Document', groupLabel: true },
  { id: 'new-file', label: 'New file', icon: <InsertDriveFileOutlinedIcon /> },
  { id: 'open-recent', label: 'Open recent', icon: <EditNoteOutlinedIcon /> },
  { id: 'duplicate', label: 'Duplicate', icon: <ContentCopyOutlinedIcon /> },
  {
    id: 'import',
    label: 'Import',
    icon: <DownloadOutlinedIcon />,
    items: [
      { id: 'from-file', label: 'From file', icon: <InsertDriveFileOutlinedIcon /> },
      { id: 'from-cloud', label: 'From cloud', icon: <CloudOutlinedIcon /> },
      { id: 'from-url', label: 'From URL', icon: <LanguageOutlinedIcon /> },
    ],
  },
  {
    id: 'export',
    label: 'Export',
    icon: <IosShareOutlinedIcon />,
    items: [
      { id: 'pdf', label: 'PDF' },
      { id: 'word', label: 'Word' },
      { id: 'markdown', label: 'Markdown' },
      { id: 'html', label: 'HTML' },
      {
        id: 'more',
        label: 'More',
        items: [
          { id: 'epub', label: 'EPUB' },
          { id: 'rtf', label: 'RTF' },
          { id: 'latex', label: 'LaTeX' },
          { id: 'plain-text', label: 'Plain Text' },
        ],
      },
    ],
  },
  {
    id: 'share',
    label: 'Share',
    icon: <ShareOutlinedIcon />,
    items: [
      { id: 'email', label: 'Send via email', icon: <SendOutlinedIcon /> },
      { id: 'copy-link', label: 'Copy link', icon: <LinkOutlinedIcon /> },
      { id: 'share-sep', separator: true },
      { id: 'social-header', label: 'Social', groupLabel: true },
      { id: 'twitter', label: 'Twitter', icon: <TwitterIcon /> },
      { id: 'facebook', label: 'Facebook', icon: <FacebookIcon /> },
      { id: 'linkedin', label: 'LinkedIn', icon: <LinkedInIcon /> },
    ],
  },
  { id: 'rename', label: 'Rename', icon: <EditOutlinedIcon /> },
];

const meta: Meta<typeof RdsTieredMenu> = {
  title: 'Elements/Tiered Menu',
  component: RdsTieredMenu,
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
    },
    popup: { control: 'boolean' },
    disabled: { control: 'boolean' },
    trigger: { table: { disable: true } },
    open: { table: { disable: true } },
    onOpenChange: { table: { disable: true } },
    onSelect: { table: { disable: true } },
    sx: { table: { disable: true } },
    ref: { table: { disable: true } },
  },
  render: (args) => <RdsTieredMenu key={String(args.defaultOpen)} {...args} />,
};

export default meta;
type Story = StoryObj<typeof RdsTieredMenu>;

export const Default: Story = {
  args: {
    items: documentItems,
  },
};

export const Popup: Story = {
  args: {
    items: documentItems,
    popup: true,
    triggerLabel: 'Document Actions',
  },
};

export const WithIcons: Story = {
  args: {
    items: documentItems,
  },
};

export const DisabledItemsAndSeparators: Story = {
  args: {
    items: [
      { id: 'new', label: 'New file', icon: <InsertDriveFileOutlinedIcon /> },
      { id: 'duplicate', label: 'Duplicate (Disabled)', icon: <ContentCopyOutlinedIcon />, disabled: true },
      { id: 'sep-1', separator: true },
      {
        id: 'import',
        label: 'Import',
        icon: <DownloadOutlinedIcon />,
        items: [
          { id: 'file', label: 'From file', icon: <InsertDriveFileOutlinedIcon /> },
          { id: 'cloud', label: 'From cloud (Disabled)', icon: <CloudOutlinedIcon />, disabled: true },
        ],
      },
      { id: 'sep-2', separator: true },
      { id: 'rename', label: 'Rename', icon: <EditOutlinedIcon /> },
    ],
  },
};

export const DeepNesting: Story = {
  args: {
    items: [
      {
        id: 'export',
        label: 'Export',
        icon: <IosShareOutlinedIcon />,
        items: [
          { id: 'pdf', label: 'PDF' },
          {
            id: 'more',
            label: 'More',
            items: [
              { id: 'epub', label: 'EPUB' },
              {
                id: 'archive',
                label: 'Archive Formats',
                items: [
                  { id: 'zip', label: 'ZIP' },
                  { id: 'tar', label: 'TAR.GZ' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};
