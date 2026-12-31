import {
  useCallback,
  useId,
  useMemo,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import BookmarkBorderOutlinedIcon from '@mui/icons-material/BookmarkBorderOutlined';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsSearch from '../../raaghu-elements/rds-search/rds-search';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import RdsCompEmptyState from '../rds-comp-empty-state/rds-comp-empty-state';
import VisuallyHidden from '../../raaghu-elements/shared/components/visually-hidden';
import './rds-comp-ai-prompt-library.scss';

const VARIABLE_PATTERN = /\{([^{}]+)\}/g;

export interface RdsAiSavedPrompt {
  id: string;
  name: string;
  body: string;
  variables: readonly string[];
}

export interface RdsCompAiPromptLibraryLabels {
  search: string;
  list: string;
  empty: string;
  noResults: (query: string) => string;
  variable: string;
  variables: string;
  resultCount: (count: number) => string;
}

export interface RdsCompAiPromptLibraryProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  prompts: readonly RdsAiSavedPrompt[];
  query: string;
  selectedId: string;
  onQueryChange?: (query: string) => void;
  onSelect?: (id: string) => void;
  onInsert?: (id: string) => void;
  labels?: Partial<RdsCompAiPromptLibraryLabels>;
  ref?: Ref<HTMLDivElement>;
  sx?: SxProps<Theme>;
}

const DEFAULT_LABELS: RdsCompAiPromptLibraryLabels = {
  search: 'Search prompts',
  list: 'Saved prompts',
  empty: 'No saved prompts yet',
  noResults: (query) => `Nothing matches “${query}”`,
  variable: 'var',
  variables: 'vars',
  resultCount: (count) => `${count} ${count === 1 ? 'prompt' : 'prompts'}`,
};

export const filterPromptsByQuery = (
  prompts: readonly RdsAiSavedPrompt[],
  query: string,
): RdsAiSavedPrompt[] => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...prompts];
  return prompts.filter((prompt) => prompt.name.toLowerCase().includes(normalized));
};

const variableCountLabel = (count: number, labels: RdsCompAiPromptLibraryLabels) => {
  if (count <= 0) return null;
  return `${count} ${count === 1 ? labels.variable : labels.variables}`;
};

const renderBodyWithVariables = (body: string): ReactNode[] => {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  for (const match of body.matchAll(VARIABLE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      nodes.push(body.slice(lastIndex, index));
    }
    const token = match[0];
    nodes.push(
      <mark key={`${index}-${token}`} className="rds-comp-ai-prompt-library__body-variable">
        {token}
      </mark>,
    );
    lastIndex = index + token.length;
  }
  if (lastIndex < body.length) {
    nodes.push(body.slice(lastIndex));
  }
  return nodes.length > 0 ? nodes : [body];
};

