import { useId, useState, type HTMLAttributes, type KeyboardEvent, type Ref } from 'react';
import BookmarkBorderOutlinedIcon from '@mui/icons-material/BookmarkBorderOutlined';
import InputAdornment from '@mui/material/InputAdornment';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsSearch from '../../raaghu-elements/rds-search/rds-search';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import VisuallyHidden from '../../raaghu-elements/shared/components/visually-hidden';
import './rds-comp-ai-prompt-library.scss';

const VARIABLE_PATTERN = /(\{\{[^{}]+\}\}|\{[^{}]+\})/g;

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
  insert: string;
  resultCount: (count: number) => string;
}

export interface RdsCompAiPromptLibraryProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  prompts: readonly RdsAiSavedPrompt[];
  query: string;
  selectedId?: string;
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
  insert: 'Insert',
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

const B = 'rds-comp-ai-prompt-library';

const RdsCompAiPromptLibrary = ({
  prompts,
  query,
  selectedId = '',
  onQueryChange,
  onSelect,
  onInsert,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiPromptLibraryProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const listId = useId();
  const searchId = useId();
  const [ownId, setOwnId] = useState(selectedId);

  const filtered = filterPromptsByQuery(prompts, query);
  const currentId = onSelect ? selectedId : ownId;
  const selected = filtered.find((prompt) => prompt.id === currentId) ?? filtered[0];
  const activeId = selected && `${listId}-${selected.id}`;

  const select = (id: string) => {
    setOwnId(id);
    onSelect?.(id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!selected || (event.target as HTMLElement).closest('button')) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      onInsert?.(selected.id);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = filtered[(filtered.indexOf(selected) + step + filtered.length) % filtered.length];
      select(next.id);
      document.getElementById(`${listId}-${next.id}`)?.scrollIntoView?.({ block: 'nearest' });
    }
  };

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      <RdsSearch
        id={searchId}
        value={query}
        placeholder={labels.search}
        showSearchIcon={false}
        onChange={(value) => onQueryChange?.(value)}
        onKeyDown={handleKeyDown}
        size="small"
        fullWidth
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <BookmarkBorderOutlinedIcon fontSize="small" aria-hidden="true" />
              </InputAdornment>
            ),
          },
          htmlInput: {
            role: 'combobox',
            'aria-label': labels.search,
            'aria-expanded': filtered.length > 0,
            'aria-controls': selected && listId,
            'aria-activedescendant': activeId,
            'aria-autocomplete': 'list',
          },
        }}
      />

      {prompts.length > 0 && (
        <VisuallyHidden aria-live="polite" aria-atomic="true">
          {labels.resultCount(filtered.length)}
        </VisuallyHidden>
      )}

      {!selected ? (
        <RdsTypography component="p" className={`${B}__message`}>
          {prompts.length === 0 ? labels.empty : labels.noResults(query.trim())}
        </RdsTypography>
      ) : (
        <>
          <RdsBox
            id={listId}
            role="listbox"
            aria-label={labels.list}
            aria-activedescendant={activeId}
            className={`${B}__list`}
            tabIndex={-1}
            onKeyDown={handleKeyDown}
          >
            {filtered.map((prompt) => (
              <RdsBox
                key={prompt.id}
                id={`${listId}-${prompt.id}`}
                role="option"
                aria-selected={prompt === selected}
                className={`${B}__option`}
                onClick={() => select(prompt.id)}
                onDoubleClick={() => onInsert?.(prompt.id)}
              >
                <span className={`${B}__option-name`}>{prompt.name}</span>
                {prompt.variables.length > 0 && (
                  <span className={`${B}__option-vars`}>
                    {`${prompt.variables.length} ${prompt.variables.length === 1 ? labels.variable : labels.variables}`}
                  </span>
                )}
              </RdsBox>
            ))}
          </RdsBox>

          <RdsBox className={`${B}__preview`} role="group" aria-label={selected.name}>
            <RdsTypography component="p" className={`${B}__preview-body`}>
              {selected.body.split(VARIABLE_PATTERN).map((part, index) =>
                index % 2 ? (
                  <mark key={index} className={`${B}__body-variable`}>
                    {part}
                  </mark>
                ) : (
                  part
                ),
              )}
            </RdsTypography>
            {selected.variables.length > 0 && (
              <ul className={`${B}__variable-list`}>
                {selected.variables.map((name) => (
                  <li key={name}>
                    <RdsChip size="small" variant="outlined" className={`${B}__variable-chip`} label={`{${name}}`} />
                  </li>
                ))}
              </ul>
            )}
            {onInsert && (
              <RdsButton size="small" className={`${B}__insert`} onClick={() => onInsert(selected.id)}>
                {labels.insert}
              </RdsButton>
            )}
          </RdsBox>
        </>
      )}
    </RdsBox>
  );
};

RdsCompAiPromptLibrary.displayName = 'RdsCompAiPromptLibrary';
export default RdsCompAiPromptLibrary;
