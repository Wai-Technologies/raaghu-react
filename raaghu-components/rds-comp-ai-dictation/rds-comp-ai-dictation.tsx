import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import Add from '@mui/icons-material/Add';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import MicNoneOutlined from '@mui/icons-material/MicNoneOutlined';
import Stop from '@mui/icons-material/Stop';
import clsx from 'clsx';
import RdsCompAiIcon, { registerMaterialIcons } from '../rds-comp-ai-icon/rds-comp-ai-icon';
import RdsBox, { type RdsBoxProps } from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTextArea from '../../raaghu-elements/rds-text-area/rds-text-area';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-dictation.scss';

registerMaterialIcons({
  plus: Add,
  microphone: MicNoneOutlined,
  stop: Stop,
  'arrow-up': ArrowUpward,
});

const DICTATION_ICON_SIZE = 'var(--rds-size-md)';

const DictationIcon = ({
  name,
  fill,
  className,
}: {
  name: string;
  fill?: boolean;
  className?: string;
}) => (
  <RdsCompAiIcon
    name={name}
    width={DICTATION_ICON_SIZE}
    height={DICTATION_ICON_SIZE}
    fill={fill}
    className={className}
  />
);

export type RdsAiDictationStatus = 'ready' | 'recording' | 'transcribing' | 'error' | 'blocked' | 'not-supported';

export interface RdsCompAiDictationLabels {
  composer: string;
  placeholder: string;
  attach: string;
  send: string;
  startRecording: string;
  stopRecording: string;
  transcribing: string;
  recording: (elapsed: string) => string;
  error: string;
  blocked: string;
  notSupported: string;
  recordingStarted: string;
  recordingStopped: string;
}

export interface RdsCompAiDictationProps extends Omit<RdsBoxProps, 'children' | 'onChange'> {
  status?: RdsAiDictationStatus;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onAttach?: () => void;
  onSend?: (text: string) => void;
  onStartRecording?: () => void;
  onStopRecording?: () => void;
  recordingSeconds?: number;
  errorMessage?: string;
  disabled?: boolean;
  placeholder?: string;
  rows?: number;
  labels?: Partial<RdsCompAiDictationLabels>;
}

const RECORDING_BAR_COUNT = 11;
const TRANSCRIBE_DOT_COUNT = 14;

const DEFAULT_LABELS: RdsCompAiDictationLabels = {
  composer: 'Dictation',
  placeholder: 'Type or dictate your message',
  attach: 'Add attachment',
  send: 'Send message',
  startRecording: 'Start voice input',
  stopRecording: 'Stop voice input',
  transcribing: 'Transcribing',
  recording: (elapsed) => `Recording ${elapsed}`,
  error: 'Dictation failed. Try again or type your message.',
  blocked: 'Microphone access is blocked. Allow the microphone in your browser settings.',
  notSupported: 'Voice dictation is not supported in this browser.',
  recordingStarted: 'Recording started',
  recordingStopped: 'Recording stopped',
};

const formatElapsed = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
};

const recordingBarScale = (index: number, seconds: number) => {
  const center = (RECORDING_BAR_COUNT - 1) / 2;
  const envelope = 1 - Math.abs(index - center) / center;
  const base = 0.22 + 0.68 * envelope;
  const wobble = 0.1 * Math.sin(index * 0.95 + seconds * 0.85);
  return Math.min(1, Math.max(0.18, base + wobble));
};

