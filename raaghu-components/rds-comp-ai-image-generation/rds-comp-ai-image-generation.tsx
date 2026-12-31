import { useState, type HTMLAttributes, type Ref } from 'react';
import RefreshIcon from '@mui/icons-material/Refresh';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import type { RdsAiToolStatus } from '../ai-shared/types';
import './rds-comp-ai-image-generation.scss';

export interface RdsCompAiImageGenerationLabels {
  running: string;
  complete: string;
  error: string;
  retry: string;
  regenerate: string;
}

export interface RdsCompAiImageGenerationProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'color'> {
  status?: RdsAiToolStatus;
  src?: string;
  alt?: string;
  prompt?: string;
  aspectRatio?: string | number;
  errorText?: string;
  onRegenerate?: () => void;
  onRetry?: () => void;
  labels?: Partial<RdsCompAiImageGenerationLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLElement>;
}

const DEFAULT_LABELS: RdsCompAiImageGenerationLabels = {
  running: 'Generating image',
  complete: 'Image ready',
  error: 'The image could not be created',
  retry: 'Try again',
  regenerate: 'Regenerate image',
};
const B = 'rds-comp-ai-image-generation';

const RdsCompAiImageGeneration = ({
  status = 'running',
  src,
  alt,
  prompt,
  aspectRatio = '1 / 1',
  errorText,
  onRegenerate,
  onRetry,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiImageGenerationProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [failedSrc, setFailedSrc] = useState<string>();
  const state = status === 'complete' && (!src || failedSrc === src) ? 'error' : status;

  return (
    <RdsBox component="figure" {...rest} className={clsx(B, `${B}--${state}`, className)}>
      <RdsBox className={`${B}__frame`} sx={{ aspectRatio }}>
        {state === 'running' && <RdsSkeleton variant="rectangular" animation="wave" className={`${B}__placeholder`} />}
        {state === 'complete' && (
          <img className={`${B}__image`} src={src} alt={alt ?? prompt ?? ''} onError={() => setFailedSrc(src)} />
        )}
        <RdsTypography role="status" className={`${B}__status`}>
          {state === 'error' ? (errorText ?? labels.error) : labels[state]}
        </RdsTypography>
        {state === 'error' && onRetry && (
          <RdsButton variant="outlined" size="small" textCase="unset" onClick={onRetry}>
            {labels.retry}
          </RdsButton>
        )}
      </RdsBox>
      <figcaption className={`${B}__caption`}>
        {prompt}
        {state === 'complete' && onRegenerate && (
          <RdsIconButton size="small" aria-label={labels.regenerate} icon={<RefreshIcon />} onClick={onRegenerate} />
        )}
      </figcaption>
    </RdsBox>
  );
};

RdsCompAiImageGeneration.displayName = 'RdsCompAiImageGeneration';
export default RdsCompAiImageGeneration;
