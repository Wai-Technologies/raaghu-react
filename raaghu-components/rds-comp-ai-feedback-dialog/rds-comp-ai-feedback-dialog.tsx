import { useId, useState, type HTMLAttributes, type Ref } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsDialog from '../../raaghu-elements/rds-dialog/rds-dialog';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTextArea from '../../raaghu-elements/rds-text-area/rds-text-area';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-feedback-dialog.scss';

export interface RdsAiFeedback {
  reasons: string[];
  note: string;
}

export interface RdsCompAiFeedbackDialogLabels {
  title: string;
  optional: string;
  close: string;
  reasons: string;
  note: string;
  submit: string;
  thankYou: string;
}

export interface RdsCompAiFeedbackDialogProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title' | 'onSubmit' | 'role'> {
  open: boolean;
  onClose: () => void;
  onSubmit: (feedback: RdsAiFeedback) => void;
  reasons?: string[];
  loading?: boolean;
  submitted?: boolean;
  labels?: Partial<RdsCompAiFeedbackDialogLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_REASONS = ['Not factual', 'Didn’t follow instructions', 'Too long', 'Unsafe'];

const DEFAULT_LABELS: RdsCompAiFeedbackDialogLabels = {
  title: 'What went wrong?',
  optional: 'optional',
  close: 'Close',
  reasons: 'Reasons',
  note: 'Anything else?',
  submit: 'Send feedback',
  thankYou: 'Thanks for your feedback.',
};

type FormProps = Required<
  Pick<RdsCompAiFeedbackDialogProps, 'reasons' | 'loading' | 'submitted' | 'onSubmit' | 'onClose'>
> & {
  labels: RdsCompAiFeedbackDialogLabels;
  titleId: string;
};

const Form = ({ reasons, loading, submitted, onSubmit, onClose, labels, titleId }: FormProps) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const toggle = (reason: string) =>
    setSelected((items) => (items.includes(reason) ? items.filter((item) => item !== reason) : [...items, reason]));

  return (
    <RdsBox className="rds-comp-ai-feedback-dialog__body">
      {!submitted && (
        <>
          <RdsBox className="rds-comp-ai-feedback-dialog__header">
            <RdsBox className="rds-comp-ai-feedback-dialog__icon">
              <ThumbDownOutlinedIcon fontSize="small" aria-hidden />
            </RdsBox>
            <RdsTypography component="h2" id={titleId} className="rds-comp-ai-feedback-dialog__title">
              {labels.title}
            </RdsTypography>
            <RdsTypography component="span" className="rds-comp-ai-feedback-dialog__optional">
              {labels.optional}
            </RdsTypography>
            <RdsIconButton size="small" aria-label={labels.close} icon={<CloseIcon />} onClick={onClose} />
          </RdsBox>
          <RdsBox className="rds-comp-ai-feedback-dialog__reasons" role="group" aria-label={labels.reasons}>
            {reasons.map((reason) => {
              const pressed = selected.includes(reason);
              return (
                <RdsChip
                  key={reason}
                  className="rds-comp-ai-feedback-dialog__reason"
                  label={reason}
                  aria-pressed={pressed}
                  disabled={loading}
                  onClick={() => toggle(reason)}
                />
              );
            })}
          </RdsBox>
          <RdsTextArea
            className="rds-comp-ai-feedback-dialog__note"
            aria-label={labels.note}
            placeholder={labels.note}
            rows={2}
            disabled={loading}
            value={note}
            onChange={setNote}
          />
          <RdsBox className="rds-comp-ai-feedback-dialog__actions">
            <RdsButton
              className="rds-comp-ai-feedback-dialog__submit"
              shape="pill"
              variant="filled"
              size="small"
              layout="text-only"
              textCase="unset"
              loading={loading}
              onClick={() => onSubmit({ reasons: selected, note: note.trim() })}
            >
              {labels.submit}
            </RdsButton>
          </RdsBox>
        </>
      )}
      <RdsBox role="status">
        {submitted && (
          <RdsBox className="rds-comp-ai-feedback-dialog__sent">
            <CheckIcon fontSize="small" aria-hidden />
            <RdsTypography component="p" id={titleId} className="rds-comp-ai-feedback-dialog__thank-you">
              {labels.thankYou}
            </RdsTypography>
          </RdsBox>
        )}
      </RdsBox>
    </RdsBox>
  );
};

const RdsCompAiFeedbackDialog = ({
  open,
  onClose,
  onSubmit,
  reasons = DEFAULT_REASONS,
  loading = false,
  submitted = false,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiFeedbackDialogProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const titleId = useId();

  return (
    <RdsDialog
      {...rest}
      open={open}
      onClose={onClose}
      showCloseButton={false}
      aria-labelledby={titleId}
      maxWidth="xs"
      fullWidth
      className={clsx('rds-comp-ai-feedback-dialog', className)}
    >
      <Form
        reasons={reasons}
        loading={loading}
        submitted={submitted}
        onSubmit={onSubmit}
        onClose={onClose}
        labels={labels}
        titleId={titleId}
      />
    </RdsDialog>
  );
};

RdsCompAiFeedbackDialog.displayName = 'RdsCompAiFeedbackDialog';
export default RdsCompAiFeedbackDialog;
