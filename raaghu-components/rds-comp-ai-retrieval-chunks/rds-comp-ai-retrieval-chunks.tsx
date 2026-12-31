import { useId, useState, type HTMLAttributes, type Ref } from 'react';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsProgress from '../../raaghu-elements/rds-progress/rds-progress';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import type { RdsAiToolStatus } from '../ai-shared/types';
import './rds-comp-ai-retrieval-chunks.scss';

export interface RdsAiRetrievalChunk {
  id: string;
  text: string;
  source: string;
  location?: string;
  score: number;
}

export interface RdsCompAiRetrievalChunksLabels {
  query: string;
  searching: string;
  chunk: string;
  chunks: string;
  noResults: string;
  failed: string;
  list: string;
  score: string;
  showMore: string;
  showLess: string;
}

export interface RdsCompAiRetrievalChunksProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  query: string;
  chunks?: RdsAiRetrievalChunk[];
  status?: RdsAiToolStatus;
  previewLength?: number;
  labels?: Partial<RdsCompAiRetrievalChunksLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiRetrievalChunksLabels = {
  query: 'Searched for',
  searching: 'Searching',
  chunk: 'passage',
  chunks: 'passages',
  noResults: 'No passages found',
  failed: 'Search failed',
  list: 'Retrieved passages',
  score: 'Relevance score',
  showMore: 'Show more',
  showLess: 'Show less',
};

const B = 'rds-comp-ai-retrieval-chunks';

const Chunk = ({ chunk, previewLength, labels }: { chunk: RdsAiRetrievalChunk; previewLength: number; labels: RdsCompAiRetrievalChunksLabels }) => {
  const [open, setOpen] = useState(false);
  const textId = useId();
  const score = Math.min(1, Math.max(0, chunk.score));
  const long = chunk.text.length > previewLength;
  const text = long && !open ? `${chunk.text.slice(0, previewLength).trimEnd()}…` : chunk.text;

  return (
    <RdsCard variant="outlined" showIndicator={false} className={`${B}__chunk`}>
      <RdsBox className={`${B}__meta`}>
        <RdsTypography component="span" className={`${B}__source`} title={chunk.source}>
          {chunk.source}
        </RdsTypography>
        {chunk.location && <RdsChip size="small" variant="outlined" className={`${B}__location`} label={chunk.location} />}
        <RdsBox className={`${B}__score`}>
          <RdsProgress
            shape="line"
            mode="determinate"
            value={score * 100}
            className={`${B}__bar`}
            aria-label={`${labels.score} ${score.toFixed(2)}`}
          />
          <RdsTypography component="span" className={`${B}__value`} aria-hidden="true">
            {score.toFixed(2)}
          </RdsTypography>
        </RdsBox>
      </RdsBox>
      <RdsTypography component="p" id={textId} className={`${B}__text`}>
        {text}
      </RdsTypography>
      {long && (
        <RdsButton
          variant="transparent"
          size="small"
          textCase="unset"
          className={`${B}__toggle`}
          aria-expanded={open}
          aria-controls={textId}
          onClick={() => setOpen(!open)}
        >
          {open ? labels.showLess : labels.showMore}
        </RdsButton>
      )}
    </RdsCard>
  );
};

const RdsCompAiRetrievalChunks = ({
  query,
  chunks = [],
  status = 'complete',
  previewLength = 220,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiRetrievalChunksProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const count = chunks.length;
  const empty = status === 'complete' && count === 0;

  let statusText = `${count} ${count === 1 ? labels.chunk : labels.chunks}`;
  if (status === 'running') statusText = labels.searching;
  else if (status === 'error') statusText = labels.failed;
  else if (empty) statusText = labels.noResults;

  return (
    <RdsBox
      {...rest}
      className={clsx(B, `${B}--${empty ? 'empty' : status}`, className)}
      aria-busy={status === 'running' || undefined}
    >
      <RdsBox className={`${B}__header`}>
        <RdsChip
          className={`${B}__query`}
          variant="outlined"
          size="small"
          icon={<ManageSearchIcon aria-hidden="true" />}
          label={
            <>
              <span className={`${B}__hidden`}>{labels.query}: </span>
              {query}
            </>
          }
        />
        <RdsTypography component="span" className={`${B}__status`} role="status">
          {status === 'running' && <RdsProgress shape="circular" size={14} thickness={5} aria-hidden="true" />}
          {statusText}
        </RdsTypography>
      </RdsBox>
      {count > 0 && (
        <ol className={`${B}__list`} aria-label={labels.list}>
          {chunks.map((chunk) => (
            <li key={chunk.id}>
              <Chunk chunk={chunk} previewLength={previewLength} labels={labels} />
            </li>
          ))}
        </ol>
      )}
      {status === 'running' && count === 0 && (
        <RdsBox className={`${B}__list`} aria-hidden="true">
          {[0, 1].map((index) => (
            <RdsSkeleton key={index} variant="rounded" className={`${B}__skeleton`} />
          ))}
        </RdsBox>
      )}
    </RdsBox>
  );
};

export default RdsCompAiRetrievalChunks;
