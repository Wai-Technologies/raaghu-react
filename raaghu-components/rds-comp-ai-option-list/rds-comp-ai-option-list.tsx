import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type Ref,
} from 'react';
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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const idsInOptionOrder = (
  options: readonly RdsCompAiOptionListOption[],
  ids: readonly string[],
) => {
  const picked = new Set(ids);
  return options.filter((option) => picked.has(option.id)).map((option) => option.id);
};

const OptionText = ({ option }: { option: RdsCompAiOptionListOption }) => (
  <span className="rds-comp-ai-option-list__text">
    <RdsTypography component="span" className="rds-comp-ai-option-list__label">
      {option.label}
    </RdsTypography>
    {option.description ? (
      <RdsTypography component="span" className="rds-comp-ai-option-list__description">
        {option.description}
      </RdsTypography>
    ) : null}
  </span>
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
  const optionIds = new Set(options.map((option) => option.id));
  const receiptRef = useRef<HTMLDivElement>(null);
  const receiptId = useId();

  const [selected, setSelected] = useState<readonly string[]>(() =>
    (defaultValue ?? []).filter((id) => optionIds.has(id)),
  );
  const [confirmed, setConfirmed] = useState<readonly string[] | null>(null);
  const [pending, setPending] = useState<readonly string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const max = Math.floor(clamp(maxSelections ?? options.length, 0, options.length));
  const min = Math.floor(clamp(minSelections, 0, max));

  const receiptIds = choice !== undefined ? choice : confirmed;
  const isReceipt = receiptIds !== null;
  const isPending = pending !== null;
  const interactive = Boolean(onConfirm) && !isReceipt && !isPending;

  useEffect(() => {
    if (!isReceipt || receiptRef.current === null) return;
    receiptRef.current.focus();
  }, [isReceipt]);

  const selectedIds = selected.filter((id) => optionIds.has(id));
  const atMax = selectedIds.length >= max;

  const commit = useCallback(
    (ids: readonly string[]) => {
      if (!onConfirm || isPending || isReceipt) return;
      const ordered = idsInOptionOrder(options, ids);
      setPending(ordered);
      setError(null);
      void (async () => {
        try {
          await onConfirm(ordered);
          setConfirmed(ordered);
        } catch (commitError) {
          setPending(null);
          setError(commitError instanceof Error ? commitError.message : String(commitError));
        }
      })();
    },
    [isPending, isReceipt, onConfirm, options],
  );

  const toggleMultiple = (id: string) => {
    if (!interactive || !optionIds.has(id)) return;
    const option = options.find((row) => row.id === id);
    if (option?.disabled) return;

    const has = selectedIds.includes(id);
    let next: readonly string[];
    if (has) {
      next = selectedIds.filter((value) => value !== id);
    } else if (atMax) {
      return;
    } else {
      next = [...selectedIds, id];
    }
    setSelected(next);
    onSelectionChange?.([...next]);
  };

  const pickSingle = (id: string) => {
    if (!interactive || !optionIds.has(id)) return;
    const option = options.find((row) => row.id === id);
    if (option?.disabled) return;
    setSelected([id]);
    commit([id]);
  };

  const dataState = isReceipt ? 'receipt' : isPending ? 'pending' : interactive ? 'open' : 'display';

  if (isReceipt) {
    const rows = idsInOptionOrder(options, receiptIds ?? []);
    return (
      <RdsBox
        {...rest}
        ref={ref}
        className={clsx('rds-comp-ai-option-list', 'rds-comp-ai-option-list--receipt', className)}
        data-state={dataState}
        aria-live="polite"
      >
        <div className="rds-comp-ai-option-list__receipt">
          <div
            ref={receiptRef}
            id={receiptId}
            tabIndex={-1}
            className="rds-comp-ai-option-list__receipt-focus"
          >
            {rows.length === 0 ? (
              <RdsTypography component="p" className="rds-comp-ai-option-list__empty">
                {emptyChoiceLabel}
              </RdsTypography>
            ) : (
              rows.map((id) => {
                const option = options.find((row) => row.id === id);
                if (!option) return null;
                return (
                  <div key={option.id} className="rds-comp-ai-option-list__row rds-comp-ai-option-list__row--receipt">
                    <CheckIcon className="rds-comp-ai-option-list__check" aria-hidden="true" />
                    <OptionText option={option} />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </RdsBox>
    );
  }

  const count = selectedIds.length;
  const canConfirm = multiple && interactive && count >= min && count <= max && count > 0;

  return (
    <RdsBox
      {...rest}
      ref={ref}
      role="group"
      className={clsx(
        'rds-comp-ai-option-list',
        multiple && 'rds-comp-ai-option-list--multiple',
        className,
      )}
      data-state={dataState}
      aria-busy={isPending || undefined}
    >
      <div
        className="rds-comp-ai-option-list__options"
        role={multiple ? undefined : interactive ? 'radiogroup' : undefined}
      >
        {options.map((option) => {
          const checked = selectedIds.includes(option.id);
          const rowDisabled =
            Boolean(option.disabled) ||
            isPending ||
            (multiple && interactive && !checked && atMax);

          if (multiple) {
            return (
              <label
                key={option.id}
                className={clsx(
                  'rds-comp-ai-option-list__row',
                  'rds-comp-ai-option-list__row--multiple',
                  rowDisabled && 'rds-comp-ai-option-list__row--disabled',
                  checked && 'rds-comp-ai-option-list__row--selected',
                )}
              >
                <RdsCheckbox
                  checked={checked}
                  disabled={rowDisabled || !interactive}
                  onChange={() => toggleMultiple(option.id)}
                  label=""
                  showText={false}
                />
                <OptionText option={option} />
              </label>
            );
          }

          if (!interactive) {
            return (
              <div
                key={option.id}
                className={clsx(
                  'rds-comp-ai-option-list__row',
                  'rds-comp-ai-option-list__row--display',
                  option.disabled && 'rds-comp-ai-option-list__row--disabled',
                )}
              >
                <OptionText option={option} />
              </div>
            );
          }

          return (
            <ButtonBase
              key={option.id}
              type="button"
              disabled={rowDisabled}
              className={clsx(
                'rds-comp-ai-option-list__row',
                'rds-comp-ai-option-list__row--single',
                checked && 'rds-comp-ai-option-list__row--selected',
                rowDisabled && 'rds-comp-ai-option-list__row--disabled',
              )}
              role="radio"
              aria-checked={checked}
              onClick={() => pickSingle(option.id)}
            >
              <OptionText option={option} />
            </ButtonBase>
          );
        })}
      </div>

      {multiple && interactive ? (
        <div className="rds-comp-ai-option-list__footer">
          <RdsTypography component="span" className="rds-comp-ai-option-list__count" aria-live="polite">
            {count} of {max}
          </RdsTypography>
          <RdsButton
            size="small"
            variant="filled"
            textCase="unset"
            disabled={!canConfirm || isPending}
            onClick={() => commit(selectedIds)}
          >
            {confirmLabel}
          </RdsButton>
        </div>
      ) : null}

      {isPending ? (
        <span className="rds-comp-ai-option-list__pending" aria-hidden="true">
          <CircularProgress size="var(--rds-font-size-sm)" color="inherit" />
        </span>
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