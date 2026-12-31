import { useId, useState, type HTMLAttributes, type Ref } from 'react';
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
  selectOne: string;
  selectAtLeast: string;
  selectAtMost: string;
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
  selectAtMost: 'Select at most {max} options.',
};

const EMPTY: Record<string, string[]> = {};

const getSelectionMode = (flowStep: RdsCompAiQuestionFlowStep) => flowStep.selectionMode ?? 'single';

const formatLabel = (template: string, values: Record<string, string>) =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replace(`{${key}}`, value),
    template,
  );

const RdsCompAiQuestionFlow = ({
  steps,
  defaultValue = EMPTY,
  defaultStepIndex = 0,
  onComplete,
  completeLabel,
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
  const flowId = useId();
  const questionId = useId();
  const total = steps.length;
  const [stepIndex, setStepIndex] = useState(() =>
    total > 0 ? Math.min(Math.max(0, defaultStepIndex), total - 1) : 0,
  );
  const [answers, setAnswers] = useState<Record<string, string[]>>(() => ({ ...defaultValue }));
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string>();

  const safeIndex = total > 0 ? Math.min(stepIndex, total - 1) : 0;
  const step = steps[safeIndex];
  const progress = total > 0 ? ((safeIndex + 1) / total) * 100 : 0;
  const currentSelection = step ? answers[step.id] ?? [] : [];
  const radioName = step ? `${flowId}-${step.id}` : flowId;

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

  const validateSelection = (mode: RdsCompAiQuestionFlowSelectionMode) => {
    const min = mode === 'single' ? 1 : (step?.minSelections ?? 1);
    if (currentSelection.length < min) {
      setErrorText(
        mode === 'single'
          ? labels.selectOne
          : formatLabel(labels.selectAtLeast, { min: String(min) }),
      );
      return false;
    }
    if (step?.maxSelections !== undefined && currentSelection.length > step.maxSelections) {
      setErrorText(formatLabel(labels.selectAtMost, { max: String(step.maxSelections) }));
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (!step) return;
    const mode = getSelectionMode(step);
    if (!validateSelection(mode)) return;
    if (safeIndex < total - 1) {
      setStepIndex(safeIndex + 1);
      return;
    }
    void finish({ ...answers });
  };

  const goBack = () => {
    if (safeIndex > 0) {
      setErrorText(undefined);
      setStepIndex(safeIndex - 1);
    }
  };

  const onSingleChange = (_: unknown, value: string) => {
    if (!step || !interactive || submitting) return;
    setAnswers((prev) => ({ ...prev, [step.id]: [value] }));
    setErrorText(undefined);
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
  const submitLabel = completeLabel ?? labels.submit;
  const nextLabel = isLast ? submitLabel : labels.next;
  const controlsDisabled = !interactive || submitting;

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
      aria-busy={submitting || undefined}
    >
      {interactive ? (
        <div className="rds-comp-ai-question-flow__meta">
          <RdsTypography component="span" className="rds-comp-ai-question-flow__counter">
            {formatLabel(labels.stepOf, { current: String(safeIndex + 1), total: String(total) })}
          </RdsTypography>
          <RdsProgress
            className="rds-comp-ai-question-flow__progress"
            shape="line"
            mode="determinate"
            value={progress}
            aria-label={formatLabel(labels.stepOf, { current: String(safeIndex + 1), total: String(total) })}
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

      <div className="rds-comp-ai-question-flow__options" role="group" aria-labelledby={questionId}>
        <div className="rds-comp-ai-question-flow__option-list">
          {step.options.map((option) => {
            const descriptionId = option.description ? `${flowId}-${option.id}-desc` : undefined;
            return (
              <div key={option.id} className="rds-comp-ai-question-flow__option-row">
                {mode === 'single' ? (
                  <RdsRadio
                    name={radioName}
                    value={currentSelection[0] ?? ''}
                    onChange={onSingleChange}
                    disabled={controlsDisabled || option.disabled}
                    options={[{ value: option.id, label: option.label, disabled: option.disabled }]}
                    slotProps={{
                      radio: descriptionId ? { inputProps: { 'aria-describedby': descriptionId } } : undefined,
                    }}
                  />
                ) : (
                  <RdsCheckbox
                    className="rds-comp-ai-question-flow__option"
                    label={option.label}
                    disabled={controlsDisabled || option.disabled}
                    checked={currentSelection.includes(option.id)}
                    onChange={(_, checked) => onMultipleToggle(option.id, checked)}
                    slotProps={
                      descriptionId
                        ? { input: { 'aria-describedby': descriptionId } }
                        : undefined
                    }
                  />
                )}
                {option.description ? (
                  <RdsTypography
                    component="p"
                    id={descriptionId}
                    className="rds-comp-ai-question-flow__option-description"
                  >
                    {option.description}
                  </RdsTypography>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {errorText ? (
        <RdsTypography component="p" className="rds-comp-ai-question-flow__error" role="alert">
          {errorText}
        </RdsTypography>
      ) : null}

      {interactive ? (
        <div className="rds-comp-ai-question-flow__footer">
          <RdsButton
            type="button"
            variant="transparent"
            textCase="unset"
            size="small"
            disabled={safeIndex === 0 || submitting}
            onClick={goBack}
          >
            {labels.back}
          </RdsButton>
          <RdsButton
            type="button"
            variant="filled"
            textCase="unset"
            size="small"
            loading={submitting && isLast}
            disabled={submitting}
            onClick={goNext}
          >
            {nextLabel}
          </RdsButton>
        </div>
      ) : null}
    </RdsCard>
  );
};

RdsCompAiQuestionFlow.displayName = 'RdsCompAiQuestionFlow';
export default RdsCompAiQuestionFlow;