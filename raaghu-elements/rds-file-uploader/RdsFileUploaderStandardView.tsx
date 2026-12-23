import { useId, useRef, type CSSProperties, type ReactNode, type ChangeEvent, type SyntheticEvent, type Dispatch, type SetStateAction, type DragEvent } from 'react';
import RdsBox from '../rds-box/rds-box';
import RdsTypography from '../rds-typography/rds-typography';
import RdsIconButton from '../rds-icon-button/rds-icon-button';
import type { SxProps, Theme } from '@mui/material/styles';
import Close from '@mui/icons-material/Close';
import clsx from 'clsx';
import RdsButton from '../rds-button/rds-button';
import '../shared/components/visually-hidden.scss';
import type { FileWithProgress, RdsFileUploaderRootProps } from './rds-file-uploader-types';

interface RdsFileUploaderStandardViewProps {
  /** Props forwarded to the root `Box` (consumer `className`, `sx`, `ref`, `id`, `aria-*`…). */
  rootProps?: RdsFileUploaderRootProps & { style?: CSSProperties };
  accept?: string;
 viewConfig: {
  showTitle: boolean;
  mandatory: boolean;
  showHint: boolean;
  showPreview: boolean;
};
  interactionConfig: {
    disabled: boolean;
    dragAndDrop: boolean;
    isDragOver: boolean;
    multiple: boolean;
    onDragOver?: (e: DragEvent<HTMLDivElement>) => void;
    onDragLeave?: (e: DragEvent<HTMLDivElement>) => void;
  };
  mandatoryError: string | null;
  hintText: string;
  selectedFileName: string | null;
  /** Current files (including per-file errors) for StandardView feedback. */
  files?: FileWithProgress[];
  handleFileSelect: (e: ChangeEvent<HTMLInputElement>) => void;
  addFiles: (files: File[], event?: SyntheticEvent) => void;
  setSelectedFileName: (name: string | null) => void;
  setFiles: Dispatch<SetStateAction<FileWithProgress[]>>;
  onFilesChange?: (files: FileWithProgress[], event?: SyntheticEvent) => void;
  children?: ReactNode;
  title?: string;
}

type SxArray = Extract<SxProps<Theme>, ReadonlyArray<unknown>>;
const toSxArray = (sx: SxProps<Theme> | undefined): SxArray =>
  (Array.isArray(sx) ? sx : sx ? [sx] : []) as SxArray;

