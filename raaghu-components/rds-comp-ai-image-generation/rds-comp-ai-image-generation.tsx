import type { HTMLAttributes, Ref } from 'react';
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

export interface RdsCompAiImageGenerationProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'color'> {
  status?: RdsAiToolStatus;
  src?: string;
  alt?: string;
  prompt?: string;
  aspectRatio?: string | number;
  errorText?: string;
  onRegenerate?: () => void;
  onRetry?: () => void;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLElement>;
}

const TEXT = { running: 'Generating image', complete: 'Image ready', error: 'The image could not be created' };
const B = 'rds-comp-ai-image-generation';

const RdsCompAiImageGeneration = ({
  status = 'running',
  src,
  alt,
  prompt,
  aspectRatio = '1 / 1',
  errorText = TEXT.error,
  onRegenerate,
  onRetry,
  className,
  ...rest
}: RdsCompAiImageGenerationProps) => (
  <RdsBox component="figure" {...rest} className={clsx(B, `${B}--${status}`, className)}>
    <RdsBox className={`${B}__frame`} sx={{ aspectRatio }}>
      {status === 'running' && <RdsSkeleton variant="rectangular" animation="wave" className={`${B}__placeholder`} />}
      {status === 'complete' && <img className={`${B}__image`} src={src} alt={alt ?? prompt ?? ''} />}
      <RdsTypography role="status" className={`${B}__status`}>
        {status === 'error' ? errorText : TEXT[status]}
      </RdsTypography>
      {status === 'error' && onRetry && (
        <RdsButton variant="outlined" size="small" textCase="unset" onClick={onRetry}>
          Try again
        </RdsButton>
      )}
    </RdsBox>
    <figcaption className={`${B}__caption`}>
      {prompt}
      {status === 'complete' && onRegenerate && (
        <RdsIconButton size="small" aria-label="Regenerate image" icon={<RefreshIcon />} onClick={onRegenerate} />
      )}
    </figcaption>
  </RdsBox>
);

RdsCompAiImageGeneration.displayName = 'RdsCompAiImageGeneration';
export default RdsCompAiImageGeneration;
