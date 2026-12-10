import type { ReactNode, Ref } from 'react';
import clsx from 'clsx';
import TrendingUp from '@mui/icons-material/TrendingUp';
import TrendingDown from '@mui/icons-material/TrendingDown';
import TrendingFlat from '@mui/icons-material/TrendingFlat';
import RdsCard, { type RdsCardProps } from '../../raaghu-elements/rds-card/rds-card';
import RdsStack from '../../raaghu-elements/rds-stack/rds-stack';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import { VisuallyHidden } from '../../raaghu-elements/shared/components/visually-hidden';
import './rds-comp-stat-card.scss';

export type RdsCompStatCardTrend = 'up' | 'down' | 'neutral';
export type RdsCompStatCardSize = 'small' | 'medium' | 'large';

export interface RdsCompStatCardProps
  extends Omit<
    RdsCardProps,
    | 'title'
    | 'subtitle'
    | 'cardSubtext'
    | 'description'
    | 'children'
    | 'icon'
    | 'changeIcon'
    | 'content'
    | 'showIndicator'
    | 'showTitle'
    | 'showSubtext'
    | 'showDescription'
    | 'showIcon'
  > {
  /** Text displayed above the main number (e.g. "Total revenue"). */
  label: string;
  /** The main statistic number, already formatted by the app (e.g. "$48,250"). */
  value: ReactNode;
  /** Controls the arrow icon and colour. Hidden when not set. */
  trend?: RdsCompStatCardTrend;
  /** Numeric percentage or value text next to the trend arrow (e.g. "12.5%"). */
  trendValue?: string;
  /** Small supporting text after the trend (e.g. "vs last month"). */
  caption?: string;
  /** Optional icon placed before the label at the top of the card. */
  icon?: ReactNode;
  /** When true, shows skeleton placeholders instead of content. @default false */
  loading?: boolean;
  /** Font size of the value element. @default 'medium' */
  size?: RdsCompStatCardSize;
  /** Ref forwarded to the root card element. */
  ref?: Ref<HTMLDivElement>;
}

const TREND_ICON = {
  up: TrendingUp,
  down: TrendingDown,
  neutral: TrendingFlat,
} as const;

const trendAnnouncement = (trend: RdsCompStatCardTrend, trendValue?: string): string => {
  if (trend === 'up') {
    return trendValue ? `Increased by ${trendValue}` : 'Increased';
  }
  if (trend === 'down') {
    return trendValue ? `Decreased by ${trendValue}` : 'Decreased';
  }
  return trendValue ? `Unchanged ${trendValue}` : 'Unchanged';
};

const RdsCompStatCard = ({
  label,
  value,
  trend,
  trendValue,
  caption,
  icon,
  loading = false,
  size = 'medium',
  className,
  sx,
  ref,
  ...rest
}: RdsCompStatCardProps) => {
  const rootClassName = clsx(
    'rds-comp-stat-card',
    `rds-comp-stat-card--${size}`,
    loading && 'rds-comp-stat-card--loading',
    className,
  );

  const TrendIcon = trend ? TREND_ICON[trend] : null;

  return (
    <RdsCard
      {...rest}
      ref={ref}
      className={rootClassName}
      sx={sx}
      showIndicator={false}
      showIcon={false}
      showTitle={false}
      showSubtext={false}
      showDescription={false}
      aria-busy={loading || undefined}
    >
      <RdsStack className="rds-comp-stat-card__body" direction="column" spacing={0}>
        {loading ? (
          <>
            <RdsStack
              className="rds-comp-stat-card__header"
              direction="row"
              spacing={0}
              alignItems="center"
            >
              {icon ? (
                <RdsSkeleton
                  className="rds-comp-stat-card__skeleton rds-comp-stat-card__skeleton--icon"
                  variant="circular"
                  width="var(--rds-size-lg)"
                  height="var(--rds-size-lg)"
                />
              ) : null}
              <RdsSkeleton
                className="rds-comp-stat-card__skeleton rds-comp-stat-card__skeleton--label"
                variant="text"
                width="40%"
              />
            </RdsStack>
            <RdsSkeleton
              className="rds-comp-stat-card__skeleton rds-comp-stat-card__skeleton--value"
              variant="text"
              width="55%"
            />
            <RdsSkeleton
              className="rds-comp-stat-card__skeleton rds-comp-stat-card__skeleton--trend"
              variant="text"
              width="70%"
            />
          </>
        ) : (
          <>
            <RdsStack
              className="rds-comp-stat-card__header"
              direction="row"
              spacing={0}
              alignItems="center"
            >
              {icon ? (
                <span className="rds-comp-stat-card__icon" aria-hidden="true">
                  {icon}
                </span>
              ) : null}
              <RdsTypography
                className="rds-comp-stat-card__label"
                variant="body2"
                component="p"
              >
                {label}
              </RdsTypography>
            </RdsStack>

            <RdsTypography
              className={clsx(
                'rds-comp-stat-card__value',
                `rds-comp-stat-card__value--${size}`,
              )}
              variant="inherit"
              component="p"
            >
              {value}
            </RdsTypography>

            {(trend || caption) ? (
              <RdsStack
                className="rds-comp-stat-card__meta"
                direction="row"
                spacing={0}
                alignItems="center"
                flexWrap="wrap"
              >
                {trend && TrendIcon ? (
                  <RdsStack
                    className={clsx(
                      'rds-comp-stat-card__trend',
                      `rds-comp-stat-card__trend--${trend}`,
                    )}
                    direction="row"
                    spacing={0}
                    alignItems="center"
                  >
                    <TrendIcon
                      className="rds-comp-stat-card__trend-icon"
                      aria-hidden="true"
                      fontSize="inherit"
                    />
                    {trendValue ? (
                      <RdsTypography
                        className="rds-comp-stat-card__trend-value"
                        variant="body2"
                        component="span"
                      >
                        {trendValue}
                      </RdsTypography>
                    ) : null}
                    <VisuallyHidden>{trendAnnouncement(trend, trendValue)}</VisuallyHidden>
                  </RdsStack>
                ) : null}
                {caption ? (
                  <RdsTypography
                    className="rds-comp-stat-card__caption"
                    variant="body2"
                    component="span"
                  >
                    {caption}
                  </RdsTypography>
                ) : null}
              </RdsStack>
            ) : null}
          </>
        )}
      </RdsStack>
    </RdsCard>
  );
};

RdsCompStatCard.displayName = 'RdsCompStatCard';
export default RdsCompStatCard;
