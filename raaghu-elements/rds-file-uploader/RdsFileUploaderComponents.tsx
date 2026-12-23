import { useRef, useState, type ChangeEvent, type SyntheticEvent, type Dispatch, type DragEvent, type SetStateAction } from 'react';
import RdsBox from '../rds-box/rds-box';
import RdsPaper from '../rds-paper/rds-paper';
import RdsTypography from '../rds-typography/rds-typography';
import RdsIconButton from '../rds-icon-button/rds-icon-button';
import RdsButton from '../rds-button/rds-button';
import CloudUpload from '@mui/icons-material/CloudUpload';
import Close from '@mui/icons-material/Close';
import type { FileWithProgress, RdsFileUploaderProps } from './rds-file-uploader-types';
import { useRdsTokens } from '../shared/hooks/useRdsTokens';
import { fileMatchesAccept, formatAcceptLabel, formatFileSize } from './rds-file-uploader-utils';

/** Props shared by the three drop-zone layouts. */
interface RdsDropZoneProps {
  mode: NonNullable<RdsFileUploaderProps['mode']>;
  isDragOver: boolean;
  disabled: boolean;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave: (e: DragEvent<HTMLDivElement>) => void;
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  /** When false, or when `disabled`, drop handlers are not attached. @default true */
  dragAndDrop?: boolean;
  openFileDialog: () => void;
  /** The file input `accept` value; shown to the user as the list of allowed file types. */
  accept?: string;
}

interface RdsFileListProps {
  files: FileWithProgress[];
  isUploading: boolean;
  removeFile: (index: number, event?: SyntheticEvent) => void;
  formatFileSize: (bytes: number) => string;
}

interface UseFileUploaderProps {
  maxSize: number;
  maxFiles: number;
  isMandatory: boolean;
  /** When `false`, a new selection or drop replaces the current file instead of appending. Defaults to `true`. */
  multiple?: boolean;
  /** HTML `accept` attribute; dropped/selected files that do not match are kept with an error. */
  accept?: string;
  onFilesChange?: (files: FileWithProgress[], event?: SyntheticEvent) => void;
  onUpload?: (files: File[]) => Promise<void>;
}

function validateFile(file: File, maxSize: number, accept?: string): string | null {
  if (!fileMatchesAccept(file, accept)) {
    return `File type is not accepted`;
  }
  if (file.size > maxSize) {
    return `File size exceeds ${formatFileSize(maxSize)}`;
  }
  return null;
}

