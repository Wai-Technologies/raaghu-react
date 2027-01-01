import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-file-tree.scss';

export interface RdsAiChangedFile {
  path: string;
  added?: number;
  removed?: number;
}

export interface RdsCompAiFileTreeLabels {
  summary: (count: number) => string;
  added: (count: number) => string;
  removed: (count: number) => string;
}

export interface RdsCompAiFileTreeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  files: RdsAiChangedFile[];
  onFileClick?: (path: string) => void;
  labels?: Partial<RdsCompAiFileTreeLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

interface Folder {
  folders: Map<string, Folder>;
  files: (RdsAiChangedFile & { name: string })[];
}

const DEFAULT_LABELS: RdsCompAiFileTreeLabels = {
  summary: (count) => `${count} ${count === 1 ? 'file' : 'files'} changed`,
  added: (count) => `${count} ${count === 1 ? 'line' : 'lines'} added`,
  removed: (count) => `${count} ${count === 1 ? 'line' : 'lines'} removed`,
};

const SIGNS = { added: '+', removed: '-' } as const;
const CHANGES = ['added', 'removed'] as const;

const createFolder = (): Folder => ({ folders: new Map(), files: [] });

const buildTree = (files: RdsAiChangedFile[]) => {
  const root = createFolder();
  files.forEach((file) => {
    const parts = file.path.split('/').filter(Boolean);
    const name = parts.pop() ?? file.path;
    const parent = parts.reduce((folder, part) => {
      const child = folder.folders.get(part) ?? createFolder();
      folder.folders.set(part, child);
      return child;
    }, root);
    parent.files.push({ ...file, name });
  });
  return root;
};

const joinSingleFolders = (name: string, folder: Folder): [string, Folder] => {
  if (folder.files.length || folder.folders.size !== 1) return [name, folder];
  const [[childName, child]] = folder.folders;
  return joinSingleFolders(`${name}/${childName}`, child);
};

const RdsCompAiFileTree = ({
  files,
  onFileClick,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiFileTreeProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const titleId = useId();

  const renderCounts = (counts: { added?: number; removed?: number }) =>
    CHANGES.map((type) => {
      const count = counts[type];
      return count ? (
        <span key={type} className={`rds-comp-ai-file-tree__count rds-comp-ai-file-tree__count--${type}`}>
          <span aria-hidden="true">
            {SIGNS[type]}
            {count}
          </span>
          <span className="rds-comp-ai-file-tree__hidden"> {labels[type](count)}</span>
        </span>
      ) : null;
    });

  const renderRow = (icon: ReactNode, name: string, extra?: ReactNode) => (
    <>
      {icon}
      <span className="rds-comp-ai-file-tree__name" title={name}>
        {name}
      </span>
      {extra}
    </>
  );

  const renderFolder = (folder: Folder, labelProps: { 'aria-label'?: string; 'aria-labelledby'?: string }) => (
    <RdsBox component="ul" role="list" className="rds-comp-ai-file-tree__list" {...labelProps}>
      {[...folder.folders].map(([folderName, child]) => {
        const [name, joined] = joinSingleFolders(folderName, child);
        return (
          <li key={`${name}/`}>
            <span className="rds-comp-ai-file-tree__row rds-comp-ai-file-tree__row--folder">
              {renderRow(<FolderOutlinedIcon fontSize="inherit" />, name)}
            </span>
            {renderFolder(joined, { 'aria-label': name })}
          </li>
        );
      })}
      {folder.files.map((file) => {
        const row = renderRow(<InsertDriveFileOutlinedIcon fontSize="inherit" />, file.name, renderCounts(file));
        return (
          <li key={file.path}>
            {onFileClick ? (
              <RdsButton
                className="rds-comp-ai-file-tree__row"
                variant="transparent"
                textCase="unset"
                disableFocusRipple
                onClick={() => onFileClick(file.path)}
              >
                {row}
              </RdsButton>
            ) : (
              <span className="rds-comp-ai-file-tree__row">{row}</span>
            )}
          </li>
        );
      })}
    </RdsBox>
  );

  const totals = files.reduce(
    (sum, { added = 0, removed = 0 }) => ({ added: sum.added + added, removed: sum.removed + removed }),
    { added: 0, removed: 0 },
  );

  return (
    <RdsBox {...rest} ref={ref} className={clsx('rds-comp-ai-file-tree', className)} sx={sx}>
      <RdsBox className="rds-comp-ai-file-tree__header">
        <RdsTypography component="span" className="rds-comp-ai-file-tree__title" id={titleId}>
          {labels.summary(files.length)}
        </RdsTypography>
        {renderCounts(totals)}
      </RdsBox>
      {renderFolder(buildTree(files), { 'aria-labelledby': titleId })}
    </RdsBox>
  );
};

RdsCompAiFileTree.displayName = 'RdsCompAiFileTree';
export default RdsCompAiFileTree;
