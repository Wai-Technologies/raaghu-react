import { useEffect, useId, useRef, useState, type FocusEvent, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LanguageIcon from '@mui/icons-material/Language';
import { Box, ButtonBase, ClickAwayListener, Popper } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsCollapse from '../../raaghu-elements/rds-collapse/rds-collapse';
import { isSafeLink, resolveUrl } from '../rds-comp-ai-markdown/markdown-parser';
import './rds-comp-ai-sources.scss';

export interface RdsAiSource {
  id: string;
  title: string;
  url?: string;
  description?: string;
  author?: string;
  date?: string;
  icon?: ReactNode;
}

export interface RdsCompAiSourcesLabels {
  sources: string;
  document: string;
  newTab: string;
}

export interface RdsCompAiSourcesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  sources: RdsAiSource[];
  layout?: 'grid' | 'list';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<RdsCompAiSourcesLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

export interface RdsCompAiInlineCitationLabels {
  source: string;
  openSource: string;
  newTab: string;
}

export interface RdsCompAiInlineCitationProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'color'> {
  index: number;
  source: RdsAiSource;
  labels?: Partial<RdsCompAiInlineCitationLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLSpanElement>;
}

const DEFAULT_LABELS: RdsCompAiSourcesLabels = {
  sources: 'Sources',
  document: 'Document',
  newTab: 'opens in a new tab',
};

const DEFAULT_CITATION_LABELS: RdsCompAiInlineCitationLabels = {
  source: 'Source',
  openSource: 'Open source',
  newTab: 'opens in a new tab',
};

const sourceHost = (url: string) => (isSafeLink(url) ? resolveUrl(url)?.hostname.replace(/^www\./, '') : undefined);

const SourceLink = ({ url, newTabLabel, children }: { url: string; newTabLabel: string; children: ReactNode }) => (
  <a className="rds-comp-ai-sources__link" href={url} target="_blank" rel="noopener noreferrer">
    {children}
    <span className="rds-comp-ai-sources__hidden"> ({newTabLabel})</span>
  </a>
);

const SourceCard = ({ source, number, labels }: { source: RdsAiSource; number: number; labels: RdsCompAiSourcesLabels }) => {
  const { title, url, description, author, date, icon } = source;
  const Icon = url ? LanguageIcon : DescriptionOutlinedIcon;
  const meta = [url ? sourceHost(url) : labels.document, author, date].filter(Boolean).join(' · ');
  const linked = !!url && isSafeLink(url);

  return (
    <RdsCard variant="outlined" showIndicator={false} className="rds-comp-ai-sources__card">
      <span className="rds-comp-ai-sources__meta">
        <span className="rds-comp-ai-sources__number">{number}</span>
        {icon ?? <Icon fontSize="inherit" aria-hidden="true" />}
        {meta}
      </span>
      <span className="rds-comp-ai-sources__title">
        {linked ? (
          <SourceLink url={url} newTabLabel={labels.newTab}>
            {title}
          </SourceLink>
        ) : (
          title
        )}
      </span>
      {description && <span className="rds-comp-ai-sources__text">{description}</span>}
      {url && !linked && <span className="rds-comp-ai-sources__text">{url}</span>}
    </RdsCard>
  );
};

const RdsCompAiSources = ({
  sources,
  layout = 'grid',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiSourcesProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const listId = useId();

  const toggle = () => {
    setOwnOpen(!open);
    onOpenChange?.(!open);
  };

  return (
    <Box {...rest} ref={ref} className={clsx('rds-comp-ai-sources', className)} sx={sx}>
      <ButtonBase className="rds-comp-ai-sources__toggle" aria-expanded={open} aria-controls={listId} onClick={toggle}>
        {labels.sources} ({sources.length})
        <ExpandMoreIcon className="rds-comp-ai-sources__arrow" fontSize="inherit" aria-hidden="true" />
      </ButtonBase>
      <RdsCollapse hideToggle in={open} id={listId}>
        <ol className={clsx('rds-comp-ai-sources__list', `rds-comp-ai-sources__list--${layout}`)}>
          {sources.map((source, index) => (
            <li key={source.id}>
              <SourceCard source={source} number={index + 1} labels={labels} />
            </li>
          ))}
        </ol>
      </RdsCollapse>
    </Box>
  );
};

export const RdsCompAiInlineCitation = ({
  index,
  source,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiInlineCitationProps) => {
  const labels = { ...DEFAULT_CITATION_LABELS, ...labelsProp };
  const [open, setOpen] = useState(false);
  const [marker, setMarker] = useState<HTMLButtonElement | null>(null);
  const previewRef = useRef<HTMLSpanElement>(null);
  const previewId = useId();
  const { title, url, description } = source;
  const host = url ? sourceHost(url) : undefined;

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (previewRef.current?.contains(document.activeElement)) marker?.focus();
      setOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open, marker]);

  const closeOnBlur = (event: FocusEvent<HTMLSpanElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  };

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box
        component="span"
        {...rest}
        ref={ref}
        className={clsx('rds-comp-ai-citation', className)}
        sx={sx}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={(event) => {
          if (!event.currentTarget.contains(document.activeElement)) setOpen(false);
        }}
        onFocus={() => setOpen(true)}
        onBlur={closeOnBlur}
      >
        <ButtonBase
          ref={setMarker}
          className="rds-comp-ai-citation__marker"
          aria-label={`${labels.source} ${index}: ${title}`}
          aria-expanded={open}
          aria-controls={open ? previewId : undefined}
          onClick={() => setOpen(true)}
        >
          {index}
        </ButtonBase>
        <Popper
          open={open}
          anchorEl={marker}
          disablePortal
          placement="bottom-start"
          slots={{ root: 'span' }}
          className="rds-comp-ai-citation__popper"
        >
          <span ref={previewRef} id={previewId} className="rds-comp-ai-citation__preview" role="group" aria-label={title}>
            <span className="rds-comp-ai-citation__title">{title}</span>
            {host && <span className="rds-comp-ai-citation__text">{host}</span>}
            {description && <span className="rds-comp-ai-citation__text">{description}</span>}
            {url &&
              (isSafeLink(url) ? (
                <SourceLink url={url} newTabLabel={labels.newTab}>
                  {labels.openSource}
                </SourceLink>
              ) : (
                <span className="rds-comp-ai-citation__text">{url}</span>
              ))}
          </span>
        </Popper>
      </Box>
    </ClickAwayListener>
  );
};

RdsCompAiSources.displayName = 'RdsCompAiSources';
RdsCompAiInlineCitation.displayName = 'RdsCompAiInlineCitation';
export default RdsCompAiSources;