export const useFileUploader = ({
  maxSize,
  maxFiles,
  isMandatory,
  multiple = true,
  accept,
  onFilesChange,
  onUpload,
}: UseFileUploaderProps) => {
  const [files, setFilesState] = useState<FileWithProgress[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [mandatoryError, setMandatoryError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const latestFilesRef = useRef<FileWithProgress[]>([]);

  const setFiles: Dispatch<SetStateAction<FileWithProgress[]>> = (action) => {
    const next = typeof action === 'function' ? action(latestFilesRef.current) : action;
    latestFilesRef.current = next;
    setFilesState(next);
  };

  const addFiles = (newFiles: File[], event?: SyntheticEvent) => {
    const current = latestFilesRef.current;
    const base = multiple || newFiles.length === 0 ? current : [];
    const limit = multiple ? maxFiles : Math.min(maxFiles, 1);
    const validFiles: FileWithProgress[] = [];
    for (const file of newFiles) {
      if (base.length + validFiles.length >= limit) break;
      const error = validateFile(file, maxSize, accept);
      validFiles.push({ file, progress: 0, error: error || undefined });
    }
    const updatedFiles = [...base, ...validFiles];
    setFiles(updatedFiles);
    onFilesChange?.(updatedFiles, event);
    setMandatoryError(isMandatory && updatedFiles.length === 0 ? 'File is required.' : null);

    if (updatedFiles.length > 0) {
      const names = updatedFiles.map(fwp => fwp.file.name).join(', ');
      setSelectedFileName(names);
    } else {
      setSelectedFileName(null);
    }

    void uploadFiles(validFiles.filter(fwp => !fwp.error).map(fwp => fwp.file));
  };

  const uploadFiles = async (toUpload: File[]) => {
    if (!onUpload || toUpload.length === 0) return;
    const mark = (patch: Partial<FileWithProgress>) =>
      setFiles(prev => prev.map(fwp => (toUpload.includes(fwp.file) ? { ...fwp, ...patch } : fwp)));
    setIsUploading(true);
    try {
      await onUpload(toUpload);
      mark({ progress: 100 });
    } catch {
      mark({ error: 'Upload failed' });
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = (index: number, event?: SyntheticEvent) => {
    const updatedFiles = latestFilesRef.current.filter((_, i) => i !== index);
    setFiles(updatedFiles);
    onFilesChange?.(updatedFiles, event);
    setMandatoryError(isMandatory && updatedFiles.length === 0 ? 'File is required.' : null);

    if (updatedFiles.length === 0) {
      setSelectedFileName(null);
    } else {
      const names = updatedFiles.map(fwp => fwp.file.name).join(', ');
      setSelectedFileName(names);
    }
  };

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    if (selectedFiles.length === 0) return;

    addFiles(selectedFiles, event);
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const droppedFiles = Array.from(event.dataTransfer?.files ?? []);
    addFiles(droppedFiles, event);
  };

  const openFileDialog = () => fileInputRef.current?.click();

  return {
    files,
    isDragOver,
    isUploading,
    mandatoryError,
    selectedFileName,
    fileInputRef,
    removeFile,
    handleFileSelect,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    addFiles,
    openFileDialog,
    setSelectedFileName,
    setFiles,
  };
};

export const RdsDropZoneSideIcon = ({
  mode,
  isDragOver,
  disabled,
  onDragOver,
  onDragLeave,
  onDrop,
  dragAndDrop = true,
  openFileDialog,
  accept,
}: RdsDropZoneProps) => {
  const tokens = useRdsTokens();
  const dropEnabled = dragAndDrop && !disabled;

  return (
    <RdsPaper
      variant={mode === 'standard' ? 'elevation' : 'outlined'}
      className={
        `rds-file-uploader__drop-zone rds-file-uploader__drop-zone--side-icon` +
        (isDragOver ? ' rds-file-uploader__drop-zone--drag-over' : '') +
        (disabled ? ' rds-file-uploader__drop-zone--disabled' : '')
      }
      onDragOver={dropEnabled ? onDragOver : undefined}
      onDragLeave={dropEnabled ? onDragLeave : undefined}
      onDrop={dropEnabled ? onDrop : undefined}
      onClick={!disabled ? openFileDialog : undefined}
      sx={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}
    >
      <RdsBox className="rds-file-uploader__side-content">
        <RdsTypography className="rds-file-uploader__title rds-file-uploader__title--left" variant="h6" gutterBottom>
          Drag and Drop files or <button type="button" disabled={disabled} className="rds-file-uploader__browse-link rds-file-uploader__browse-link--left" onClick={(e) => { e.stopPropagation(); if (!disabled) openFileDialog(); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!disabled) openFileDialog(); } }}>Browse</button>
        </RdsTypography>
        <RdsTypography className="rds-file-uploader__info rds-file-uploader__info--left" variant="caption">
          ({formatAcceptLabel(accept)})
        </RdsTypography>
      </RdsBox>
      <RdsBox className="rds-file-uploader__side-icon" sx={{ ml: tokens.space(2) }}>
        <CloudUpload className="rds-file-uploader__icon" fontSize="large" sx={{ color: tokens.cssVar('file-uploader-icon-color') }} />
      </RdsBox>
    </RdsPaper>
  );
};

export const RdsDropZoneWithButton = ({
  mode,
  isDragOver,
  disabled,
  onDragOver,
  onDragLeave,
  onDrop,
  dragAndDrop = true,
  openFileDialog,
}: RdsDropZoneProps) => {
  const tokens = useRdsTokens();
  const dropEnabled = dragAndDrop && !disabled;

  return (
    <RdsPaper
      variant={mode === 'standard' ? 'elevation' : 'outlined'}
      className={
        `rds-file-uploader__drop-zone rds-file-uploader__drop-zone--with-upload-btn` +
        (isDragOver ? ' rds-file-uploader__drop-zone--drag-over' : '') +
        (disabled ? ' rds-file-uploader__drop-zone--disabled' : '')
      }
      onDragOver={dropEnabled ? onDragOver : undefined}
      onDragLeave={dropEnabled ? onDragLeave : undefined}
      onDrop={dropEnabled ? onDrop : undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
        minHeight: 'var(--rds-file-uploader-dropzone-min-height)',
        px: 'var(--rds-file-uploader-dropzone-padding-x)',
        py: 'var(--rds-file-uploader-dropzone-padding-y)',
        border: 'var(--rds-file-uploader-dropzone-border-width) dashed var(--rds-color-primary)',
        background: 'var(--rds-background-paper)',
        cursor: disabled ? 'not-allowed' : 'pointer'
      }}
    >
      <RdsBox className="rds-file-uploader__icon-box">
        <CloudUpload className="rds-file-uploader__icon" fontSize="large" sx={{ color: tokens.cssVar('file-uploader-icon-color') }} />
      </RdsBox>
      <RdsBox className="rds-file-uploader__title-box">
        <RdsTypography className="rds-file-uploader__title rds-file-uploader__title--inline" variant="h6" gutterBottom>
          Drag and Drop files<span className="rds-file-uploader__title-or">or</span>
        </RdsTypography>
      </RdsBox>
      <RdsButton
        variant="filled"
        className="rds-file-uploader__upload-btn"
        onClick={openFileDialog}
        disabled={disabled}
        sx={{ ml: tokens.space(2), minWidth: 'var(--rds-spacing-2xl)', fontWeight: 'var(--rds-font-weight-semibold)', fontSize: 'var(--rds-font-size-md)', p: `${tokens.space(0.5)} ${tokens.space(1.75)}` }}
      >
        Upload Files
      </RdsButton>
    </RdsPaper>
  );
};

