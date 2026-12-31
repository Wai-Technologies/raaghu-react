import { useEffect, useId, useRef, useState, type HTMLAttributes, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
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
};

const EMPTY: Record<string, string[]> = {};

const SINGLE_ADVANCE_MS = 200;

const getSelectionMode = (flowStep: RdsCompAiQuestionFlowStep) => flowStep.selectionMode ?? 'single';

const formatStepOf = (template: string, current: number, total: number) =>
  template.replace('{current}', String(current)).replace('{total}', String(total));

const optionLabelText = (option: RdsCompAiQuestionFlowOption) =>
  option.description ? `${option.label}. ${option.description}` : option.label;

const QuestionFlowOptionList = ({
  step,
  selected,
  disabled,
  onToggle,
}: {
  step: RdsCompAiQuestionFlowStep;
  selected: string[];
  disabled: boolean;
  onToggle: (optionId: string, checked: boolean) => void;
}) => (
  <div className="rds-comp-ai-question-flow__option-list">
    {step.options.map((option) => (
      <RdsCheckbox
        key={option.id}
        className="rds-comp-ai-question-flow__option"
        label={optionLabelText(option)}
        disabled={disabled || option.disabled}
        checked={selected.includes(option.id)}
        onChange={(_, checked) => onToggle(option.id, checked)}
      />
    ))}
  </div>
);

const QuestionFlowFooter = ({
  stepIndex,
  isLast,
  mode,
  labels,
  completeLabel,
  submitting,
  onBack,
  onNext,
}: {
  stepIndex: number;
  isLast: boolean;
  mode: RdsCompAiQuestionFlowSelectionMode;
  labels: RdsCompAiQuestionFlowLabels;
  completeLabel: string;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
}) => {
  const showNext = mode === 'multiple';
  const nextLabel = isLast ? completeLabel || labels.submit : labels.next;

  return (
    <div className="rds-comp-ai-question-flow__footer">
      <RdsButton
        type="button"
        variant="transparent"
        textCase="unset"
        size="small"
        disabled={stepIndex === 0 || submitting}
        onClick={onBack}
      >
        {labels.back}
      </RdsButton>
      {showNext ? (
        <RdsButton
          type="button"
          variant="filled"
          textCase="unset"
          size="small"
          loading={submitting && isLast}
          disabled={submitting}
          onClick={onNext}
        >
          {nextLabel}
        </RdsButton>
      ) : null}
    </div>
  );
};

