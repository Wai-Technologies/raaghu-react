import { useEffect, useId, useState, type HTMLAttributes, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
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
  const message = trimmed ? `${labels.unsentDraft}${labels.savedAtSeparator}${trimmed}` : '';
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement(message));
    return () => {
      clearTimeout(timer);
      setAnnouncement('');
    };
  }, [message]);

  if (!trimmed) {
    return null;
  }

  return (
    <RdsBox
      {...rest}
      ref={ref}
      role="group"
      aria-labelledby={metaId}
      aria-describedby={draftId}
      className={clsx(
        'rds-comp-ai-draft-restore',
        placement === 'embedded' && 'rds-comp-ai-draft-restore--embedded',
        className,
      )}
      sx={sx}
    >
      <EditOutlinedIcon className="rds-comp-ai-draft-restore__icon" aria-hidden />
      <RdsBox className="rds-comp-ai-draft-restore__body">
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
      </RdsBox>
      <RdsBox className="rds-comp-ai-draft-restore__actions">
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
      </RdsBox>
      <RdsBox component="span" role="status" className="rds-comp-ai-draft-restore__announcer">
        {announcement}
      </RdsBox>
    </RdsBox>
  );
};

RdsCompAiDraftRestore.displayName = 'RdsCompAiDraftRestore';
export default RdsCompAiDraftRestore;