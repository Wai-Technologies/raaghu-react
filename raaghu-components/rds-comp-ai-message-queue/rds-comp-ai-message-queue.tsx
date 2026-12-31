import { useEffect, useRef, type HTMLAttributes, type Ref } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import VerticalAlignTopIcon from '@mui/icons-material/VerticalAlignTop';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTag from '../../raaghu-elements/rds-tag/rds-tag';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-message-queue.scss';

export interface RdsAiQueuedMessage {
  id: string;
  text: string;
}

export interface RdsCompAiMessageQueueLabels {
  group: string;
  running: string;
  count: (count: number) => string;
  list: string;
  remove: (text: string) => string;
  sendNext: (text: string) => string;
}

export interface RdsCompAiMessageQueueProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  queue: RdsAiQueuedMessage[];
  running?: RdsAiQueuedMessage;
  onRemove: (message: RdsAiQueuedMessage) => void;
  onSendNext?: (message: RdsAiQueuedMessage) => void;
  labels?: Partial<RdsCompAiMessageQueueLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiMessageQueueLabels = {
  group: 'Message queue',
  running: 'Running',
  count: (count) => `${count} queued`,
  list: 'Queued messages',
  remove: (text) => `Remove queued message: ${text}`,
  sendNext: (text) => `Send next: ${text}`,
};

const RdsCompAiMessageQueue = ({
  queue,
  running,
  onRemove,
  onSendNext,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiMessageQueueProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const listRef = useRef<HTMLOListElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const pendingFocus = useRef<{ done: (next: RdsAiQueuedMessage[]) => boolean; index: number } | null>(null);

  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending?.done(queue)) return;
    pendingFocus.current = null;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-remove]');
    if (buttons?.length) buttons[Math.min(pending.index, buttons.length - 1)].focus();
    else statusRef.current?.focus();
  }, [queue]);

  const remove = (message: RdsAiQueuedMessage, index: number) => {
    pendingFocus.current = { done: (next) => next.every((item) => item.id !== message.id), index };
    onRemove(message);
  };

  const sendNext = (message: RdsAiQueuedMessage) => {
    pendingFocus.current = { done: (next) => next[0]?.id === message.id, index: 0 };
    onSendNext?.(message);
  };

  return (
    <Box
      role="group"
      aria-label={labels.group}
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-message-queue', className)}
      sx={sx}
    >
      {running && (
        <div className="rds-comp-ai-message-queue__row">
          <RdsTag className="rds-comp-ai-message-queue__running" size="small" color="primary" label={labels.running} />
          <RdsTypography component="span" className="rds-comp-ai-message-queue__text" title={running.text}>
            {running.text}
          </RdsTypography>
        </div>
      )}
      {!!queue.length && (
        <>
          <RdsTypography component="div" className="rds-comp-ai-message-queue__count" aria-hidden="true">
            {labels.count(queue.length)}
          </RdsTypography>
          <ol ref={listRef} className="rds-comp-ai-message-queue__list" aria-label={labels.list}>
            {queue.map((message, index) => (
              <li key={message.id} className="rds-comp-ai-message-queue__row">
                <RdsTypography component="span" className="rds-comp-ai-message-queue__position">
                  {index + 1}
                </RdsTypography>
                <RdsTypography component="span" className="rds-comp-ai-message-queue__text" title={message.text}>
                  {message.text}
                </RdsTypography>
                {onSendNext && index > 0 && (
                  <RdsIconButton
                    size="small"
                    aria-label={labels.sendNext(message.text)}
                    icon={<VerticalAlignTopIcon />}
                    onClick={() => sendNext(message)}
                  />
                )}
                <RdsIconButton
                  data-remove
                  size="small"
                  aria-label={labels.remove(message.text)}
                  icon={<CloseIcon />}
                  onClick={() => remove(message, index)}
                />
              </li>
            ))}
          </ol>
        </>
      )}
      <span ref={statusRef} className="rds-comp-ai-message-queue__status" role="status" tabIndex={-1}>
        {labels.count(queue.length)}
      </span>
    </Box>
  );
};

RdsCompAiMessageQueue.displayName = 'RdsCompAiMessageQueue';
export default RdsCompAiMessageQueue;
