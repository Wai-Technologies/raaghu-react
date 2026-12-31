import { useEffect, useId, useRef, useState, type HTMLAttributes, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsCheckbox from '../../raaghu-elements/rds-checkbox/rds-checkbox';
import RdsProgress from '../../raaghu-elements/rds-progress/rds-progress';
import RdsRadio from '../../raaghu-elements/rds-radio/rds-radio';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-question-flow.scss';

export type RdsCompAiQuestionFlowSelectionMode = 'single' | 'multiple';

export interface RdsCompAiQuestionFlowOption {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RdsCompAiQuestionFlowStep {
  id: string;
  question: string;
  description?: string;
  options: RdsCompAiQuestionFlowOption[];
  selectionMode?: RdsCompAiQuestionFlowSelectionMode;
  minSelections?: number;
  maxSelections?: number;
}

export interface RdsCompAiQuestionFlowLabels {
  back: string;
  next: string;
  submit: string;
  stepOf: string;
  selectOne: string;
  selectAtLeast: string;
}

export interface RdsCompAiQuestionFlowProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'content' | 'defaultValue'> {
  steps: RdsCompAiQuestionFlowStep[];
  defaultValue?: Record<string, string[]>;
  defaultStepIndex?: number;
  onComplete?: (answers: Record<string, string[]>) => void | Promise<void>;
  completeLabel?: string;
  choice?: Record<string, string[]>;
  labels?: Partial<RdsCompAiQuestionFlowLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiQuestionFlowLabels = {
  back: 'Back',
  next: 'Next',
  submit: 'Submit',
  stepOf: '{current} of {total}',
  selectOne: 'Select an option.',
  selectAtLeast: 'Select at least {min} option(s).',
};

const RdsCompAiQuestionFlow = ({
  steps,
  defaultValue,
  defaultStepIndex = 0,
  onComplete,
  completeLabel,
  choice,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiQuestionFlowProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const flowId = useId();
  const questionId = useId();
  const counterId = useId();
  const questionRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [stepIndex, setStepIndex] = useState(defaultStepIndex);
  const [answers, setAnswers] = useState<Record<string, string[]>>(defaultValue ?? {});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorText, setErrorText] = useState<string>();

  const total = steps.length;
  const index = Math.max(0, Math.min(stepIndex, total - 1));
  const step = steps[index];
  const summary = choice ?? (submitted ? answers : undefined);
  const shownIndex = useRef(index);

  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    questionRef.current?.focus();
  }, [index]);

  useEffect(() => {
    if (submitted) summaryRef.current?.focus();
  }, [submitted]);

  const card = {
    ...rest,
    variant: 'outlined' as const,
    showIndicator: false,
    showSubtext: false,
    showDescription: false,
    showIcon: false,
    className: clsx('rds-comp-ai-question-flow', className),
  };

  if (summary) {
    return (
      <RdsCard {...card} data-state="receipt">
        <RdsBox ref={summaryRef} className="rds-comp-ai-question-flow__receipt" tabIndex={-1}>
          {steps.map((item) => (
            <RdsBox key={item.id}>
              <RdsTypography component="p" className="rds-comp-ai-question-flow__muted">
                {item.question}
              </RdsTypography>
              <RdsTypography component="p" className="rds-comp-ai-question-flow__text">
                {item.options
                  .filter((option) => summary[item.id]?.includes(option.id))
                  .map((option) => option.label)
                  .join(', ') || '—'}
              </RdsTypography>
            </RdsBox>
          ))}
        </RdsBox>
      </RdsCard>
    );
  }

  if (!step) return null;

  const multiple = step.selectionMode === 'multiple';
  const selected = answers[step.id] ?? [];
  const atLimit = step.maxSelections !== undefined && selected.length >= step.maxSelections;
  const isLast = index === total - 1;
  const disabled = !onComplete || submitting;
  const position = labels.stepOf.replace('{current}', String(index + 1)).replace('{total}', String(total));

  const select = (ids: string[]) => {
    setAnswers((prev) => ({ ...prev, [step.id]: ids }));
    setErrorText(undefined);
  };

  const goTo = (next: number) => {
    setErrorText(undefined);
    setStepIndex(next);
  };

  const submit = async () => {
    setSubmitting(true);
    setErrorText(undefined);
    try {
      await onComplete?.({ ...answers });
      setSubmitted(true);
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : String(error));
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => {
    const min = multiple ? (step.minSelections ?? 1) : 1;
    if (selected.length < min) {
      setErrorText(multiple ? labels.selectAtLeast.replace('{min}', String(min)) : labels.selectOne);
    } else if (isLast) {
      void submit();
    } else {
      goTo(index + 1);
    }
  };

  return (
    <RdsCard {...card} data-state="open" aria-busy={submitting || undefined}>
      {onComplete && (
        <RdsBox className="rds-comp-ai-question-flow__meta">
          <RdsTypography component="span" id={counterId} className="rds-comp-ai-question-flow__muted">
            {position}
          </RdsTypography>
          <RdsProgress shape="line" mode="determinate" value={((index + 1) / total) * 100} aria-label={position} />
        </RdsBox>
      )}
      <RdsTypography
        component="h3"
        variant="h6"
        ref={questionRef}
        id={questionId}
        tabIndex={-1}
        aria-describedby={onComplete ? counterId : undefined}
        className="rds-comp-ai-question-flow__question"
      >
        {step.question}
      </RdsTypography>
      {step.description && (
        <RdsTypography component="p" className="rds-comp-ai-question-flow__muted">
          {step.description}
        </RdsTypography>
      )}
      <RdsBox className="rds-comp-ai-question-flow__options">
        {multiple ? (
          <RdsBox className="rds-comp-ai-question-flow__list" role="group" aria-labelledby={questionId}>
            {step.options.map((option) => {
              const checked = selected.includes(option.id);
              const descriptionId = option.description ? `${flowId}-${option.id}` : undefined;
              return (
                <RdsBox key={option.id}>
                  <RdsCheckbox
                    label={option.label}
                    checked={checked}
                    disabled={disabled || option.disabled || (atLimit && !checked)}
                    onChange={(_, next) =>
                      select(next ? [...selected, option.id] : selected.filter((id) => id !== option.id))
                    }
                    slotProps={{ input: { 'aria-describedby': descriptionId } }}
                  />
                  {option.description && (
                    <RdsTypography component="p" id={descriptionId} className="rds-comp-ai-question-flow__hint">
                      {option.description}
                    </RdsTypography>
                  )}
                </RdsBox>
              );
            })}
          </RdsBox>
        ) : (
          <RdsRadio
            key={step.id}
            name={`${flowId}-${step.id}`}
            aria-labelledby={questionId}
            value={selected[0] ?? ''}
            onChange={(_, value) => select([value])}
            disabled={disabled}
            options={step.options.map(({ id, label, description, disabled: optionDisabled }) => ({
              value: id,
              label,
              description,
              disabled: optionDisabled,
            }))}
          />
        )}
      </RdsBox>
      {errorText && (
        <RdsTypography component="p" className="rds-comp-ai-question-flow__error" role="alert">
          {errorText}
        </RdsTypography>
      )}
      {onComplete && (
        <RdsBox className="rds-comp-ai-question-flow__footer">
          <RdsButton
            variant="transparent"
            textCase="unset"
            size="small"
            disabled={index === 0 || submitting}
            onClick={() => goTo(index - 1)}
          >
            {labels.back}
          </RdsButton>
          <RdsButton
            variant="filled"
            textCase="unset"
            size="small"
            loading={submitting}
            disabled={submitting}
            onClick={goNext}
          >
            {isLast ? (completeLabel ?? labels.submit) : labels.next}
          </RdsButton>
        </RdsBox>
      )}
    </RdsCard>
  );
};

RdsCompAiQuestionFlow.displayName = 'RdsCompAiQuestionFlow';
export default RdsCompAiQuestionFlow;
