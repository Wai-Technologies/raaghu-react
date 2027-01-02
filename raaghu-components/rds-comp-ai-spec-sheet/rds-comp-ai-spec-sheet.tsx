import { type HTMLAttributes, type ReactNode, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsDivider from '../../raaghu-elements/rds-divider/rds-divider';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-spec-sheet.scss';

export interface RdsAiSpecRow {
  id?: string;
  label: string;
  value: ReactNode;
  emphasis?: boolean;
}

export interface RdsCompAiSpecSheetLabels {
  loading: string;
}

export interface RdsCompAiSpecSheetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  title: string;
  subtitle?: string;
  rows?: RdsAiSpecRow[];
  loading?: boolean;
  skeletonCount?: number;
  labels?: Partial<RdsCompAiSpecSheetLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiSpecSheetLabels = {
  loading: 'Loading details',
};

const B = 'rds-comp-ai-spec-sheet';

const RdsCompAiSpecSheet = ({
  title,
  subtitle,
  rows = [],
  loading = false,
  skeletonCount = 4,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiSpecSheetProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const placeholders = loading ? (rows.length ? 1 : Math.max(1, skeletonCount)) : 0;

  return (
    <RdsBox {...rest} className={clsx(B, className)} aria-busy={loading || undefined}>
      <RdsBox className={`${B}__header`}>
        <RdsTypography component="h3" className={`${B}__title`}>
          {title}
        </RdsTypography>
        {subtitle && (
          <RdsTypography component="p" className={`${B}__subtitle`}>
            {subtitle}
          </RdsTypography>
        )}
      </RdsBox>
      <RdsDivider size="small" className={`${B}__divider`} />
      {rows.length > 0 && (
        <dl className={`${B}__list`} aria-label={title}>
          {rows.map((row, index) => (
            <div key={row.id ?? `${row.label}-${index}`} className={clsx(`${B}__row`, row.emphasis && `${B}__row--emphasis`)}>
              <dt className={`${B}__label`}>{row.label}</dt>
              <dd className={`${B}__value`}>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {placeholders > 0 && (
        <RdsBox className={`${B}__loading`} aria-hidden="true">
          {Array.from({ length: placeholders }, (_, index) => (
            <RdsBox key={index} className={`${B}__row`}>
              <RdsSkeleton variant="text" className={`${B}__skeleton-label`} />
              <RdsSkeleton variant="text" className={`${B}__skeleton-value`} />
            </RdsBox>
          ))}
        </RdsBox>
      )}
      <span role="status" className={`${B}__hidden`}>
        {loading ? labels.loading : ''}
      </span>
    </RdsBox>
  );
};

RdsCompAiSpecSheet.displayName = 'RdsCompAiSpecSheet';
export default RdsCompAiSpecSheet;
