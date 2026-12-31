import { useId, type HTMLAttributes, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-context-breakdown.scss';

const DEFAULT_WARNING_THRESHOLD = 0.85;

export type RdsCompAiContextBreakdownSegmentColor =
  | 'neutral'
  | 'neutral-muted'
  | 'primary-muted'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'info';

const SEGMENT_COLOR_CYCLE: RdsCompAiContextBreakdownSegmentColor[] = [
  'neutral',
  'neutral-muted',
  'primary-muted',
  'primary',
  'info',
  'secondary',
  'tertiary',
];

export interface RdsCompAiContextBreakdownSegment {
  label: string;
  tokens: number;
  color?: RdsCompAiContextBreakdownSegmentColor;
}

export interface RdsCompAiContextBreakdownLabels {
  title: string;
  headroom: string;
  nearLimit: string;
  overLimit: string;
}

export interface RdsCompAiContextBreakdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  segments: readonly RdsCompAiContextBreakdownSegment[];
  limit: number;
  labels?: Partial<RdsCompAiContextBreakdownLabels>;
  warningThreshold?: number;
  ref?: Ref<HTMLDivElement>;
  sx?: SxProps<Theme>;
}

const DEFAULT_LABELS: RdsCompAiContextBreakdownLabels = {
  title: 'Context',
  headroom: 'Headroom',
  nearLimit: 'Near the limit',
  overLimit: 'Over the limit',
};

const formatTokens = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 0 });

const RdsCompAiContextBreakdown = ({
  segments,
  limit,
  labels: labelsProp,
  warningThreshold = DEFAULT_WARNING_THRESHOLD,
  className,
  ref,
  sx,
  ...rest
}: RdsCompAiContextBreakdownProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const titleId = useId();

  const parts = segments.map((segment, index) => ({
    label: segment.label,
    tokens: Math.max(0, segment.tokens),
    color: segment.color ?? SEGMENT_COLOR_CYCLE[index % SEGMENT_COLOR_CYCLE.length],
  }));
  const used = parts.reduce((sum, part) => sum + part.tokens, 0);
  const hasLimit = limit > 0;
  const overLimit = hasLimit && used > limit;
  const nearLimit = hasLimit && !overLimit && used / limit >= warningThreshold;
  const warning = overLimit ? labels.overLimit : nearLimit ? labels.nearLimit : undefined;
  const rows = [...parts, { label: labels.headroom, tokens: Math.max(0, limit - used), color: 'headroom' }];

  return (
    <RdsBox
      {...rest}
      ref={ref}
      className={clsx(
        'rds-comp-ai-context-breakdown',
        overLimit && 'rds-comp-ai-context-breakdown--over-limit',
        nearLimit && 'rds-comp-ai-context-breakdown--near-limit',
        className,
      )}
      sx={sx}
      role="group"
      aria-labelledby={titleId}
    >
      <RdsTypography id={titleId} component="p" className="rds-comp-ai-context-breakdown__title">
        <span className="rds-comp-ai-context-breakdown__title-text">{labels.title}</span>
        <span className="rds-comp-ai-context-breakdown__summary">
          {hasLimit ? `${formatTokens(used)} / ${formatTokens(limit)}` : formatTokens(used)}
        </span>
      </RdsTypography>

      {warning && (
        <RdsTypography component="p" className="rds-comp-ai-context-breakdown__warning">
          {warning}
        </RdsTypography>
      )}

      <RdsBox className="rds-comp-ai-context-breakdown__bar" aria-hidden="true">
        {hasLimit &&
          parts.map((part, index) => (
            <RdsBox
              component="span"
              key={index}
              className={`rds-comp-ai-context-breakdown__bar-segment rds-comp-ai-context-breakdown__tone--${part.color}`}
              style={{ flexBasis: `${(part.tokens / limit) * 100}%` }}
            />
          ))}
      </RdsBox>

      <RdsBox component="ul" className="rds-comp-ai-context-breakdown__legend">
        {rows.map((row, index) => (
          <RdsBox component="li" key={index} className="rds-comp-ai-context-breakdown__legend-item">
            <RdsBox
              component="span"
              className={`rds-comp-ai-context-breakdown__legend-swatch rds-comp-ai-context-breakdown__tone--${row.color}`}
              aria-hidden="true"
            />
            <RdsTypography component="span" className="rds-comp-ai-context-breakdown__legend-label">
              {row.label}
            </RdsTypography>
            <RdsTypography component="span" className="rds-comp-ai-context-breakdown__legend-value">
              {formatTokens(row.tokens)}
            </RdsTypography>
          </RdsBox>
        ))}
      </RdsBox>
    </RdsBox>
  );
};

RdsCompAiContextBreakdown.displayName = 'RdsCompAiContextBreakdown';
export default RdsCompAiContextBreakdown;
