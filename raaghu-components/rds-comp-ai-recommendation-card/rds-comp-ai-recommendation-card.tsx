import { useId, useState, type HTMLAttributes, type MouseEvent, type Ref } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsProgress from '../../raaghu-elements/rds-progress/rds-progress';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-recommendation-card.scss';

export type RdsAiRecommendationConfidence = 'high' | 'medium' | 'low';

export type RdsAiRecommendationStatus = 'open' | 'accepting' | 'accepted';

export interface RdsCompAiRecommendationCardLabels {
  accept: string;
  alternative: string;
  accepted: string;
  high: string;
  medium: string;
  low: string;
}

type Decision = () => void | Promise<void>;

export interface RdsCompAiRecommendationCardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title' | 'content'> {
  title: string;
  description: string;
  confidence?: RdsAiRecommendationConfidence;
  status?: RdsAiRecommendationStatus;
  onAccept: Decision;
  onAlternative: Decision;
  labels?: Partial<RdsCompAiRecommendationCardLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiRecommendationCardLabels = {
  accept: 'Accept',
  alternative: 'Alternatives',
  accepted: 'Recommendation accepted',
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
};

const CONFIDENCE_VALUE: Record<RdsAiRecommendationConfidence, number> = {
  high: 100,
  medium: 66,
  low: 33,
};

const B = 'rds-comp-ai-recommendation-card';

const RdsCompAiRecommendationCard = ({
  title,
  description,
  confidence = 'high',
  status = 'open',
  onAccept,
  onAlternative,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiRecommendationCardProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const accepted = status === 'accepted';
  const loading = !accepted && (status === 'accepting' || pending);

  const runAccept = (event: MouseEvent<HTMLElement>) => {
    event.currentTarget.closest<HTMLElement>(`.${B}`)?.focus();
    const result = onAccept();
    if (!(result instanceof Promise)) return;
    setPending(true);
    const stop = () => setPending(false);
    result.then(stop, stop);
  };

  return (
    <RdsCard
      {...rest}
      variant="outlined"
      showIndicator={false}
      className={clsx(B, accepted && `${B}--accepted`, className)}
      role="group"
      tabIndex={-1}
      aria-label={accepted ? labels.accepted : undefined}
      aria-labelledby={accepted ? undefined : titleId}
      aria-busy={loading || undefined}
    >
      <div className={`${B}__confirmation`} role="status">
        {accepted && (
          <>
            <CheckCircleOutlineIcon className={`${B}__confirmation-icon`} aria-hidden="true" />
            <RdsTypography component="span" className={`${B}__confirmation-text`}>
              {labels.accepted}
            </RdsTypography>
          </>
        )}
      </div>
      {!accepted && (
        <>
          <div className={`${B}__header`}>
            <span className={`${B}__icon`} aria-hidden="true">
              <LightbulbOutlinedIcon fontSize="inherit" />
            </span>
            <div className={`${B}__heading`}>
              <RdsTypography component="div" id={titleId} className={`${B}__title`}>
                {title}
              </RdsTypography>
              <RdsTypography component="div" className={`${B}__description`}>
                {description}
              </RdsTypography>
            </div>
          </div>
          <div className={`${B}__confidence`}>
            <RdsTypography component="div" className={`${B}__confidence-text`}>
              {labels[confidence]}
            </RdsTypography>
            <RdsProgress
              className={`${B}__confidence-meter`}
              shape="line"
              mode="determinate"
              value={CONFIDENCE_VALUE[confidence]}
              aria-hidden="true"
              tabIndex={-1}
            />
          </div>
          <div className={`${B}__actions`}>
            <RdsButton variant="outlined" size="small" textCase="unset" disabled={loading} onClick={onAlternative}>
              {labels.alternative}
            </RdsButton>
            <RdsButton variant="filled" size="small" textCase="unset" loading={loading} disabled={loading} onClick={runAccept}>
              {labels.accept}
            </RdsButton>
          </div>
        </>
      )}
    </RdsCard>
  );
};

RdsCompAiRecommendationCard.displayName = 'RdsCompAiRecommendationCard';
export default RdsCompAiRecommendationCard;
