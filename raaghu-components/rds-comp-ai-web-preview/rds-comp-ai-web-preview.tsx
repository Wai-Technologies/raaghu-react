import { type HTMLAttributes, type ReactNode, type Ref } from 'react';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsLoader from '../../raaghu-elements/rds-loader/rds-loader';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import type { RdsAiToolStatus } from '../ai-shared/types';
import { isSafeLink, resolveUrl } from '../rds-comp-ai-markdown/markdown-parser';
import './rds-comp-ai-web-preview.scss';

export interface RdsCompAiWebPreviewLabels {
  reload: string;
  open: string;
  loading: string;
  error: string;
  address: string;
}

export interface RdsCompAiWebPreviewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  url: string;
  title?: string;
  status?: RdsAiToolStatus;
  errorText?: string;
  height?: number | string;
  onReload?: () => void;
  children?: ReactNode;
  labels?: Partial<RdsCompAiWebPreviewLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiWebPreviewLabels = {
  reload: 'Reload preview',
  open: 'Open in a new tab',
  loading: 'Loading preview',
  error: 'The page could not be loaded',
  address: 'Page address',
};

const B = 'rds-comp-ai-web-preview';

const RdsCompAiWebPreview = ({
  url,
  title = 'Web preview',
  status = 'complete',
  errorText,
  height,
  onReload,
  children,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiWebPreviewProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const safe = isSafeLink(url);
  const secure = safe && resolveUrl(url)?.protocol === 'https:';

  return (
    <RdsBox {...rest} className={clsx(B, `${B}--${status}`, className)}>
      <RdsCard variant="outlined" showIndicator={false} className={`${B}__card`}>
        <RdsBox className={`${B}__bar`}>
          {onReload && (
            <RdsIconButton size="small" className={`${B}__action`} aria-label={labels.reload} icon={<RefreshIcon />} onClick={onReload} />
          )}
          <RdsBox className={`${B}__address`} title={url}>
            {secure && <LockOutlinedIcon className={`${B}__lock`} aria-hidden="true" />}
            <span className={`${B}__hidden`}>{labels.address}: </span>
            <span className={`${B}__url`}>{url}</span>
          </RdsBox>
          {safe && (
            <RdsIconButton
              size="small"
              className={`${B}__action`}
              aria-label={labels.open}
              icon={<OpenInNewIcon />}
              {...{ href: url, target: '_blank', rel: 'noopener noreferrer' }}
            />
          )}
        </RdsBox>
        <RdsBox
          role="region"
          aria-label={title}
          aria-busy={status === 'running' || undefined}
          className={`${B}__frame`}
          style={height === undefined ? undefined : { height }}
        >
          {status === 'error' ? (
            <RdsBox className={`${B}__message`} role="alert">
              <ErrorOutlineIcon className={`${B}__error-icon`} aria-hidden="true" />
              <RdsTypography component="span" className={`${B}__error`}>
                {errorText ?? labels.error}
              </RdsTypography>
            </RdsBox>
          ) : (
            children
          )}
          {status === 'running' && (
            <RdsBox className={`${B}__overlay`}>
              <RdsLoader variant="circular" size="small" label={labels.loading} />
            </RdsBox>
          )}
        </RdsBox>
      </RdsCard>
    </RdsBox>
  );
};

export default RdsCompAiWebPreview;
