import { useState, type HTMLAttributes, type Ref } from 'react';
import LanguageIcon from '@mui/icons-material/Language';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import { isSafeLink, resolveUrl } from '../rds-comp-ai-markdown/markdown-parser';
import './rds-comp-ai-link-preview.scss';

export interface RdsCompAiLinkPreviewLabels {
  newTab: string;
  loading: string;
}

export interface RdsCompAiLinkPreviewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  siteName?: string;
  loading?: boolean;
  orientation?: 'vertical' | 'horizontal';
  labels?: Partial<RdsCompAiLinkPreviewLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiLinkPreviewLabels = {
  newTab: 'opens in a new tab',
  loading: 'Loading link preview',
};

const RdsCompAiLinkPreview = ({
  url,
  title,
  description,
  image,
  imageAlt = '',
  siteName,
  loading = false,
  orientation = 'vertical',
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiLinkPreviewProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [failedImage, setFailedImage] = useState<string>();
  const linked = isSafeLink(url);
  const site = siteName ?? (linked ? resolveUrl(url)?.hostname.replace(/^www\./, '') : undefined);
  const heading = title || site || url;
  const showImage = !!image && failedImage !== image;

  return (
    <RdsBox
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-link-preview', `rds-comp-ai-link-preview--${orientation}`, className)}
      sx={sx}
      aria-busy={loading || undefined}
    >
      <RdsCard variant="outlined" showIndicator={false} className="rds-comp-ai-link-preview__card">
        {loading ? (
          <span className="rds-comp-ai-link-preview__inner">
            <RdsSkeleton variant="rectangular" className="rds-comp-ai-link-preview__media" />
            <span className="rds-comp-ai-link-preview__body">
              <RdsSkeleton variant="text" width="40%" />
              <RdsSkeleton variant="text" width="80%" />
              <RdsSkeleton variant="text" />
            </span>
            <span className="rds-comp-ai-link-preview__hidden" role="status">
              {labels.loading}
            </span>
          </span>
        ) : (
          <span className="rds-comp-ai-link-preview__inner">
            {showImage && (
              <img
                className="rds-comp-ai-link-preview__media"
                src={image}
                alt={imageAlt}
                loading="lazy"
                onError={() => setFailedImage(image)}
              />
            )}
            <span className="rds-comp-ai-link-preview__body">
              {site && (
                <span className="rds-comp-ai-link-preview__site">
                  <LanguageIcon fontSize="inherit" aria-hidden="true" />
                  {site}
                </span>
              )}
              {linked ? (
                <a className="rds-comp-ai-link-preview__link" href={url} target="_blank" rel="noopener noreferrer">
                  {heading}
                  <span className="rds-comp-ai-link-preview__hidden"> ({labels.newTab})</span>
                </a>
              ) : (
                <span className="rds-comp-ai-link-preview__title">{heading}</span>
              )}
              {description && <span className="rds-comp-ai-link-preview__description">{description}</span>}
              {!linked && heading !== url && <span className="rds-comp-ai-link-preview__url">{url}</span>}
            </span>
          </span>
        )}
      </RdsCard>
    </RdsBox>
  );
};

RdsCompAiLinkPreview.displayName = 'RdsCompAiLinkPreview';
export default RdsCompAiLinkPreview;