export const RdsDropZoneDefault = ({
  mode,
  isDragOver,
  disabled,
  onDragOver,
  onDragLeave,
  onDrop,
  dragAndDrop = true,
  openFileDialog,
  accept,
}: RdsDropZoneProps) => {
  const tokens = useRdsTokens();
  const dropEnabled = dragAndDrop && !disabled;

  return (
    <RdsPaper
      variant={mode === 'standard' ? 'elevation' : 'outlined'}
      className={
        `rds-file-uploader__drop-zone` +
        (isDragOver ? ' rds-file-uploader__drop-zone--drag-over' : '') +
        (disabled ? ' rds-file-uploader__drop-zone--disabled' : '')
      }
      onDragOver={dropEnabled ? onDragOver : undefined}
      onDragLeave={dropEnabled ? onDragLeave : undefined}
      onDrop={dropEnabled ? onDrop : undefined}
      onClick={!disabled ? openFileDialog : undefined}
      sx={{
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
        ...(mode === 'standard' ? { boxShadow: 3 } : {}),
      }}
    >
      <CloudUpload className="rds-file-uploader__icon" fontSize="large" sx={{ color: tokens.cssVar('file-uploader-icon-color') }} />
      <RdsTypography className="rds-file-uploader__title" variant="h6" gutterBottom>
        Drag and Drop files or <button type="button" disabled={disabled} className="rds-file-uploader__browse-link" onClick={(e) => { e.stopPropagation(); if (!disabled) openFileDialog(); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!disabled) openFileDialog(); } }}>Browse</button>
      </RdsTypography>
      <RdsTypography className="rds-file-uploader__info" variant="caption" color="text.secondary">
        ({formatAcceptLabel(accept)})
      </RdsTypography>
    </RdsPaper>
  );
};

export const RdsFileList = ({
  files,
  isUploading,
  removeFile,
  formatFileSize,
}: RdsFileListProps) => {
  const tokens = useRdsTokens();

  return (
    <RdsBox className="rds-file-uploader__file-list">
      <RdsTypography className="rds-file-uploader__file-list-title" variant="subtitle2" gutterBottom>
        Selected Files ({files.length})
      </RdsTypography>
      {files.map((fileWithProgress, index) => (
        <RdsBox
          key={`${fileWithProgress.file.name}-${fileWithProgress.file.size}-${fileWithProgress.file.lastModified}`}
          className="rds-file-uploader__file-item"
        >
          <RdsBox className="rds-file-uploader__file-item-name-wrap">
            <RdsTypography
              component="span"
              className="rds-file-uploader__file-item-name"
              title={fileWithProgress.file.name}
              noWrap
            >
              {fileWithProgress.file.name}
            </RdsTypography>
            {fileWithProgress.error && (
              <RdsTypography component="span" variant="caption" color="error" role="alert" sx={{ display: 'block' }}>
                {fileWithProgress.error}
              </RdsTypography>
            )}
          </RdsBox>
          <RdsTypography component="span" className="rds-file-uploader__file-item-size">
            {formatFileSize(fileWithProgress.file.size)}
          </RdsTypography>
          <RdsIconButton
            aria-label="Remove file"
            className="rds-file-uploader__file-remove"
            size="small"
            onClick={(event) => removeFile(index, event)}
            disabled={isUploading}
            sx={{
              flexShrink: 0,
              color: 'var(--rds-text-secondary)',
              background: 'transparent',
              borderRadius: tokens.radius.full,
              '&:hover': { background: 'var(--rds-border-default)' },
              p: tokens.space(0.5),
            }}
          >
            <Close fontSize="small" />
          </RdsIconButton>
        </RdsBox>
      ))}
    </RdsBox>
  );
};

RdsDropZoneSideIcon.displayName = 'RdsDropZoneSideIcon';
RdsDropZoneWithButton.displayName = 'RdsDropZoneWithButton';
RdsDropZoneDefault.displayName = 'RdsDropZoneDefault';
RdsFileList.displayName = 'RdsFileList';
