import { useEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type Ref } from 'react';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTextArea from '../../raaghu-elements/rds-text-area/rds-text-area';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-edit-message.scss';

export interface RdsCompAiEditMessageLabels {
  edit: string;
  input: string;
  cancel: string;
  send: string;
  repliesNote: (count: number) => string;
}

export interface RdsCompAiEditMessageProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'onChange'> {
  value: string;
  editing: boolean;
  replyCount?: number;
  onEdit: () => void;
  onChange?: (value: string) => void;
  onSave: (value: string) => void;
  onCancel: () => void;
  labels?: Partial<RdsCompAiEditMessageLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiEditMessageLabels = {
  edit: 'Edit message',
  input: 'Edit your message',
  cancel: 'Cancel',
  send: 'Send',
  repliesNote: (count) =>
    `Sending starts a new version; ${count} ${count === 1 ? 'reply stays' : 'replies stay'} on the old one`,
};

type EditorProps = Pick<RdsCompAiEditMessageProps, 'value' | 'replyCount' | 'onChange' | 'onSave' | 'onCancel'> & {
  labels: RdsCompAiEditMessageLabels;
  inputRef: Ref<HTMLTextAreaElement>;
};

const Editor = ({ value, replyCount = 0, onChange, onSave, onCancel, labels, inputRef }: EditorProps) => {
  const [draft, setDraft] = useState(value);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    onCancel();
  };

  return (
    <RdsBox className="rds-comp-ai-edit-message__editor" onKeyDown={handleKeyDown}>
      <RdsTextArea
        ref={inputRef}
        className="rds-comp-ai-edit-message__input"
        aria-label={labels.input}
        rows={3}
        value={draft}
        onChange={(next) => {
          setDraft(next);
          onChange?.(next);
        }}
      />
      {replyCount > 0 && (
        <RdsBox className="rds-comp-ai-edit-message__note">
          <WarningAmberIcon fontSize="small" aria-hidden />
          <RdsTypography component="p" className="rds-comp-ai-edit-message__note-text">
            {labels.repliesNote(replyCount)}
          </RdsTypography>
        </RdsBox>
      )}
      <RdsBox className="rds-comp-ai-edit-message__actions">
        <RdsButton variant="transparent" size="small" layout="text-only" textCase="unset" onClick={onCancel}>
          {labels.cancel}
        </RdsButton>
        <RdsButton
          variant="filled"
          size="small"
          layout="text-only"
          textCase="unset"
          disabled={!draft.trim()}
          onClick={() => onSave(draft)}
        >
          {labels.send}
        </RdsButton>
      </RdsBox>
    </RdsBox>
  );
};

const RdsCompAiEditMessage = ({
  value,
  editing,
  replyCount,
  onEdit,
  onChange,
  onSave,
  onCancel,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiEditMessageProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(editing);

  useEffect(() => {
    if (wasEditing.current === editing) return;
    wasEditing.current = editing;
    if (!editing) {
      editRef.current?.focus();
      return;
    }
    const input = inputRef.current;
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }, [editing]);

  return (
    <RdsBox {...rest} ref={ref} className={clsx('rds-comp-ai-edit-message', className)} sx={sx}>
      {editing ? (
        <Editor
          value={value}
          replyCount={replyCount}
          onChange={onChange}
          onSave={onSave}
          onCancel={onCancel}
          labels={labels}
          inputRef={inputRef}
        />
      ) : (
        <RdsBox className="rds-comp-ai-edit-message__sent">
          <RdsTypography component="p" className="rds-comp-ai-edit-message__text">
            {value}
          </RdsTypography>
          <RdsIconButton ref={editRef} size="small" aria-label={labels.edit} icon={<EditOutlinedIcon />} onClick={onEdit} />
        </RdsBox>
      )}
    </RdsBox>
  );
};

RdsCompAiEditMessage.displayName = 'RdsCompAiEditMessage';
export default RdsCompAiEditMessage;
