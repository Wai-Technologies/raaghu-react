import clsx from 'clsx';
import { useId, useState, type FormEvent } from 'react';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsDialog from '../../raaghu-elements/rds-dialog/rds-dialog';
import RdsInput from '../../raaghu-elements/rds-input/rds-input';
import RdsSwitch from '../../raaghu-elements/rds-switch/rds-switch';
import RdsTextArea from '../../raaghu-elements/rds-text-area/rds-text-area';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import CheckIcon from '@mui/icons-material/Check';
import { EventCalendarColor } from './rds-comp-event-calendar.types';
import { EVENT_CALENDAR_CLASS as CLS, type EventCalendarLabels } from './event-calendar-constants';
import {
  type EventFormValues,
  addDays,
  diffDays,
  formValuesToEvent,
  parseDateKey,
  toDateKey,
  toTimeKey,
} from './event-calendar-helpers';

const COLORS = Object.values(EventCalendarColor);

interface Props {
  mode: 'create' | 'edit';
  initial: EventFormValues;
  labels: EventCalendarLabels;
  canDelete: boolean;
  onSave: (values: EventFormValues) => void;
  onDelete: () => void;
  onClose: () => void;
}

const startOf = (v: EventFormValues) => formValuesToEvent(v).start.getTime();
const endOf = (v: EventFormValues) => formValuesToEvent(v).end.getTime();

export default function EventCalendarForm({ mode, initial, labels, canDelete, onSave, onDelete, onClose }: Props) {
  const formId = useId();
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const patch = (next: Partial<EventFormValues>) => setValues((prev) => ({ ...prev, ...next }));

  const changeStart = (next: Partial<EventFormValues>) =>
    setValues((prev) => {
      const moved = { ...prev, ...next };
      const before = formValuesToEvent(prev);
      const after = formValuesToEvent(moved);
      const end = moved.allDay
        ? addDays(after.start, diffDays(before.end, before.start))
        : new Date(after.start.getTime() + (before.end.getTime() - before.start.getTime()));
      return { ...moved, endDate: toDateKey(end), endTime: toTimeKey(end) };
    });

  const titleError = submitted && values.title.trim() === '';
  const endError =
    submitted &&
    (values.allDay
      ? parseDateKey(values.endDate).getTime() < parseDateKey(values.startDate).getTime()
      : endOf(values) <= startOf(values));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const invalid =
      values.title.trim() === '' ||
      (values.allDay
        ? parseDateKey(values.endDate).getTime() < parseDateKey(values.startDate).getTime()
        : endOf(values) <= startOf(values));
    if (!invalid) onSave(values);
  };

  const actions = confirmingDelete ? (
    <div className={`${CLS}__form-actions`}>
      <div className={`${CLS}__form-confirm`} role="alert">
        <strong>{labels.deleteConfirmTitle}</strong>
        <span>{labels.deleteConfirmText}</span>
      </div>
      <RdsButton
        variant="outlined"
        size="small"
        layout="text-only"
        textCase="unset"
        onClick={() => setConfirmingDelete(false)}
      >
        {labels.cancel}
      </RdsButton>
      <RdsButton variant="filled" color="error" size="small" layout="text-only" textCase="unset" onClick={onDelete}>
        {labels.delete}
      </RdsButton>
    </div>
  ) : (
    <div className={`${CLS}__form-actions`}>
      {mode === 'edit' && canDelete && (
        <RdsButton
          variant="transparent"
          color="error"
          size="small"
          layout="text-only"
          textCase="unset"
          onClick={() => setConfirmingDelete(true)}
        >
          {labels.delete}
        </RdsButton>
      )}
      <span className={`${CLS}__form-spacer`} />
      <RdsButton variant="outlined" size="small" layout="text-only" textCase="unset" onClick={onClose}>
        {labels.cancel}
      </RdsButton>
      <RdsButton variant="filled" size="small" layout="text-only" textCase="unset" type="submit" form={formId}>
        {labels.save}
      </RdsButton>
    </div>
  );

  return (
    <RdsDialog
      open
      onClose={onClose}
      title={mode === 'create' ? labels.newEvent : labels.editEvent}
      actions={actions}
      maxWidth="sm"
      fullWidth
      className={`${CLS}__form-dialog`}
    >
      <form id={formId} className={`${CLS}__form`} onSubmit={submit} noValidate>
        <RdsInput
          label={labels.titleField}
          labelPlacement="top"
          required
          autoFocus
          value={values.title}
          error={titleError}
          helperText={titleError ? labels.titleRequired : undefined}
          onChange={(e) => patch({ title: e.target.value })}
        />

        <div className={`${CLS}__form-section`}>
          <div className={`${CLS}__form-toggle`}>
            <span>{labels.allDay}</span>
            <RdsSwitch
              inputProps={{ 'aria-label': labels.allDay }}
              checked={values.allDay}
              onChange={(_, checked) => patch({ allDay: checked })}
            />
          </div>

          <div className={clsx(`${CLS}__form-row`, values.allDay && `${CLS}__form-row--dates`)}>
            <RdsInput
              label={labels.startDate}
              labelPlacement="top"
              type="date"
              value={values.startDate}
              onChange={(e) => e.target.value && changeStart({ startDate: e.target.value })}
            />
            {!values.allDay && (
              <RdsInput
                label={labels.startTime}
                labelPlacement="top"
                type="time"
                value={values.startTime}
                onChange={(e) => e.target.value && changeStart({ startTime: e.target.value })}
              />
            )}
            {values.allDay && (
              <RdsInput
                label={labels.endDate}
                labelPlacement="top"
                type="date"
                value={values.endDate}
                error={endError}
                helperText={endError ? labels.endBeforeStart : undefined}
                onChange={(e) => e.target.value && patch({ endDate: e.target.value })}
              />
            )}
          </div>

          {!values.allDay && (
            <div className={`${CLS}__form-row`}>
              <RdsInput
                label={labels.endDate}
                labelPlacement="top"
                type="date"
                value={values.endDate}
                error={endError}
                onChange={(e) => e.target.value && patch({ endDate: e.target.value })}
              />
              <RdsInput
                label={labels.endTime}
                labelPlacement="top"
                type="time"
                value={values.endTime}
                error={endError}
                helperText={endError ? labels.endBeforeStart : undefined}
                onChange={(e) => e.target.value && patch({ endTime: e.target.value })}
              />
            </div>
          )}
        </div>

        <div role="group" aria-label={labels.colorField} className={`${CLS}__form-colors`}>
          <span className={`${CLS}__form-label`}>{labels.colorField}</span>
          <div className={`${CLS}__swatches`}>
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                title={labels.colors[color]}
                aria-label={labels.colors[color]}
                aria-pressed={values.color === color}
                className={clsx(
                  `${CLS}__swatch`,
                  `${CLS}__event--${color}`,
                  values.color === color && `${CLS}__swatch--selected`
                )}
                onClick={() => patch({ color })}
              >
                {values.color === color && <CheckIcon fontSize="inherit" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>

        <RdsInput
          label={labels.locationField}
          labelPlacement="top"
          startIcon={<PlaceOutlinedIcon fontSize="small" />}
          value={values.location}
          onChange={(e) => patch({ location: e.target.value })}
        />

        <div className={`${CLS}__form-colors`}>
          <span className={`${CLS}__form-label`}>{labels.descriptionField}</span>
          <RdsTextArea
            aria-label={labels.descriptionField}
            rows={2}
            value={values.description}
            onChange={(value) => patch({ description: value })}
          />
        </div>
      </form>
    </RdsDialog>
  );
}
