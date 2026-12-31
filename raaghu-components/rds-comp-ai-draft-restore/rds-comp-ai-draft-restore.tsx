import { useId, type HTMLAttributes, type Ref } from 'react';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-draft-restore.scss';

export interface RdsCompAiDraftRestoreLabels {
  unsentDraft: string;
  savedAtSeparator: string;
  restore: string;
  discard: string;
}

const DEFAULT_LABELS: RdsCompAiDraftRestoreLabels = {
  unsentDraft: 'Unsent draft',
  savedAtSeparator: ' · ',
  restore: 'Restore',
  discard: 'Discard the draft',
};

export interface RdsCompAiDraftRestoreProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  draft?: string;
  savedAt: string;
  onRestore?: () => void;
  onDiscard?: () => void;
  labels?: Partial<RdsCompAiDraftRestoreLabels>;
  placement?: 'standalone' | 'embedded';
  ref?: Ref<HTMLDivElement>;
  sx?: SxProps<Theme>;
}

const RdsCompAiDraftRestore = ({
  draft,
  savedAt,
  onRestore,
  onDiscard,
  labels: labelsProp,
  placement = 'standalone',
  className,
  ref,
  sx,
  ...rest
}: RdsCompAiDraftRestoreProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const draftId = useId();
  const metaId = useId();
  const trimmed = draft?.trim();
  if (!trimmed) {
    return null;
  }

  return (
    <Box
      {...rest}
      ref={ref}
      component="div"
      role="status"
      aria-live="polite"
      aria-labelledby={draftId}
      aria-describedby={metaId}
      className={clsx(
        'rds-comp-ai-draft-restore',
        placement === 'embedded' && 'rds-comp-ai-draft-restore--embedded',
        className,
      )}
      sx={sx}
    >
      <EditOutlinedIcon className="rds-comp-ai-draft-restore__icon" aria-hidden />
      <div className="rds-comp-ai-draft-restore__body">
        <RdsTypography
          id={draftId}
          component="p"
          className="rds-comp-ai-draft-restore__draft"
          title={trimmed}
        >
          {trimmed}
        </RdsTypography>
        <RdsTypography id={metaId} component="p" className="rds-comp-ai-draft-restore__meta">
          {labels.unsentDraft}
          {labels.savedAtSeparator}
          {savedAt}
        </RdsTypography>
      </div>
      <div className="rds-comp-ai-draft-restore__actions">
        {onRestore && (
          <RdsButton
            size="small"
            variant="transparent"
            color="primary"
            layout="text-only"
            textCase="unset"
            className="rds-comp-ai-draft-restore__restore"
            onClick={onRestore}
          >
            {labels.restore}
          </RdsButton>
        )}
        {onDiscard && (
          <RdsIconButton
            size="small"
            className="rds-comp-ai-draft-restore__discard"
            aria-label={labels.discard}
            onClick={onDiscard}
            icon={<CloseIcon className="rds-comp-ai-draft-restore__discard-icon" />}
          />
        )}
      </div>
    </Box>
  );
};

RdsCompAiDraftRestore.displayName = 'RdsCompAiDraftRestore';
export default RdsCompAiDraftRestore;