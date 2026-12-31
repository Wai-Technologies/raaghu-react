import { useEffect, useId, useRef, useState, type HTMLAttributes, type Ref } from 'react';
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
  highConfidence: string;
  mediumConfidence: string;
  lowConfidence: string;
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
  alternative: 'Alternative',
  accepted: 'Recommendation accepted',
  highConfidence: 'High confidence',
  mediumConfidence: 'Medium confidence',
  lowConfidence: 'Low confidence',
};

const CONFIDENCE_LABEL_KEY: Record<
  RdsAiRecommendationConfidence,
  keyof Pick<RdsCompAiRecommendationCardLabels, 'highConfidence' | 'mediumConfidence' | 'lowConfidence'>
> = {
  high: 'highConfidence',
  medium: 'mediumConfidence',
  low: 'lowConfidence',
};

const CONFIDENCE_VALUE: Record<RdsAiRecommendationConfidence, number> = {
  high: 100,
  medium: 66,
  low: 33,
};

const RdsCompAiRecommendationCard = ({
  title,
  description,
  confidence = 'high',
  status = 'open',
  onAccept,
  onAlternative,
  labels: labelsProp,
  className,
  ref,
  ...rest
}: RdsCompAiRecommendationCardProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const titleId = useId();
  const confidenceId = useId();
  const statusRef = useRef<HTMLDivElement>(null);
  const decided = useRef(false);
  const [acceptPending, setAcceptPending] = useState(false);

  const confidenceLabel = labels[CONFIDENCE_LABEL_KEY[confidence]];
  const acceptLoading = status === 'accepting' || acceptPending;

  useEffect(() => {
    if (status !== 'accepted' || !decided.current) return;
    decided.current = false;
    if (document.activeElement === document.body) statusRef.current?.focus();
  }, [status]);

  const runAccept = () => {
    decided.current = true;
    const result = onAccept();
    if (!(result instanceof Promise)) return;
    setAcceptPending(true);
    result.finally(() => setAcceptPending(false));
  };

  if (status === 'accepted') {
    return (
      <RdsCard
        {...rest}
        ref={ref}
        variant="outlined"
        showIndicator={false}
        className={clsx(
          'rds-comp-ai-recommendation-card',
          'rds-comp-ai-recommendation-card--accepted',
          className,
        )}
      >
        <div
          ref={statusRef}
          className="rds-comp-ai-recommendation-card__confirmation"
          role="status"
          tabIndex={-1}
        >
          <CheckCircleOutlineIcon className="rds-comp-ai-recommendation-card__confirmation-icon" aria-hidden="true" />
          <RdsTypography component="span" className="rds-comp-ai-recommendation-card__confirmation-text">
            {labels.accepted}
          </RdsTypography>
        </div>
      </RdsCard>
    );
  }

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      className={clsx('rds-comp-ai-recommendation-card', className)}
      role="group"
      aria-labelledby={titleId}
      aria-busy={acceptLoading || undefined}
    >
      <div className="rds-comp-ai-recommendation-card__header">
        <span className="rds-comp-ai-recommendation-card__icon" aria-hidden="true">
          <LightbulbOutlinedIcon fontSize="inherit" />
        </span>
        <div className="rds-comp-ai-recommendation-card__heading">
          <RdsTypography component="div" id={titleId} className="rds-comp-ai-recommendation-card__title">
            {title}
          </RdsTypography>
          <RdsTypography component="div" className="rds-comp-ai-recommendation-card__description">
            {description}
          </RdsTypography>
        </div>
      </div>
      <div className="rds-comp-ai-recommendation-card__confidence" aria-labelledby={confidenceId}>
        <RdsTypography component="div" id={confidenceId} className="rds-comp-ai-recommendation-card__confidence-text">
          {confidenceLabel}
        </RdsTypography>
        <RdsProgress
          className="rds-comp-ai-recommendation-card__confidence-meter"
          shape="line"
          mode="determinate"
          value={CONFIDENCE_VALUE[confidence]}
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>
      <div className="rds-comp-ai-recommendation-card__actions">
        <RdsButton
          variant="outlined"
          size="small"
          textCase="unset"
          disabled={acceptLoading}
          onClick={onAlternative}
        >
          {labels.alternative}
        </RdsButton>
        <RdsButton
          variant="filled"
          size="small"
          textCase="unset"
          loading={acceptLoading}
          disabled={acceptLoading}
          onClick={runAccept}
        >
          {labels.accept}
        </RdsButton>
      </div>
    </RdsCard>
  );
};

RdsCompAiRecommendationCard.displayName = 'RdsCompAiRecommendationCard';
export default RdsCompAiRecommendationCard;