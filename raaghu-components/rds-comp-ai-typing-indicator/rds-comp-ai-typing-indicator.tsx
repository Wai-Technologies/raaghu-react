import type { Ref } from 'react';
import clsx from 'clsx';
import RdsBox, { type RdsBoxProps } from '../../raaghu-elements/rds-box/rds-box';
import './rds-comp-ai-typing-indicator.scss';

export interface RdsCompAiTypingIndicatorProps extends Omit<RdsBoxProps, 'children'> {
  variant?: 'bubble' | 'bare';
  size?: 'small' | 'medium' | 'large';
  label?: string;
  ref?: Ref<HTMLDivElement>;
}

const DOTS = [0, 1, 2];

const RdsCompAiTypingIndicator = ({
  variant = 'bubble',
  size = 'medium',
  label = 'Assistant is typing',
  className,
  ...rest
}: RdsCompAiTypingIndicatorProps) => (
  <RdsBox
    role="status"
    aria-label={label}
    {...rest}
    className={clsx(
      'rds-comp-ai-typing-indicator',
      `rds-comp-ai-typing-indicator--${variant}`,
      `rds-comp-ai-typing-indicator--${size}`,
      className,
    )}
  >
    <span className="rds-comp-ai-typing-indicator__label">{label}</span>
    {DOTS.map((dot) => (
      <span key={dot} className="rds-comp-ai-typing-indicator__dot" aria-hidden="true" />
    ))}
  </RdsBox>
);

RdsCompAiTypingIndicator.displayName = 'RdsCompAiTypingIndicator';
export default RdsCompAiTypingIndicator;