const RdsCompAiQuestionFlow = ({
  steps,
  defaultValue = EMPTY,
  defaultStepIndex = 0,
  onComplete,
  completeLabel = 'Submit',
  choice,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiQuestionFlowProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const interactive = onComplete !== undefined;
  const isReceipt = choice !== undefined;
  const total = steps.length;
  const [stepIndex, setStepIndex] = useState(() =>
    total > 0 ? Math.min(Math.max(0, defaultStepIndex), total - 1) : 0,
  );
  const [answers, setAnswers] = useState<Record<string, string[]>>(() => ({ ...defaultValue }));
  const [submitting, setSubmitting] = useState(false);
  const [singleAdvancing, setSingleAdvancing] = useState(false);
  const [errorText, setErrorText] = useState<string>();
  const optionsRef = useRef<HTMLDivElement>(null);
  const singleAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const questionId = useId();
  const safeIndex = total > 0 ? Math.min(stepIndex, total - 1) : 0;
  const step = steps[safeIndex];
  const progress = total > 0 ? ((safeIndex + 1) / total) * 100 : 0;

  useEffect(() => {
    setSingleAdvancing(false);
    if (singleAdvanceTimerRef.current) {
      clearTimeout(singleAdvanceTimerRef.current);
      singleAdvanceTimerRef.current = undefined;
    }
  }, [safeIndex]);

  useEffect(
    () => () => {
      if (singleAdvanceTimerRef.current) clearTimeout(singleAdvanceTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (isReceipt || !interactive || !step || singleAdvancing) return;
    optionsRef.current?.querySelector<HTMLElement>('input:not(:disabled)')?.focus();
  }, [safeIndex, isReceipt, interactive, step, singleAdvancing]);

  const currentSelection = step ? answers[step.id] ?? [] : [];

  const finish = async (finalAnswers: Record<string, string[]>) => {
    if (!onComplete) return;
    setSubmitting(true);
    setErrorText(undefined);
    try {
      await onComplete(finalAnswers);
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : String(error));
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
  };

  const goNext = () => {
    if (!step) return;
    const mode = getSelectionMode(step);
    const min = step.minSelections ?? 1;
    if (mode === 'multiple' && currentSelection.length < min) {
      setErrorText(`Select at least ${min} option${min === 1 ? '' : 's'}.`);
      return;
    }
    if (step.maxSelections !== undefined && currentSelection.length > step.maxSelections) {
      setErrorText(`Select at most ${step.maxSelections} options.`);
      return;
    }
    if (safeIndex < total - 1) {
      setStepIndex(safeIndex + 1);
      return;
    }
    void finish({ ...answers });
  };

  const goBack = () => {
    if (safeIndex > 0) setStepIndex(safeIndex - 1);
  };

  const onSingleChange = (_: unknown, value: string) => {
    if (!step || !interactive || submitting || singleAdvancing) return;
    const index = safeIndex;
    const stepId = step.id;
    const nextAnswers = { ...answers, [stepId]: [value] };
    setAnswers(nextAnswers);
    setSingleAdvancing(true);
    singleAdvanceTimerRef.current = setTimeout(() => {
      singleAdvanceTimerRef.current = undefined;
      setSingleAdvancing(false);
      if (index < total - 1) {
        setStepIndex(index + 1);
        return;
      }
      void finish(nextAnswers);
    }, SINGLE_ADVANCE_MS);
  };

  const onMultipleToggle = (optionId: string, checked: boolean) => {
    if (!step || !interactive || submitting) return;
    const prev = answers[step.id] ?? [];
    const next = checked ? [...prev, optionId] : prev.filter((id) => id !== optionId);
    if (step.maxSelections !== undefined && next.length > step.maxSelections) return;
    setAnswers((prev) => ({ ...prev, [step.id]: next }));
    setErrorText(undefined);
  };

  if (isReceipt) {
    return (
      <RdsCard
        {...rest}
        ref={ref}
        variant="outlined"
        showIndicator={false}
        showTitle={false}
        showSubtext={false}
        showDescription={false}
        showIcon={false}
        className={clsx('rds-comp-ai-question-flow', 'rds-comp-ai-question-flow--receipt', className)}
        sx={sx}
        data-state="receipt"
      >
        <div className="rds-comp-ai-question-flow__receipt">
          {steps.map((item) => {
            const ids = choice[item.id] ?? [];
            const answer = ids
              .map((id) => item.options.find((option) => option.id === id)?.label)
              .filter(Boolean)
              .join(', ');
            return (
              <div key={item.id} className="rds-comp-ai-question-flow__receipt-row">
                <RdsTypography component="p" className="rds-comp-ai-question-flow__receipt-question">
                  {item.question}
                </RdsTypography>
                <RdsTypography component="p" className="rds-comp-ai-question-flow__receipt-answer">
                  {answer || '—'}
                </RdsTypography>
              </div>
            );
          })}
        </div>
      </RdsCard>
    );
  }

  if (!step) return null;

  const mode = getSelectionMode(step);
  const isLast = safeIndex === total - 1;

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      showTitle={false}
      showSubtext={false}
      showDescription={false}
      showIcon={false}
      className={clsx('rds-comp-ai-question-flow', className)}
      sx={sx}
      data-state="open"
      aria-busy={submitting || singleAdvancing || undefined}
    >
      {interactive ? (
        <div className="rds-comp-ai-question-flow__meta">
          <RdsTypography component="span" className="rds-comp-ai-question-flow__counter">
            {formatStepOf(labels.stepOf, safeIndex + 1, total)}
          </RdsTypography>
          <RdsProgress
            className="rds-comp-ai-question-flow__progress"
            shape="line"
            mode="determinate"
            value={progress}
            aria-label={formatStepOf(labels.stepOf, safeIndex + 1, total)}
          />
        </div>
      ) : null}

      <RdsTypography component="h3" variant="h6" className="rds-comp-ai-question-flow__question" id={questionId}>
        {step.question}
      </RdsTypography>
      {step.description ? (
        <RdsTypography component="p" className="rds-comp-ai-question-flow__description">
          {step.description}
        </RdsTypography>
      ) : null}

      <div
        ref={optionsRef}
        className="rds-comp-ai-question-flow__options"
        role="group"
        aria-labelledby={questionId}
      >
        {mode === 'single' ? (
          <RdsRadio
            name={`${step.id}-choice`}
            value={currentSelection[0] ?? ''}
            onChange={onSingleChange}
            disabled={!interactive || submitting || singleAdvancing}
            options={step.options.map((option) => ({
              value: option.id,
              label: optionLabelText(option),
              disabled: option.disabled,
            }))}
          />
        ) : (
          <QuestionFlowOptionList
            step={step}
            selected={currentSelection}
            disabled={!interactive || submitting}
            onToggle={onMultipleToggle}
          />
        )}
      </div>

      {errorText ? (
        <RdsTypography component="p" className="rds-comp-ai-question-flow__error" role="alert">
          {errorText}
        </RdsTypography>
      ) : null}

      {interactive ? (
        <QuestionFlowFooter
          stepIndex={safeIndex}
          isLast={isLast}
          mode={mode}
          labels={labels}
          completeLabel={completeLabel}
          submitting={submitting}
          onBack={goBack}
          onNext={goNext}
        />
      ) : null}
    </RdsCard>
  );
};

RdsCompAiQuestionFlow.displayName = 'RdsCompAiQuestionFlow';
export default RdsCompAiQuestionFlow;