const RdsCompAiPromptLibrary = ({
  prompts,
  query,
  selectedId,
  onQueryChange,
  onSelect,
  onInsert,
  labels: labelsProp,
  className,
  ref,
  sx,
  ...rest
}: RdsCompAiPromptLibraryProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const listboxId = useId();
  const searchId = useId();
  const previewId = useId();
  const selectable = Boolean(onSelect);

  const filtered = useMemo(() => filterPromptsByQuery(prompts, query), [prompts, query]);
  const effectiveSelectedId = useMemo(() => {
    if (filtered.some((prompt) => prompt.id === selectedId)) return selectedId;
    return filtered[0]?.id ?? '';
  }, [filtered, selectedId]);

  const selectedPrompt = useMemo(
    () => filtered.find((prompt) => prompt.id === effectiveSelectedId),
    [filtered, effectiveSelectedId],
  );

  const moveSelection = useCallback(
    (delta: number) => {
      if (!selectable || filtered.length === 0) return;
      const index = filtered.findIndex((prompt) => prompt.id === effectiveSelectedId);
      const next = filtered[(index + delta + filtered.length) % filtered.length];
      if (next) onSelect?.(next.id);
    },
    [effectiveSelectedId, filtered, onSelect, selectable],
  );

  const insertPrompt = useCallback(
    (id: string) => {
      if (id && onInsert) onInsert(id);
    },
    [onInsert],
  );

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!selectable) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveSelection(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveSelection(-1);
    } else if (event.key === 'Enter' && effectiveSelectedId) {
      event.preventDefault();
      insertPrompt(effectiveSelectedId);
    }
  };

  const handleOptionActivate = (id: string) => {
    if (selectable) {
      onSelect?.(id);
    } else if (onInsert) {
      insertPrompt(id);
    }
  };

  const trimmedQuery = query.trim();
  const showEmpty = prompts.length === 0;
  const showNoResults = !showEmpty && filtered.length === 0 && trimmedQuery.length > 0;

  return (
    <RdsBox
      {...rest}
      ref={ref}
      className={clsx('rds-comp-ai-prompt-library', className)}
      sx={sx}
    >
      <RdsBox className="rds-comp-ai-prompt-library__search">
        <BookmarkBorderOutlinedIcon
          className="rds-comp-ai-prompt-library__search-icon"
          aria-hidden="true"
        />
        <RdsSearch
          id={searchId}
          className="rds-comp-ai-prompt-library__search-field"
          value={query}
          placeholder={labels.search}
          showSearchIcon={false}
          showClearButton={Boolean(query)}
          onChange={(value) => onQueryChange?.(value)}
          onClear={() => onQueryChange?.('')}
          fullWidth
          role="combobox"
          aria-expanded={filtered.length > 0}
          aria-controls={listboxId}
          aria-autocomplete="list"
        />
      </RdsBox>

      {!showEmpty && (
        <VisuallyHidden aria-live="polite" aria-atomic="true">
          {labels.resultCount(filtered.length)}
        </VisuallyHidden>
      )}

      {showEmpty ? (
        <RdsCompEmptyState
          variant="minimal"
          label={labels.empty}
          image={null}
          action={null}
          className="rds-comp-ai-prompt-library__empty"
        />
      ) : showNoResults ? (
        <RdsTypography
          component="p"
          role="status"
          className="rds-comp-ai-prompt-library__no-results"
        >
          {labels.noResults(trimmedQuery)}
        </RdsTypography>
      ) : (
        <RdsBox
          id={listboxId}
          role="listbox"
          aria-label={labels.list}
          aria-activedescendant={effectiveSelectedId ? `${listboxId}-${effectiveSelectedId}` : undefined}
          className="rds-comp-ai-prompt-library__list"
          tabIndex={selectable ? 0 : -1}
          onKeyDown={handleListKeyDown}
        >
          {filtered.map((prompt) => {
            const selected = prompt.id === effectiveSelectedId;
            const varLabel = variableCountLabel(prompt.variables.length, labels);
            return (
              <RdsButton
                key={prompt.id}
                id={`${listboxId}-${prompt.id}`}
                role="option"
                aria-selected={selected}
                variant="transparent"
                textCase="unset"
                className={clsx(
                  'rds-comp-ai-prompt-library__option',
                  selected && 'rds-comp-ai-prompt-library__option--selected',
                )}
                tabIndex={selectable ? (selected ? 0 : -1) : 0}
                onClick={() => handleOptionActivate(prompt.id)}
                onDoubleClick={() => insertPrompt(prompt.id)}
              >
                <span className="rds-comp-ai-prompt-library__option-name">{prompt.name}</span>
                {varLabel && (
                  <span className="rds-comp-ai-prompt-library__option-vars">{varLabel}</span>
                )}
              </RdsButton>
            );
          })}
        </RdsBox>
      )}

      {selectedPrompt && !showEmpty && !showNoResults && (
        <RdsBox
          id={previewId}
          className="rds-comp-ai-prompt-library__preview"
          aria-labelledby={`${previewId}-label`}
        >
          <VisuallyHidden id={`${previewId}-label`}>{selectedPrompt.name}</VisuallyHidden>
          <RdsTypography component="p" className="rds-comp-ai-prompt-library__preview-body">
            {renderBodyWithVariables(selectedPrompt.body)}
          </RdsTypography>
          {selectedPrompt.variables.length > 0 && (
            <ul className="rds-comp-ai-prompt-library__variable-list">
              {selectedPrompt.variables.map((name) => (
                <li key={name}>
                  <RdsChip
                    size="small"
                    variant="outlined"
                    className="rds-comp-ai-prompt-library__variable-chip"
                    label={`{${name}}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </RdsBox>
      )}
    </RdsBox>
  );
};

RdsCompAiPromptLibrary.displayName = 'RdsCompAiPromptLibrary';
export default RdsCompAiPromptLibrary;