const RdsFileUploaderStandardView = ({
  rootProps,
  accept,
  viewConfig,
  interactionConfig,
  mandatoryError,
  hintText,
  selectedFileName,
  files = [],
  handleFileSelect,
  addFiles,
  setSelectedFileName,
  setFiles,
  onFilesChange,
  children,
  title
}: RdsFileUploaderStandardViewProps) => {
const { showTitle, mandatory, showHint, showPreview } = viewConfig;
  const { disabled, dragAndDrop, isDragOver, multiple, onDragOver, onDragLeave } = interactionConfig;
  const fileErrors = files.filter((f) => f.error);
  const { className, sx, ...restRootProps } = rootProps ?? {};
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const openFileDialog = () => {
    if (!disabled) fileInputRef.current?.click();
  };

  return (
    <RdsBox
      {...restRootProps}
      className={clsx('rds-file-uploader__standard', className)}
      sx={[{ width: '100%' }, ...toSxArray(sx)]}
    >
      {showTitle && (
        <RdsBox className="rds-file-uploader__title-row">
          <RdsTypography id={titleId} className="rds-file-uploader__title" variant="body1" sx={{ fontWeight: 'var(--rds-font-weight-medium)' }}>
            {title || 'File'}
{mandatory && (
  <span className="rds-file-uploader__mandatory">*</span>
)}
          </RdsTypography>
        </RdsBox>
      )}

      <RdsBox
        className={`rds-file-uploader__input-row${isDragOver && dragAndDrop ? ' rds-file-uploader__input-row--drag-over' : ''}${disabled ? ' rds-file-uploader__input-row--disabled' : ''}`}
        sx={{
          display: 'flex',
          width: '100%',
          pointerEvents: disabled ? 'none' : 'auto',
          opacity: disabled ? 0.6 : 1,
        }}
        onDragOver={dragAndDrop && !disabled ? (e) => { onDragOver?.(e); } : undefined}
        onDragLeave={dragAndDrop && !disabled ? (e) => { onDragLeave?.(e); } : undefined}
        onDrop={dragAndDrop && !disabled ? (e) => { e.preventDefault(); addFiles(Array.from(e.dataTransfer.files), e); } : undefined}
      >
        <RdsButton
          variant="filled"
          className="rds-file-uploader__choose-btn"
          disabled={disabled}
          style={{
            borderRadius: 'var(--rds-file-uploader-control-radius) 0 0 var(--rds-file-uploader-control-radius)',
          }}
          sx={{
            minWidth: 'var(--rds-file-uploader-btn-min-width)',
            fontSize: 'var(--rds-font-size-md)',
            fontWeight: 'var(--rds-font-weight-medium)',
            padding: 'var(--rds-file-uploader-upload-padding-y) var(--rds-file-uploader-upload-padding-x)',
            flexShrink: 0,
            alignSelf: 'stretch',
            minHeight: 'var(--rds-file-uploader-filename-height)',
            height: 'auto',
          }}
          aria-describedby={showTitle ? titleId : undefined}
          onClick={openFileDialog}
        >
          Choose File
        </RdsButton>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={handleFileSelect}
          aria-label="Choose file"
          tabIndex={-1}
          className="rds-file-uploader__native-input rds-visually-hidden"
        />
        <RdsTypography
          className="rds-file-uploader__filename"
          variant="body2"
          noWrap
          title={selectedFileName ?? undefined}
          sx={{
            color: selectedFileName ? 'var(--rds-text-primary)' : 'var(--rds-text-secondary)',
            height: 'var(--rds-file-uploader-filename-height)',
            lineHeight: 'var(--rds-file-uploader-filename-height)',
            fontSize: 'var(--rds-font-size-md)',
          }}
        >
          {selectedFileName || 'No file chosen'}
        </RdsTypography>
        {showPreview && selectedFileName && (
          <RdsIconButton
            className="rds-file-uploader__file-remove"
            size="small"
            aria-label={`Remove ${selectedFileName}`}
            onClick={(event) => {
              setSelectedFileName(null);
              setFiles([]);
              onFilesChange?.([], event);
            }}
            disabled={disabled}
            sx={{ ml: 'var(--rds-spacing-xs)' }}
          >
            {children ?? <Close />}
          </RdsIconButton>
        )}
      </RdsBox>

      <RdsBox className="rds-file-uploader__hint-row" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mt: 'var(--rds-spacing-xs)', minHeight: 'var(--rds-file-uploader-hint-row-height)' }}>
        <RdsBox sx={{ flex: '1 1 auto', minWidth: 0 }}>
          {mandatory && mandatoryError && (
            <RdsTypography variant="caption" color="error" sx={{ display: 'block' }}>
              {mandatoryError}
            </RdsTypography>
          )}
          {fileErrors.map((fwp) => (
            <RdsTypography
              key={`${fwp.file.name}-${fwp.file.size}-${fwp.file.lastModified}-error`}
              variant="caption"
              color="error"
              role="alert"
              sx={{ display: 'block' }}
            >
              {fwp.error}
            </RdsTypography>
          ))}
        </RdsBox>
        <RdsTypography
          className="rds-file-uploader__hint"
          variant="caption"
          sx={{ color: showHint ? 'var(--rds-text-primary)' : 'transparent', fontWeight: 'var(--rds-font-weight-regular)', textAlign: 'right', minWidth: 0 }}
        >
          {showHint ? hintText : '\u00A0'}
        </RdsTypography>
      </RdsBox>
    </RdsBox>
  );
};
export default RdsFileUploaderStandardView;

RdsFileUploaderStandardView.displayName = 'RdsFileUploaderStandardView';
