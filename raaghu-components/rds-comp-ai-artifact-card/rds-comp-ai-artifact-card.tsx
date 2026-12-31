import type { ElementType, HTMLAttributes, Ref } from 'react';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import CodeIcon from '@mui/icons-material/Code';
import DescriptionIcon from '@mui/icons-material/Description';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import clsx from 'clsx';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-artifact-card.scss';

export type RdsCompAiArtifactFileType = 'document' | 'markdown' | 'code' | 'spreadsheet' | 'image';

export type RdsCompAiArtifactCardFit = 'content' | 'parent';

export interface RdsCompAiArtifactCardLabels {
  writing: string;
  words: string;
  open: string;
}

export interface RdsCompAiArtifactCardProps
  extends Omit<HTMLAttributes<HTMLButtonElement | HTMLDivElement>, 'children' | 'title'> {
  title: string;
  meta: string;
  generating?: boolean;
  words?: number;
  fileType?: RdsCompAiArtifactFileType;
  fit?: RdsCompAiArtifactCardFit;
  labels?: Partial<RdsCompAiArtifactCardLabels>;
  ref?: Ref<HTMLButtonElement | HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiArtifactCardLabels = {
  writing: 'Writing',
  words: 'words',
  open: 'Open document',
};

const FILE_ICONS: Record<RdsCompAiArtifactFileType, ElementType> = {
  document: DescriptionIcon,
  markdown: DescriptionIcon,
  code: CodeIcon,
  spreadsheet: TableChartOutlinedIcon,
  image: ImageOutlinedIcon,
};

const RdsCompAiArtifactCard = ({
  title,
  meta,
  generating = false,
  words = 0,
  fileType = 'document',
  fit = 'content',
  labels: labelsProp,
  className,
  onClick,
  ref,
  ...rest
}: RdsCompAiArtifactCardProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const Icon = FILE_ICONS[fileType];
  const clickable = typeof onClick === 'function';
  const metaMultiline = meta.includes('\n');
  const Root = clickable ? 'button' : 'div';
  const statusText = generating
    ? `${labels.writing} · ${words} ${labels.words}`
    : meta.replace(/\s*\n\s*/g, ' ');
  const accessibleName = clickable ? `${title}. ${statusText}. ${labels.open}` : undefined;

  return (
    <Root
      {...rest}
      ref={ref as Ref<HTMLButtonElement & HTMLDivElement>}
      type={clickable ? 'button' : undefined}
      onClick={onClick}
      className={clsx(
        'rds-comp-ai-artifact-card',
        generating && 'rds-comp-ai-artifact-card--generating',
        clickable && 'rds-comp-ai-artifact-card--clickable',
        fit === 'parent' && 'rds-comp-ai-artifact-card--fit-parent',
        className,
      )}
      aria-label={accessibleName}
      aria-busy={generating || undefined}
    >
      <span
        className={clsx(
          'rds-comp-ai-artifact-card__icon-wrap',
          generating && 'rds-comp-ai-artifact-card__icon-wrap--pulse',
        )}
        aria-hidden="true"
      >
        <Icon className="rds-comp-ai-artifact-card__icon" />
      </span>
      <span className="rds-comp-ai-artifact-card__body">
        <RdsTypography component="span" className="rds-comp-ai-artifact-card__title">
          {title}
        </RdsTypography>
        {generating ? (
          <RdsTypography
            component="span"
            className="rds-comp-ai-artifact-card__caption rds-comp-ai-artifact-card__caption--writing"
            aria-live="polite"
          >
            <span className="rds-comp-ai-artifact-card__shimmer">{labels.writing}</span>
            <span aria-hidden="true"> · </span>
            <span className="rds-comp-ai-artifact-card__words" aria-hidden="true">
              {words} {labels.words}
            </span>
          </RdsTypography>
        ) : (
          <RdsTypography
            key={meta}
            component="span"
            className={clsx(
              'rds-comp-ai-artifact-card__caption',
              metaMultiline
                ? 'rds-comp-ai-artifact-card__caption--meta-multiline'
                : 'rds-comp-ai-artifact-card__caption--meta-single',
            )}
          >
            {meta}
          </RdsTypography>
        )}
      </span>
      {clickable ? (
        <ArrowOutwardIcon className="rds-comp-ai-artifact-card__arrow" aria-hidden="true" />
      ) : null}
    </Root>
  );
};

RdsCompAiArtifactCard.displayName = 'RdsCompAiArtifactCard';
export default RdsCompAiArtifactCard;