const RdsCompAiDictation = ({
  status = 'ready',
  value,
  defaultValue = '',
  onChange,
  onAttach,
  onSend,
  onStartRecording,
  onStopRecording,
  recordingSeconds = 0,
  errorMessage,
  disabled = false,
  placeholder,
  rows = 3,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiDictationProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const rootId = useId();
  const messageId = `${rootId}-message`;
  const hintId = `${rootId}-hint`;
  const isControlled = value !== undefined;
  const [draft, setDraft] = useState(defaultValue);
  const text = isControlled ? (value ?? '') : draft;
  const previousStatus = useRef(status);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (previousStatus.current === status) return;
    if (status === 'recording') setAnnouncement(labels.recordingStarted);
    if (previousStatus.current === 'recording' && status !== 'recording') setAnnouncement(labels.recordingStopped);
    previousStatus.current = status;
  }, [labels.recordingStarted, labels.recordingStopped, status]);

  const handleChange = (next: string) => {
    if (!isControlled) setDraft(next);
    onChange?.(next);
  };

  const voiceSession = status === 'recording' || status === 'transcribing';
  const voiceDisabled = disabled || status === 'blocked' || (!voiceSession && !onStartRecording);
  const showComposer = status !== 'not-supported';
  const elapsed = formatElapsed(recordingSeconds);
  const canSend = Boolean(onSend && text.trim());

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key !== 'Enter' || event.shiftKey) return;
    if (disabled || voiceSession || !canSend) return;
    event.preventDefault();
    onSend?.(text.trim());
  };

  const statusMessage =
    status === 'error'
      ? errorMessage ?? labels.error
      : status === 'blocked'
        ? labels.blocked
        : status === 'not-supported'
          ? labels.notSupported
          : undefined;

  const micLabel = voiceSession ? labels.stopRecording : labels.startRecording;

  const handleVoiceClick = () => {
    if (voiceSession) {
      onStopRecording?.();
      return;
    }
    if (voiceDisabled) return;
    onStartRecording?.();
  };

  return (
    <RdsBox
      {...rest}
      ref={ref}
      className={clsx(
        'rds-comp-ai-dictation',
        status === 'not-supported' && 'rds-comp-ai-dictation--not-supported',
        className,
      )}
      sx={sx}
      role="group"
      aria-labelledby={rootId}
    >
      <RdsTypography id={rootId} component="span" className="rds-comp-ai-dictation__title">
        {labels.composer}
      </RdsTypography>
      <RdsBox className="rds-comp-ai-dictation__surface">
        {showComposer ? (
          <>
            <RdsBox className="rds-comp-ai-dictation__content">
              {voiceSession ? (
                <VoiceVisualizer
                  recording={status === 'recording'}
                  seconds={recordingSeconds}
                  recordingLabel={labels.recording(elapsed)}
                  transcribingLabel={labels.transcribing}
                />
              ) : (
                <RdsTextArea
                  id={messageId}
                  className="rds-comp-ai-dictation__input"
                  value={text}
                  onChange={handleChange}
                  onKeyDown={handleKeyDown}
                  placeholder={placeholder ?? labels.placeholder}
                  rows={rows}
                  disabled={disabled}
                  aria-describedby={statusMessage ? hintId : undefined}
                  aria-label={labels.placeholder}
                />
              )}
            </RdsBox>

            <RdsBox className="rds-comp-ai-dictation__toolbar">
            {onAttach && (
              <RdsIconButton
                className="rds-comp-ai-dictation__attach"
                size="small"
                disableRipple
                disableFocusRipple
                aria-label={labels.attach}
                onClick={onAttach}
                disabled={disabled || voiceSession}
              >
                <DictationIcon name="plus" />
              </RdsIconButton>
            )}

            <RdsBox className="rds-comp-ai-dictation__toolbar-end">
              {(onStartRecording !== undefined || (voiceSession && onStopRecording !== undefined)) && (
                <RdsIconButton
                  className={clsx(
                    'rds-comp-ai-dictation__mic',
                    voiceSession ? 'rds-comp-ai-dictation__mic--stop' : 'rds-comp-ai-dictation__mic--ghost',
                  )}
                  variant="standard"
                  color={voiceSession ? 'inherit' : 'default'}
                  size="small"
                  disableRipple
                  disableFocusRipple
                  aria-label={micLabel}
                  aria-pressed={voiceSession}
                  onClick={handleVoiceClick}
                  disabled={(voiceDisabled && !voiceSession) || (voiceSession && !onStopRecording)}
                >
                  {voiceSession ? <DictationIcon name="stop" fill /> : <DictationIcon name="microphone" />}
                </RdsIconButton>
              )}

              {onSend && (
                <RdsButton
                  className="rds-comp-ai-dictation__send"
                  variant="filled"
                  color="primary"
                  layout="icon-only"
                  size="small"
                  aria-label={labels.send}
                  disabled={disabled || voiceSession || !canSend}
                  showLeftIcon
                  changeLeftIcon={<DictationIcon name="arrow-up" fill className="rds-comp-ai-dictation__send-icon" />}
                  sx={{
                    color: 'var(--rds-button-primary-text)',
                    '&.Mui-disabled': {
                      opacity: 1,
                      color: 'var(--rds-button-primary-text)',
                    },
                  }}
                  onClick={() => onSend(text.trim())}
                />
              )}
            </RdsBox>
          </RdsBox>
          </>
        ) : null}

        {statusMessage && (
          <RdsTypography
            id={hintId}
            component="p"
            className={clsx(
              'rds-comp-ai-dictation__hint',
              (status === 'error' || status === 'blocked') && 'rds-comp-ai-dictation__hint--error',
            )}
            role={status === 'error' ? 'alert' : 'status'}
          >
            {statusMessage}
          </RdsTypography>
        )}
      </RdsBox>

      {announcement ? (
        <RdsTypography component="span" className="rds-comp-ai-dictation__sr" role="status" aria-live="polite">
          {announcement}
        </RdsTypography>
      ) : null}
    </RdsBox>
  );
};

const VoiceVisualizer = ({
  recording,
  seconds,
  recordingLabel,
  transcribingLabel,
}: {
  recording: boolean;
  seconds: number;
  recordingLabel: string;
  transcribingLabel: string;
}) => (
  <RdsBox
    className="rds-comp-ai-dictation__voice"
    data-recording={recording ? 'true' : 'false'}
    role="status"
    aria-live={recording ? undefined : 'polite'}
    aria-label={recording ? recordingLabel : transcribingLabel}
  >
    {recording ? (
      <RdsBox className="rds-comp-ai-dictation__recording-track" aria-hidden="true">
        <RdsBox component="span" className="rds-comp-ai-dictation__pulse" />
        <RdsBox className="rds-comp-ai-dictation__waveform">
          {Array.from({ length: RECORDING_BAR_COUNT }, (_, index) => (
            <RdsBox
              key={index}
              component="span"
              className="rds-comp-ai-dictation__bar"
              style={
                {
                  '--rds-comp-ai-dictation-bar-scale': String(recordingBarScale(index, seconds)),
                } as CSSProperties
              }
            />
          ))}
        </RdsBox>
        <RdsTypography component="span" className="rds-comp-ai-dictation__timer">
          {formatElapsed(seconds)}
        </RdsTypography>
      </RdsBox>
    ) : (
      <RdsBox className="rds-comp-ai-dictation__transcribing-track" aria-hidden="true">
        <RdsBox className="rds-comp-ai-dictation__dot-track">
          {Array.from({ length: TRANSCRIBE_DOT_COUNT }, (_, index) => (
            <RdsBox key={index} component="span" className="rds-comp-ai-dictation__dot" aria-hidden="true" />
          ))}
        </RdsBox>
        <RdsTypography component="span" className="rds-comp-ai-dictation__transcribing-label">
          {transcribingLabel}
        </RdsTypography>
      </RdsBox>
    )}
  </RdsBox>
);

RdsCompAiDictation.displayName = 'RdsCompAiDictation';
export default RdsCompAiDictation;