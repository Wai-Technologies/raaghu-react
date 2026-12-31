import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsTag from '../../raaghu-elements/rds-tag/rds-tag';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsCompAiFollowUpSuggestions, {
  type RdsAiSuggestion,
} from '../rds-comp-ai-follow-up-suggestions/rds-comp-ai-follow-up-suggestions';
import './rds-comp-ai-guardrail-notice.scss';

export interface RdsCompAiGuardrailNoticeLabels {
  policy: string;
  tryInstead: string;
}

export interface RdsCompAiGuardrailNoticeProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title' | 'content'> {
  title: string;
  description: ReactNode;
  policy?: string;
  alternatives?: RdsAiSuggestion[];
  onAlternativeClick?: (alternative: RdsAiSuggestion) => void;
  labels?: Partial<RdsCompAiGuardrailNoticeLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiGuardrailNoticeLabels = {
  policy: 'Policy',
  tryInstead: 'Try instead',
};

const RdsCompAiGuardrailNotice = ({
  title,
  description,
  policy,
  alternatives,
  onAlternativeClick,
  labels: labelsProp,
  className,
  ref,
  ...rest
}: RdsCompAiGuardrailNoticeProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const titleId = useId();
  const tryInsteadId = useId();

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      className={clsx('rds-comp-ai-guardrail-notice', className)}
      role="group"
      aria-labelledby={titleId}
    >
      <div className="rds-comp-ai-guardrail-notice__body" role="status">
        <span className="rds-comp-ai-guardrail-notice__icon">
          <ShieldOutlinedIcon aria-hidden="true" />
        </span>
        <div className="rds-comp-ai-guardrail-notice__content">
          <RdsTypography component="div" id={titleId} className="rds-comp-ai-guardrail-notice__title">
            {title}
          </RdsTypography>
          <RdsTypography component="div" className="rds-comp-ai-guardrail-notice__text">
            {description}
          </RdsTypography>
          {policy && (
            <RdsTag
              className="rds-comp-ai-guardrail-notice__policy"
              size="small"
              variant="outlined"
              label={`${labels.policy}: ${policy}`}
            />
          )}
        </div>
      </div>
      {!!alternatives?.length && (
        <div>
          <RdsTypography component="div" id={tryInsteadId} className="rds-comp-ai-guardrail-notice__heading">
            {labels.tryInstead}
          </RdsTypography>
          <RdsCompAiFollowUpSuggestions
            aria-label={undefined}
            aria-labelledby={tryInsteadId}
            suggestions={alternatives}
            onSuggestionClick={(alternative) => onAlternativeClick?.(alternative)}
            disabled={!onAlternativeClick}
          />
        </div>
      )}
    </RdsCard>
  );
};

RdsCompAiGuardrailNotice.displayName = 'RdsCompAiGuardrailNotice';
export default RdsCompAiGuardrailNotice;
