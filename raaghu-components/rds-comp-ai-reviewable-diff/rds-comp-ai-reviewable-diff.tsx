import { useRef, useState, type HTMLAttributes, type Ref } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsCompAiCodeDiff, { type RdsAiDiffLine } from '../rds-comp-ai-code-diff/rds-comp-ai-code-diff';
import './rds-comp-ai-reviewable-diff.scss';

export type RdsAiDiffDecision = 'kept' | 'discarded';

export interface RdsAiDiffBlock {
  id: string;
  lines: RdsAiDiffLine[];
}

export interface RdsCompAiReviewableDiffLabels {
  block: (position: number) => string;
  keep: string;
  discard: string;
  action: (action: string, block: string) => string;
  kept: string;
  discarded: string;
  added: string;
  removed: string;
  summary: (kept: number, total: number) => string;
  left: (count: number) => string;
  apply: (count: number) => string;
  changes: (block: string, fileName: string) => string;
}

export interface RdsCompAiReviewableDiffProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'defaultValue' | 'onChange'> {
  fileName: string;
  blocks: RdsAiDiffBlock[];
  value?: Record<string, RdsAiDiffDecision>;
  defaultValue?: Record<string, RdsAiDiffDecision>;
  onKeep?: (id: string) => void;
  onDiscard?: (id: string) => void;
  onApply?: (keptIds: string[]) => void;
  readOnly?: boolean;
  labels?: Partial<RdsCompAiReviewableDiffLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiReviewableDiffLabels = {
  block: (position) => `Change ${position}`,
  keep: 'Keep',
  discard: 'Discard',
  action: (action, block) => `${action} ${block}`,
  kept: 'Kept',
  discarded: 'Discarded',
  added: 'added',
  removed: 'removed',
  summary: (kept, total) => `${kept} of ${total} kept`,
  left: (count) => (count ? `${count} left to review` : 'All reviewed'),
  apply: (count) => `Apply ${count}`,
  changes: (block, fileName) => `${block} in ${fileName}`,
};

const RdsCompAiReviewableDiff = ({
  fileName,
  blocks,
  value,
  defaultValue = {},
  onKeep,
  onDiscard,
  onApply,
  readOnly = false,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiReviewableDiffProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [lastId, setLastId] = useState('');
  const focusId = useRef('');
  const decisions = value ?? ownValue;
  const keptIds = blocks.filter((block) => decisions[block.id] === 'kept').map((block) => block.id);
  const left = blocks.filter((block) => !decisions[block.id]).length;
  const summary = labels.summary(keptIds.length, blocks.length);
  const lastIndex = blocks.findIndex((block) => block.id === lastId);
  const lastDecision = decisions[lastId];

  const decide = (id: string, decision: RdsAiDiffDecision) => {
    focusId.current = id;
    setLastId(id);
    setOwnValue((current) => ({ ...current, [id]: decision }));
    (decision === 'kept' ? onKeep : onDiscard)?.(id);
  };

  const focusDecision = (id: string) => (node: HTMLSpanElement | null) => {
    if (node && focusId.current === id && document.activeElement === document.body) {
      focusId.current = '';
      node.focus();
    }
  };

  return (
    <RdsBox {...rest} ref={ref} className={clsx('rds-comp-ai-reviewable-diff', className)} sx={sx}>
      <RdsBox className="rds-comp-ai-reviewable-diff__bar">
        <RdsTypography component="span" className="rds-comp-ai-reviewable-diff__file">
          {fileName}
        </RdsTypography>
        <RdsTypography component="span" className="rds-comp-ai-reviewable-diff__note">
          {summary}
        </RdsTypography>
      </RdsBox>
      {blocks.map((block, index) => {
        const name = labels.block(index + 1);
        const decision = decisions[block.id];
        return (
          <RdsCompAiCodeDiff
            key={block.id}
            className={clsx(
              'rds-comp-ai-reviewable-diff__block',
              decision && `rds-comp-ai-reviewable-diff__block--${decision}`,
            )}
            fileName={fileName}
            lines={block.lines}
            labels={{ added: labels.added, removed: labels.removed, changes: () => labels.changes(name, fileName) }}
            header={
              <>
                <RdsTypography component="span" className="rds-comp-ai-reviewable-diff__name">
                  {name}
                </RdsTypography>
                {decision && (
                  <span ref={focusDecision(block.id)} className="rds-comp-ai-reviewable-diff__decision" tabIndex={-1}>
                    <span className="rds-comp-ai-reviewable-diff__hidden">{name} </span>
                    {labels[decision]}
                  </span>
                )}
                {!decision && !readOnly && (
                  <>
                    <RdsButton
                      className="rds-comp-ai-reviewable-diff__discard"
                      variant="transparent"
                      size="small"
                      textCase="unset"
                      startIcon={<CloseIcon />}
                      aria-label={labels.action(labels.discard, name)}
                      onClick={() => decide(block.id, 'discarded')}
                    >
                      {labels.discard}
                    </RdsButton>
                    <RdsButton
                      className="rds-comp-ai-reviewable-diff__keep"
                      variant="outlined"
                      color="success"
                      size="small"
                      textCase="unset"
                      startIcon={<CheckIcon />}
                      aria-label={labels.action(labels.keep, name)}
                      onClick={() => decide(block.id, 'kept')}
                    >
                      {labels.keep}
                    </RdsButton>
                  </>
                )}
              </>
            }
          />
        );
      })}
      {!readOnly && (
        <RdsBox className="rds-comp-ai-reviewable-diff__bar rds-comp-ai-reviewable-diff__footer">
          <RdsTypography component="span" className="rds-comp-ai-reviewable-diff__note">
            {labels.left(left)}
          </RdsTypography>
          <RdsButton
            variant="filled"
            size="small"
            textCase="unset"
            disabled={left > 0 || !blocks.length}
            onClick={() => onApply?.(keptIds)}
          >
            {labels.apply(keptIds.length)}
          </RdsButton>
        </RdsBox>
      )}
      <span className="rds-comp-ai-reviewable-diff__hidden" role="status">
        {lastDecision && lastIndex >= 0 ? `${labels.block(lastIndex + 1)} ${labels[lastDecision]}. ${summary}` : ''}
      </span>
    </RdsBox>
  );
};

RdsCompAiReviewableDiff.displayName = 'RdsCompAiReviewableDiff';
export default RdsCompAiReviewableDiff;
