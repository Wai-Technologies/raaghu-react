import { useId, useState, type HTMLAttributes, type MouseEvent, type Ref } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import SearchIcon from '@mui/icons-material/Search';
import { Box, ButtonBase, CircularProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsAvatar from '../../raaghu-elements/rds-avatar/rds-avatar';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsSkeleton from '../../raaghu-elements/rds-skeleton/rds-skeleton';
import type { RdsAiToolStatus } from '../ai-shared/types';
import { isSafeLink, resolveUrl } from '../rds-comp-ai-markdown/markdown-parser';
import './rds-comp-ai-web-search.scss';

export interface RdsAiWebSearchResult {
  id: string;
  title: string;
  url: string;
  siteName?: string;
}

export interface RdsCompAiWebSearchLabels {
  query: string;
  searching: string;
  result: string;
  results: string;
  noResults: string;
  failed: string;
  resultList: string;
  newTab: string;
  showMore: string;
  showLess: string;
}

export interface RdsCompAiWebSearchProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'results'> {
  query: string;
  results?: RdsAiWebSearchResult[];
  status?: RdsAiToolStatus;
  errorText?: string;
  maxVisibleResults?: number;
  defaultExpanded?: boolean;
  skeletonCount?: number;
  onResultClick?: (result: RdsAiWebSearchResult, event: MouseEvent<HTMLAnchorElement>) => void;
  labels?: Partial<RdsCompAiWebSearchLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiWebSearchLabels = {
  query: 'Searched the web for',
  searching: 'Searching',
  result: 'result',
  results: 'results',
  noResults: 'No results',
  failed: 'Search failed',
  resultList: 'Search results',
  newTab: 'opens in a new tab',
  showMore: 'Show more',
  showLess: 'Show less',
};

const hostOf = (url: string) => (isSafeLink(url) ? resolveUrl(url)?.hostname.replace(/^www\./, '') : undefined);

const StatusIcon = ({ status, empty }: { status: RdsAiToolStatus; empty: boolean }) => {
  if (status === 'running') return <CircularProgress size="var(--rds-font-size-sm)" color="inherit" aria-hidden="true" />;
  if (status === 'error') return <ErrorOutlineIcon fontSize="inherit" aria-hidden="true" />;
  return empty ? <SearchIcon fontSize="inherit" aria-hidden="true" /> : <CheckCircleOutlineIcon fontSize="inherit" aria-hidden="true" />;
};

const RdsCompAiWebSearch = ({
  query,
  results = [],
  status = 'complete',
  errorText,
  maxVisibleResults,
  defaultExpanded = false,
  skeletonCount = 3,
  onResultClick,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiWebSearchProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [expanded, setExpanded] = useState(defaultExpanded);
  const listId = useId();
  const count = results.length;
  const empty = status === 'complete' && count === 0;
  const limit = maxVisibleResults !== undefined && maxVisibleResults > 0 ? Math.floor(maxVisibleResults) : undefined;
  const canCollapse = limit !== undefined && count > limit;
  const visible = canCollapse && !expanded ? results.slice(0, limit) : results;
  const hiddenCount = count - visible.length;

  let statusText = `${count} ${count === 1 ? labels.result : labels.results}`;
  if (status === 'running') statusText = labels.searching;
  else if (status === 'error') statusText = labels.failed;
  else if (empty) statusText = labels.noResults;

  return (
    <Box
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-web-search', `rds-comp-ai-web-search--${empty ? 'empty' : status}`, className)}
      sx={sx}
      aria-busy={status === 'running' || undefined}
    >
      <div className="rds-comp-ai-web-search__header">
        <RdsChip
          className="rds-comp-ai-web-search__query"
          variant="outlined"
          size="small"
          icon={<SearchIcon aria-hidden="true" />}
          label={
            <>
              <span className="rds-comp-ai-web-search__hidden">{labels.query}: </span>
              {query}
            </>
          }
        />
        <span className="rds-comp-ai-web-search__status" role="status">
          <StatusIcon status={status} empty={empty} />
          {statusText}
        </span>
      </div>
      {status === 'error' && errorText && <p className="rds-comp-ai-web-search__error">{errorText}</p>}
      {count > 0 && (
        <ol id={listId} className="rds-comp-ai-web-search__list" aria-label={labels.resultList}>
          {visible.map((result) => {
            const host = hostOf(result.url);
            const site = result.siteName ?? host;
            const letter = (site ?? result.title).trim().charAt(0).toUpperCase();
            return (
              <li key={result.id} className="rds-comp-ai-web-search__item">
                <RdsAvatar size="smallest" showName={false} className="rds-comp-ai-web-search__icon" aria-hidden="true">
                  {letter}
                </RdsAvatar>
                <span className="rds-comp-ai-web-search__body">
                  {host ? (
                    <a
                      className="rds-comp-ai-web-search__link"
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(event) => onResultClick?.(result, event)}
                    >
                      {result.title}
                      <span className="rds-comp-ai-web-search__hidden"> ({labels.newTab})</span>
                    </a>
                  ) : (
                    <span className="rds-comp-ai-web-search__title">{result.title}</span>
                  )}
                  <span className="rds-comp-ai-web-search__site">{site ?? result.url}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {status === 'running' && count === 0 && (
        <div className="rds-comp-ai-web-search__loading" aria-hidden="true">
          {Array.from({ length: skeletonCount }, (_, index) => (
            <span key={index} className="rds-comp-ai-web-search__item">
              <RdsSkeleton variant="circular" className="rds-comp-ai-web-search__skeleton-icon" />
              <span className="rds-comp-ai-web-search__body">
                <RdsSkeleton variant="text" className="rds-comp-ai-web-search__skeleton-title" />
                <RdsSkeleton variant="text" className="rds-comp-ai-web-search__skeleton-site" />
              </span>
            </span>
          ))}
        </div>
      )}
      {canCollapse && (
        <ButtonBase
          className="rds-comp-ai-web-search__toggle"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? labels.showLess : `${labels.showMore} (${hiddenCount})`}
        </ButtonBase>
      )}
    </Box>
  );
};

RdsCompAiWebSearch.displayName = 'RdsCompAiWebSearch';
export default RdsCompAiWebSearch;
