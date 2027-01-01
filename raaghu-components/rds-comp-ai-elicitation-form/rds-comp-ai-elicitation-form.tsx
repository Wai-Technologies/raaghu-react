import { useEffect, useId, useRef, useState, type FormEvent, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import SettingsIcon from '@mui/icons-material/Settings';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsInput from '../../raaghu-elements/rds-input/rds-input';
import RdsSwitch from '../../raaghu-elements/rds-switch/rds-switch';
import RdsTag from '../../raaghu-elements/rds-tag/rds-tag';
import RdsToggleButton from '../../raaghu-elements/rds-toggle-button/rds-toggle-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-elicitation-form.scss';

export type RdsAiElicitationStatus = 'request' | 'sending' | 'sent' | 'declined';

export type RdsAiElicitationValues = Record<string, string | boolean>;

export interface RdsAiElicitationField {
  name: string;
  label: string;
  type: 'text' | 'choice' | 'toggle';
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  validate?: (value: string | boolean) => string | undefined;
}

export interface RdsCompAiElicitationFormLabels {
  needsInput: string;
  send: string;
  decline: string;
  sent: string;
  declined: string;
  on: string;
  off: string;
  required: (field: string) => string;
}

export interface RdsCompAiElicitationFormProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title' | 'content' | 'defaultValue'> {
  title: string;
  message?: ReactNode;
  fields: RdsAiElicitationField[];
  defaultValue?: RdsAiElicitationValues;
  status?: RdsAiElicitationStatus;
  onSend: (values: RdsAiElicitationValues) => void;
  onDecline: () => void;
  labels?: Partial<RdsCompAiElicitationFormLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiElicitationFormLabels = {
  needsInput: 'Needs input',
  send: 'Send',
  decline: 'Decline',
  sent: 'Sent',
  declined: 'Declined',
  on: 'On',
  off: 'Off',
  required: (field) => `${field} is required`,
};

const RdsCompAiElicitationForm = ({
  title,
  message,
  fields,
  defaultValue = {},
  status = 'request',
  onSend,
  onDecline,
  labels: labelsProp,
  className,
  ref,
  ...rest
}: RdsCompAiElicitationFormProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [edited, setEdited] = useState(defaultValue);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const statusRef = useRef<HTMLDivElement>(null);
  const answered = useRef(false);
  const id = useId();
  const open = status === 'request' || status === 'sending';
  const locked = status !== 'request';

  const values: RdsAiElicitationValues = Object.fromEntries(
    fields.map(({ name, type }) => [name, edited[name] ?? (type === 'toggle' ? false : '')]),
  );

  const getError = ({ name, label, required, validate }: RdsAiElicitationField) => {
    const value = values[name];
    if (value === false || !String(value).trim()) return required ? labels.required(label) : undefined;
    return validate?.(value);
  };

  const valid = !fields.some(getError);

  useEffect(() => {
    if (open || !answered.current) return;
    answered.current = false;
    if (document.activeElement === document.body) statusRef.current?.focus();
  }, [open]);

  const change = (name: string, value: string | boolean) => {
    setEdited((current) => ({ ...current, [name]: value }));
    setTouched((current) => ({ ...current, [name]: true }));
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!valid || locked) return;
    answered.current = true;
    onSend(values);
  };

  const decline = () => {
    answered.current = true;
    onDecline();
  };

  const renderField = (field: RdsAiElicitationField, index: number) => {
    const { name, label, type, required, placeholder, options = [] } = field;
    const value = values[name];
    const fieldId = `${id}-${index}`;
    const error = touched[name] || value ? getError(field) : undefined;
    const describedBy = error ? `${fieldId}-error` : undefined;

    if (type === 'text') {
      return (
        <RdsInput
          key={name}
          id={fieldId}
          name={name}
          label={label}
          labelPlacement="top"
          fullWidth
          placeholder={placeholder}
          required={required}
          disabled={locked}
          value={value as string}
          error={!!error}
          helperText={error && <span role="alert">{error}</span>}
          onChange={(event) => change(name, event.target.value)}
          onBlur={() => setTouched((current) => ({ ...current, [name]: true }))}
        />
      );
    }

    return (
      <div key={name} className="rds-comp-ai-elicitation-form__field">
        <span id={fieldId} className="rds-comp-ai-elicitation-form__label">
          {label}
          {required && <span className="rds-comp-ai-elicitation-form__asterisk">*</span>}
        </span>
        {type === 'choice' ? (
          <RdsToggleButton
            options={options}
            value={value as string}
            disabled={locked}
            spacing={1}
            aria-labelledby={fieldId}
            aria-describedby={describedBy}
            onChange={(_, next) => change(name, (next as string | null) ?? '')}
          />
        ) : (
          <div className="rds-comp-ai-elicitation-form__toggle">
            <RdsSwitch
              checked={value as boolean}
              disabled={locked}
              onChange={(_, checked) => change(name, checked)}
              slotProps={{
                input: { 'aria-labelledby': fieldId, 'aria-describedby': describedBy, 'aria-required': required },
              }}
            />
            <span className="rds-comp-ai-elicitation-form__muted" aria-hidden="true">
              {value ? labels.on : labels.off}
            </span>
          </div>
        )}
        {error && (
          <span id={describedBy} className="rds-comp-ai-elicitation-form__error" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  };

  return (
    <RdsCard
      {...rest}
      ref={ref}
      variant="outlined"
      showIndicator={false}
      className={clsx('rds-comp-ai-elicitation-form', className)}
      role="group"
      aria-labelledby={`${id}-title`}
      aria-busy={status === 'sending' || undefined}
    >
      <div className="rds-comp-ai-elicitation-form__header">
        <SettingsIcon fontSize="small" aria-hidden="true" />
        <RdsTypography component="div" id={`${id}-title`} className="rds-comp-ai-elicitation-form__title">
          {title}
        </RdsTypography>
        {open && <RdsTag label={labels.needsInput} size="small" />}
      </div>
      {message && (
        <RdsTypography component="div" className="rds-comp-ai-elicitation-form__muted">
          {message}
        </RdsTypography>
      )}
      <form className="rds-comp-ai-elicitation-form__form" noValidate onSubmit={send}>
        {fields.map(renderField)}
        {open && (
          <div className="rds-comp-ai-elicitation-form__actions">
            <RdsButton variant="transparent" size="small" textCase="unset" disabled={locked} onClick={decline}>
              {labels.decline}
            </RdsButton>
            <RdsButton
              type="submit"
              variant="filled"
              size="small"
              textCase="unset"
              loading={status === 'sending'}
              disabled={!valid}
            >
              {labels.send}
            </RdsButton>
          </div>
        )}
      </form>
      <div ref={statusRef} className="rds-comp-ai-elicitation-form__status" role="status" tabIndex={-1}>
        {!open && labels[status as 'sent' | 'declined']}
      </div>
    </RdsCard>
  );
};

RdsCompAiElicitationForm.displayName = 'RdsCompAiElicitationForm';
export default RdsCompAiElicitationForm;
