import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { ButtonBase, CircularProgress } from '@mui/material';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCheckbox from '../../raaghu-elements/rds-checkbox/rds-checkbox';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-option-list.scss';

export interface RdsCompAiOptionListOption {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RdsCompAiOptionListProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue'> {
  options: readonly RdsCompAiOptionListOption[];
  selectionMode?: 'single' | 'multiple';
  defaultValue?: readonly string[];
  minSelections?: number;
  maxSelections?: number;
  onConfirm?: (ids: string[]) => void | Promise<void>;
  confirmLabel?: string;
  choice?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  emptyChoiceLabel?: string;
  ref?: Ref<HTMLDivElement>;
}

const OptionText = ({ option }: { option: RdsCompAiOptionListOption }) => (
  <RdsBox component="span" className="rds-comp-ai-option-list__text">
    <RdsTypography component="span" className="rds-comp-ai-option-list__label">
      {option.label}
    </RdsTypography>
    {option.description ? (
      <RdsTypography component="span" className="rds-comp-ai-option-list__description">
        {option.description}
      </RdsTypography>
    ) : null}
  </RdsBox>
);

const RdsCompAiOptionList = ({
  options,
  selectionMode = 'single',
  defaultValue,
  minSelections = 1,
  maxSelections,
  onConfirm,
  confirmLabel = 'Confirm',
  choice,
  onSelectionChange,
  emptyChoiceLabel = 'Nothing selected',
  className,
  ref,
  ...rest
}: RdsCompAiOptionListProps) => {
  const multiple = selectionMode === 'multiple';
  const receiptRef = useRef<HTMLDivElement>(null);
  const sent = useRef(false);

  const [selected, setSelected] = useState<readonly string[]>(defaultValue ?? []);
  const [confirmed, setConfirmed] = useState<readonly string[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const max = Math.max(0, Math.min(maxSelections ?? options.length, options.length));
  const min = Math.max(0, Math.min(minSelections, max));
  const selectedIds = options.filter((option) => selected.includes(option.id)).map((option) => option.id);
  const count = selectedIds.length;
  const receiptIds = choice ?? confirmed;
  const isReceipt = receiptIds !== undefined;
  const answerable = Boolean(onConfirm) && !isReceipt;

  useEffect(() => {
    if (isReceipt && sent.current) receiptRef.current?.focus();
  }, [isReceipt]);

  const commit = async (ids: string[]) => {
    if (!onConfirm || pending) return;
    sent.current = true;
    setPending(true);
    setError(undefined);
    try {
      await onConfirm(ids);
      setConfirmed(ids);
    } catch (commitError) {
      setError(commitError instanceof Error ? commitError.message : String(commitError));
    } finally {
      setPending(false);
    }
  };

  const toggle = (id: string) => {
    if (pending) return;
    const next = selectedIds.includes(id) ? selectedIds.filter((value) => value !== id) : [...selectedIds, id];
    setSelected(next);
    onSelectionChange?.(next);
  };

  const pickSingle = (id: string) => {
    if (pending) return;
    setSelected([id]);
    void commit([id]);
  };

  const rootProps = {
    ...rest,
    ref,
    role: 'group',
    className: clsx('rds-comp-ai-option-list', className),
  };

  if (isReceipt) {
    const chosen = options.filter((option) => receiptIds.includes(option.id));
    return (
      <RdsBox {...rootProps} data-state="receipt">
        <RdsBox ref={receiptRef} tabIndex={-1} className="rds-comp-ai-option-list__receipt">
          {chosen.length === 0 ? (
            <RdsTypography component="p" className="rds-comp-ai-option-list__empty">
              {emptyChoiceLabel}
            </RdsTypography>
          ) : (
            chosen.map((option) => (
              <RdsBox key={option.id} className="rds-comp-ai-option-list__row">
                <CheckIcon className="rds-comp-ai-option-list__check" aria-hidden="true" />
                <OptionText option={option} />
              </RdsBox>
            ))
          )}
        </RdsBox>
      </RdsBox>
    );
  }

  return (
    <RdsBox {...rootProps} data-state={pending ? 'pending' : answerable ? 'open' : 'display'} aria-busy={pending || undefined}>
      <RdsBox className="rds-comp-ai-option-list__options">
        {options.map((option) => {
          const checked = selectedIds.includes(option.id);
          const disabled = Boolean(option.disabled) || (multiple && answerable && !checked && count >= max);
          const rowClassName = clsx(
            'rds-comp-ai-option-list__row',
            checked && 'rds-comp-ai-option-list__row--selected',
            disabled && 'rds-comp-ai-option-list__row--disabled',
            answerable && 'rds-comp-ai-option-list__row--answerable',
          );

          if (multiple) {
            return (
              <RdsBox component="label" key={option.id} className={rowClassName}>
                <RdsCheckbox
                  checked={checked}
                  disabled={disabled || !answerable}
                  onChange={() => toggle(option.id)}
                  label=""
                  showText={false}
                />
                <OptionText option={option} />
              </RdsBox>
            );
          }

          if (!answerable) {
            return (
              <RdsBox key={option.id} className={rowClassName}>
                <OptionText option={option} />
              </RdsBox>
            );
          }

          return (
            <ButtonBase
              key={option.id}
              disabled={disabled}
              aria-disabled={disabled || pending || undefined}
              className={rowClassName}
              onClick={() => pickSingle(option.id)}
            >
              <OptionText option={option} />
            </ButtonBase>
          );
        })}
      </RdsBox>

      {multiple && answerable ? (
        <RdsBox className="rds-comp-ai-option-list__footer">
          <RdsTypography component="span" className="rds-comp-ai-option-list__count" aria-live="polite">
            {count} of {max}
          </RdsTypography>
          <RdsButton
            size="small"
            variant="filled"
            textCase="unset"
            disabled={count === 0 || count < min || count > max}
            aria-disabled={pending || undefined}
            onClick={() => void commit(selectedIds)}
          >
            {confirmLabel}
          </RdsButton>
        </RdsBox>
      ) : null}

      {pending ? (
        <RdsBox component="span" className="rds-comp-ai-option-list__pending" aria-hidden="true">
          <CircularProgress size="var(--rds-font-size-sm)" color="inherit" />
        </RdsBox>
      ) : null}

      {error ? (
        <RdsTypography component="p" role="alert" className="rds-comp-ai-option-list__error">
          {error}
        </RdsTypography>
      ) : null}
    </RdsBox>
  );
};

RdsCompAiOptionList.displayName = 'RdsCompAiOptionList';
export default RdsCompAiOptionList;
