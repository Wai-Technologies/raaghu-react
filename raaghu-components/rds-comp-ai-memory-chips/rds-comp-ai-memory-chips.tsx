import { useEffect, useRef, type HTMLAttributes, type Ref } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTooltip from '../../raaghu-elements/rds-tooltip/rds-tooltip';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-memory-chips.scss';

export type RdsAiMemoryStatus = 'new' | 'updated' | 'existing';

export interface RdsAiMemoryFact {
  id: string;
  text: string;
  status?: RdsAiMemoryStatus;
}

export interface RdsCompAiMemoryChipsLabels {
  list: string;
  forget: string;
  new: string;
  updated: string;
}

export interface RdsCompAiMemoryChipsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  facts?: RdsAiMemoryFact[];
  onForget?: (fact: RdsAiMemoryFact) => void;
  maxLength?: number;
  emptyText?: string;
  labels?: Partial<RdsCompAiMemoryChipsLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiMemoryChipsLabels = {
  list: 'Saved memories',
  forget: 'Forget',
  new: 'New',
  updated: 'Updated',
};

const B = 'rds-comp-ai-memory-chips';

const RdsCompAiMemoryChips = ({
  facts = [],
  onForget,
  maxLength = 60,
  emptyText,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiMemoryChipsProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const listRef = useRef<HTMLUListElement>(null);
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const removed = useRef<{ index: number; count: number }>(undefined);

  useEffect(() => {
    const pending = removed.current;
    if (!pending || facts.length >= pending.count) return;
    removed.current = undefined;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>(`.${B}__forget`);
    const next = buttons?.[Math.min(pending.index, buttons.length - 1)];
    if (next) next.focus();
    else emptyRef.current?.focus();
  }, [facts]);

  if (facts.length === 0 && !emptyText) return null;

  const forget = (fact: RdsAiMemoryFact, index: number) => {
    removed.current = { index, count: facts.length };
    onForget?.(fact);
  };

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      {facts.length === 0 ? (
        <RdsTypography component="p" ref={emptyRef} tabIndex={-1} className={`${B}__empty`}>
          {emptyText}
        </RdsTypography>
      ) : (
        <ul ref={listRef} className={`${B}__list`} aria-label={labels.list}>
          {facts.map((fact, index) => {
            const status = fact.status ?? 'existing';
            const short = fact.text.length > maxLength;
            const text = short ? `${fact.text.slice(0, maxLength).trimEnd()}…` : fact.text;
            return (
              <li key={fact.id} className={`${B}__item`}>
                <RdsChip
                  variant="outlined"
                  className={clsx(`${B}__chip`, `${B}__chip--${status}`)}
                  label={
                    <>
                      {status !== 'existing' && <span className={`${B}__status`}>{labels[status]}</span>}
                      {short ? (
                        <RdsTooltip title={fact.text} describeChild>
                          <span className={`${B}__text`} tabIndex={0}>
                            <span aria-hidden="true">{text}</span>
                            <span className={`${B}__hidden`}>{fact.text}</span>
                          </span>
                        </RdsTooltip>
                      ) : (
                        <span className={`${B}__text`}>{text}</span>
                      )}
                      {onForget && (
                        <RdsIconButton
                          size="small"
                          className={`${B}__forget`}
                          aria-label={`${labels.forget}: ${fact.text}`}
                          icon={<CloseIcon />}
                          onClick={() => forget(fact, index)}
                        />
                      )}
                    </>
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
    </RdsBox>
  );
};

export default RdsCompAiMemoryChips;
