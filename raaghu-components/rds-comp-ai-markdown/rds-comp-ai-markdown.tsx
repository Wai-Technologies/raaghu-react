import { Fragment, memo, useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { Box, Checkbox } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import clsx from 'clsx';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsDivider from '../../raaghu-elements/rds-divider/rds-divider';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import { parseBlocks, renderInline, resolveUrl, toLines, type Block, type InlineOptions } from './markdown-parser';
import './rds-comp-ai-markdown.scss';

export interface RdsCompAiMarkdownLabels {
  code: string;
  copy: string;
  copied: string;
  table: string;
  done: string;
  notDone: string;
  loadImage: (host: string) => string;
}

export interface RdsCompAiMarkdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  children: string;
  streaming?: boolean;
  allowedImageOrigins?: string[];
  labels?: Partial<RdsCompAiMarkdownLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiMarkdownLabels = {
  code: 'Code',
  copy: 'Copy code',
  copied: 'Copied',
  table: 'Table',
  done: 'Completed',
  notDone: 'Not completed',
  loadImage: (host) => `Load image from ${host}`,
};

const NO_ORIGINS: string[] = [];

interface MarkdownCodeBlockLabels {
  code: string;
  copy: string;
  copied: string;
}

const COPIED_MS = 2000;

const MarkdownCodeBlock = ({ code, language, labels }: { code: string; language: string; labels: MarkdownCodeBlockLabels }) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <div className="rds-comp-ai-markdown__code-block">
      <div className="rds-comp-ai-markdown__code-header">
        <span>{language || labels.code}</span>
        <RdsIconButton
          className="rds-comp-ai-markdown__copy"
          size="small"
          tooltip={labels.copy}
          icon={copied ? <CheckIcon /> : <ContentCopyIcon />}
          onClick={copy}
        />
        <span className="rds-comp-ai-markdown__status" role="status">
          {copied ? labels.copied : ''}
        </span>
      </div>
      <pre className="rds-comp-ai-markdown__pre" tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
};

interface MarkdownImageProps {
  src: string;
  alt: string;
  inLink: boolean;
  allowedOrigins: string[];
  loadLabel: (host: string) => string;
}

const MarkdownImage = ({ src, alt, inLink, allowedOrigins, loadLabel }: MarkdownImageProps) => {
  const [loadedSrc, setLoadedSrc] = useState('');
  const url = resolveUrl(src);
  if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) return <>{alt}</>;

  const sameOrigin = typeof window !== 'undefined' && url.origin === window.location.origin;
  const allowed = sameOrigin || loadedSrc === src || allowedOrigins.some((origin) => resolveUrl(origin)?.origin === url.origin);
  if (allowed) return <img className="rds-comp-ai-markdown__image" src={src} alt={alt} referrerPolicy="no-referrer" />;
  if (inLink) return <>{alt || url.host}</>;

  return (
    <RdsButton
      className="rds-comp-ai-markdown__load-image"
      variant="outlined"
      size="small"
      textCase="unset"
      showLeftIcon
      changeLeftIcon={<ImageOutlinedIcon />}
      onClick={() => setLoadedSrc(src)}
    >
      {alt ? `${loadLabel(url.host)}: ${alt}` : loadLabel(url.host)}
    </RdsButton>
  );
};

interface RenderContext {
  labels: RdsCompAiMarkdownLabels;
  inline: InlineOptions;
}

const renderBlock = (block: Block, key: number, context: RenderContext, tight = false): ReactNode => {
  const { labels, inline } = context;
  const text = (value: string) => renderInline(value, inline);

  switch (block.type) {
    case 'paragraph':
      return tight ? (
        <Fragment key={key}>{text(block.text)}</Fragment>
      ) : (
        <RdsTypography key={key} className="rds-comp-ai-markdown__paragraph" component="p">
          {text(block.text)}
        </RdsTypography>
      );
    case 'heading':
      return (
        <RdsTypography
          key={key}
          className={`rds-comp-ai-markdown__heading rds-comp-ai-markdown__heading--${block.level}`}
          component={`h${block.level}`}
        >
          {text(block.text)}
        </RdsTypography>
      );
    case 'code':
      return <MarkdownCodeBlock key={key} code={block.code} language={block.language} labels={labels} />;
    case 'quote':
      return (
        <blockquote key={key} className="rds-comp-ai-markdown__quote">
          {block.blocks.map((child, index) => renderBlock(child, index, context))}
        </blockquote>
      );
    case 'rule':
      return <RdsDivider key={key} className="rds-comp-ai-markdown__rule" size="small" />;
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul';
      return (
        <List key={key} className="rds-comp-ai-markdown__list" start={block.ordered && block.start !== 1 ? block.start : undefined}>
          {block.items.map((item, index) => (
            <li key={index} className={clsx(item.checked !== undefined && 'rds-comp-ai-markdown__task')}>
              {item.checked !== undefined && (
                <Checkbox
                  className="rds-comp-ai-markdown__checkbox"
                  size="small"
                  checked={item.checked}
                  disabled
                  slotProps={{ input: { 'aria-label': item.checked ? labels.done : labels.notDone } }}
                />
              )}
              {item.blocks.map((child, childIndex) => renderBlock(child, childIndex, context, !block.loose))}
            </li>
          ))}
        </List>
      );
    }
    case 'table':
      return (
        <div key={key} className="rds-comp-ai-markdown__table-scroll" role="group" aria-label={labels.table} tabIndex={0}>
          <table className="rds-comp-ai-markdown__table">
            <thead>
              <tr>
                {block.head.map((cell, column) => (
                  <th key={column} align={block.align[column]} scope="col">
                    {text(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td key={column} align={block.align[column]}>
                      {text(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
};

const RdsCompAiMarkdown = ({
  children,
  streaming = false,
  allowedImageOrigins = NO_ORIGINS,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiMarkdownProps) => {
  const blocks = useMemo(() => parseBlocks(toLines(children ?? '')), [children]);
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const context: RenderContext = {
    labels,
    inline: {
      renderImage: (key, src, alt, inLink) => (
        <MarkdownImage key={key} src={src} alt={alt} inLink={inLink} allowedOrigins={allowedImageOrigins} loadLabel={labels.loadImage} />
      ),
    },
  };

  return (
    <Box {...rest} ref={ref} className={clsx('rds-comp-ai-markdown', className)} sx={sx} aria-busy={streaming || undefined}>
      {blocks.map((block, index) => renderBlock(block, index, context))}
    </Box>
  );
};

const MemoizedMarkdown = memo(RdsCompAiMarkdown);
MemoizedMarkdown.displayName = 'RdsCompAiMarkdown';
export default MemoizedMarkdown;
