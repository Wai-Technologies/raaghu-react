import { useId, useMemo, type CSSProperties, type HTMLAttributes, type Ref } from 'react';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import VisuallyHidden from '../../raaghu-elements/shared/components/visually-hidden';
import './rds-comp-ai-context-breakdown.scss';

const DEFAULT_WARNING_THRESHOLD = 0.85;
const MIN_BAR_SLICE_PERCENT = 0.5;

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
  const summaryId = useId();

  const resolved = useMemo(() => {
    const safeSegments = segments.map((segment, index) => ({
      ...segment,
      tokens: Math.max(0, segment.tokens),
      color: segment.color ?? SEGMENT_COLOR_CYCLE[index % SEGMENT_COLOR_CYCLE.length],
    }));
    const used = safeSegments.reduce((sum, segment) => sum + segment.tokens, 0);
    const headroom = Math.max(0, limit - used);
    const pressureLimit = limit > 0 ? limit : 0;
    const barDenominator = pressureLimit > 0 ? pressureLimit : 1;
    const barSlices = safeSegments
      .map((segment) => {
        const share = (segment.tokens / barDenominator) * 100;
        return { ...segment, share };
      })
      .filter(
        (segment) =>
          segment.tokens > 0 && segment.share >= MIN_BAR_SLICE_PERCENT,
      );

    const ratio = pressureLimit > 0 ? used / pressureLimit : 0;
    const overLimit = pressureLimit > 0 && used > pressureLimit;
    const nearLimit = !overLimit && pressureLimit > 0 && ratio >= warningThreshold;

    const summaryText =
      pressureLimit > 0
        ? `${formatTokens(used)} / ${formatTokens(pressureLimit)}`
        : `${formatTokens(used)}`;

    const plainSummary = [
      labels.title,
      summaryText,
      ...safeSegments.map((segment) => `${segment.label}: ${formatTokens(segment.tokens)}`),
      `${labels.headroom}: ${formatTokens(headroom)}`,
    ].join('. ');

    return {
      safeSegments,
      used,
      headroom,
      barSlices,
      overLimit,
      nearLimit,
      summaryText,
      plainSummary,
    };
  }, [labels.headroom, labels.title, limit, segments, warningThreshold]);

  return (
    <Box
      {...rest}
      ref={ref}
      component="div"
      className={clsx(
        'rds-comp-ai-context-breakdown',
        resolved.overLimit && 'rds-comp-ai-context-breakdown--over-limit',
        resolved.nearLimit && 'rds-comp-ai-context-breakdown--near-limit',
        className,
      )}
      sx={sx}
      role="group"
      aria-labelledby={summaryId}
    >
      <div className="rds-comp-ai-context-breakdown__header">
        <RdsTypography
          id={summaryId}
          component="p"
          className="rds-comp-ai-context-breakdown__title"
        >
          <span className="rds-comp-ai-context-breakdown__title-text">{labels.title}</span>
          <span className="rds-comp-ai-context-breakdown__summary">{resolved.summaryText}</span>
        </RdsTypography>
      </div>

      <div className="rds-comp-ai-context-breakdown__bar" role="presentation" aria-hidden="true">
        {resolved.barSlices.map((segment, index) => (
          <span
            key={`bar-${index}-${segment.label}`}
            className={clsx(
              'rds-comp-ai-context-breakdown__bar-segment',
              `rds-comp-ai-context-breakdown__bar-segment--${segment.color}`,
            )}
            style={
              {
                '--rds-comp-ai-context-breakdown-segment-flex': String(segment.share),
              } as CSSProperties
            }
          />
        ))}
      </div>

      <ul className="rds-comp-ai-context-breakdown__legend">
        {resolved.safeSegments.map((segment, index) => (
          <li key={`legend-${index}-${segment.label}`} className="rds-comp-ai-context-breakdown__legend-item">
            <span
              className={clsx(
                'rds-comp-ai-context-breakdown__legend-swatch',
                `rds-comp-ai-context-breakdown__legend-swatch--${segment.color}`,
              )}
              aria-hidden="true"
            />
            <RdsTypography component="span" className="rds-comp-ai-context-breakdown__legend-label">
              {segment.label}
            </RdsTypography>
            <RdsTypography component="span" className="rds-comp-ai-context-breakdown__legend-value">
              {formatTokens(segment.tokens)}
            </RdsTypography>
          </li>
        ))}
        <li className="rds-comp-ai-context-breakdown__legend-item rds-comp-ai-context-breakdown__legend-item--headroom">
          <span
            className="rds-comp-ai-context-breakdown__legend-swatch rds-comp-ai-context-breakdown__legend-swatch--headroom"
            aria-hidden="true"
          />
          <RdsTypography component="span" className="rds-comp-ai-context-breakdown__legend-label">
            {labels.headroom}
          </RdsTypography>
          <RdsTypography component="span" className="rds-comp-ai-context-breakdown__legend-value">
            {formatTokens(resolved.headroom)}
          </RdsTypography>
        </li>
      </ul>

      <VisuallyHidden>
        <p>{resolved.plainSummary}</p>
        {resolved.safeSegments.map((segment, index) => (
          <meter
            key={`meter-${index}-${segment.label}`}
            min={0}
            max={limit > 0 ? limit : Math.max(resolved.used, segment.tokens, 1)}
            value={segment.tokens}
            aria-label={`${segment.label}: ${formatTokens(segment.tokens)} tokens`}
          >
            {segment.label} {formatTokens(segment.tokens)}
          </meter>
        ))}
      </VisuallyHidden>
    </Box>
  );
};

RdsCompAiContextBreakdown.displayName = 'RdsCompAiContextBreakdown';
export default RdsCompAiContextBreakdown;