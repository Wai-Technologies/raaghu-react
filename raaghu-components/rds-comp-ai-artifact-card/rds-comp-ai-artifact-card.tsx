import type { ElementType, HTMLAttributes, Ref } from 'react';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import CodeIcon from '@mui/icons-material/Code';
import DescriptionIcon from '@mui/icons-material/Description';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-artifact-card.scss';

export type RdsCompAiArtifactFileType = 'document' | 'markdown' | 'code' | 'spreadsheet' | 'image';

export interface RdsCompAiArtifactCardLabels {
  writing: string;
  words: (count: number) => string;
  open: string;
}

export interface RdsCompAiArtifactCardProps
  extends Omit<HTMLAttributes<HTMLButtonElement | HTMLDivElement>, 'children' | 'title'> {
  title: string;
  meta: string;
  generating?: boolean;
  words?: number;
  fileType?: RdsCompAiArtifactFileType;
  labels?: Partial<RdsCompAiArtifactCardLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLButtonElement | HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiArtifactCardLabels = {
  writing: 'Writing',
  words: (count) => `${count} ${count === 1 ? 'word' : 'words'}`,
  open: 'Open document',
};

const FILE_ICONS: Record<RdsCompAiArtifactFileType, ElementType> = {
  document: DescriptionIcon,
  markdown: DescriptionIcon,
  code: CodeIcon,
  spreadsheet: TableChartOutlinedIcon,
  image: ImageOutlinedIcon,
};

const B = 'rds-comp-ai-artifact-card';

const RdsCompAiArtifactCard = ({
  title,
  meta,
  generating = false,
  words = 0,
  fileType = 'document',
  labels: labelsProp,
  className,
  onClick,
  ...rest
}: RdsCompAiArtifactCardProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const Icon = FILE_ICONS[fileType];
  const clickable = Boolean(onClick);

  return (
    <RdsBox
      {...rest}
      {...(clickable && { type: 'button' })}
      component={clickable ? 'button' : 'div'}
      onClick={onClick}
      className={clsx(B, generating && `${B}--generating`, clickable && `${B}--clickable`, className)}
      aria-label={clickable ? `${title}. ${generating ? labels.writing : meta}. ${labels.open}` : undefined}
      aria-busy={generating || undefined}
    >
      <RdsBox component="span" className={`${B}__icon-wrap`} aria-hidden="true">
        <Icon className={`${B}__icon`} />
      </RdsBox>
      <RdsBox component="span" className={`${B}__body`}>
        <RdsTypography component="span" className={`${B}__title`}>
          {title}
        </RdsTypography>
        <RdsTypography component="span" className={`${B}__caption`} aria-live="polite">
          {generating ? (
            <>
              <span className={`${B}__shimmer`}>{labels.writing}</span>
              <span className={`${B}__words`} aria-hidden="true">
                {` · ${labels.words(words)}`}
              </span>
            </>
          ) : (
            meta
          )}
        </RdsTypography>
      </RdsBox>
      {clickable && <ArrowOutwardIcon className={`${B}__arrow`} aria-hidden="true" />}
    </RdsBox>
  );
};

RdsCompAiArtifactCard.displayName = 'RdsCompAiArtifactCard';
export default RdsCompAiArtifactCard;
