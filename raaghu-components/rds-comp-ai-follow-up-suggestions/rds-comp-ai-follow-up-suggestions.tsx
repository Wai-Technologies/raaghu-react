import type { HTMLAttributes, Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsStack from '../../raaghu-elements/rds-stack/rds-stack';
import './rds-comp-ai-follow-up-suggestions.scss';

export interface RdsAiSuggestion {
  id: string;
  title: string;
  prompt: string;
  label?: string;
}

export interface RdsCompAiFollowUpSuggestionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  suggestions: RdsAiSuggestion[];
  onSuggestionClick: (suggestion: RdsAiSuggestion) => void;
  variant?: 'pills' | 'list';
  scrollable?: boolean;
  selectedId?: string;
  disabled?: boolean;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const RdsCompAiFollowUpSuggestions = ({
  suggestions,
  onSuggestionClick,
  variant = 'pills',
  scrollable = false,
  selectedId,
  disabled,
  className,
  ...rest
}: RdsCompAiFollowUpSuggestionsProps) => {
  if (!suggestions.length) return null;
  const pills = variant === 'pills';

  return (
    <RdsStack
      role="group"
      aria-label="Follow-up suggestions"
      {...rest}
      direction={pills ? 'row' : 'column'}
      className={clsx(
        'rds-comp-ai-follow-up',
        `rds-comp-ai-follow-up--${variant}`,
        pills && scrollable && 'rds-comp-ai-follow-up--scrollable',
        className,
      )}
    >
      {suggestions.map((suggestion) => (
        <RdsButton
          key={suggestion.id}
          className="rds-comp-ai-follow-up__item"
          variant="outlined"
          shape={pills ? 'pill' : 'rectangle'}
          size="small"
          textCase="unset"
          selected={selectedId === undefined ? undefined : suggestion.id === selectedId}
          disabled={disabled}
          onClick={() => onSuggestionClick(suggestion)}
        >
          {suggestion.label && <span className="rds-comp-ai-follow-up__label">{suggestion.label}</span>}
          {suggestion.title}
        </RdsButton>
      ))}
    </RdsStack>
  );
};

RdsCompAiFollowUpSuggestions.displayName = 'RdsCompAiFollowUpSuggestions';
export default RdsCompAiFollowUpSuggestions;
