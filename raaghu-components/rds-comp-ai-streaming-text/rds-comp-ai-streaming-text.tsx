import { memo, useState, type HTMLAttributes, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-streaming-text.scss';

export interface RdsCompAiStreamingTextProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  children: string;
  streaming?: boolean;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

interface Token {
  start: number;
  text: string;
  code: boolean;
}

const tokenize = (source: string, streaming: boolean): Token[] => {
  const parts = source.split('`');
  const tokens: Token[] = [];
  let start = 0;

  parts.forEach((part, index) => {
    const unclosed = index % 2 === 1 && index === parts.length - 1;
    const code = index % 2 === 1 && (!unclosed || streaming);
    if (code) {
      if (part) tokens.push({ start, text: part, code });
    } else {
      const text = unclosed ? `\`${part}` : part;
      for (const match of text.matchAll(/\s+|\S+/g)) {
        tokens.push({ start: start + match.index - (unclosed ? 1 : 0), text: match[0], code });
      }
    }
    start += part.length + 1;
  });

  return tokens;
};

const Word = memo(({ text, code, streaming }: { text: string; code: boolean; streaming: boolean }) => {
  const [fresh] = useState(streaming);
  const Tag = code ? 'code' : 'span';
  return (
    <Tag className={clsx(code && 'rds-comp-ai-streaming-text__code', fresh && 'rds-comp-ai-streaming-text__new')}>{text}</Tag>
  );
});
Word.displayName = 'RdsCompAiStreamingTextWord';

const RdsCompAiStreamingText = ({
  children,
  streaming = false,
  className,
  ref,
  ...rest
}: RdsCompAiStreamingTextProps) => (
  <RdsTypography
    {...rest}
    ref={ref}
    component="div"
    className={clsx('rds-comp-ai-streaming-text', className)}
    aria-busy={streaming || undefined}
  >
    {tokenize(children ?? '', streaming).map((token) =>
      !token.code && !token.text.trim() ? (
        token.text
      ) : (
        <Word key={token.start} text={token.text} code={token.code} streaming={streaming} />
      ),
    )}
    {streaming && <span className="rds-comp-ai-streaming-text__caret" aria-hidden="true" />}
  </RdsTypography>
);

RdsCompAiStreamingText.displayName = 'RdsCompAiStreamingText';
export default RdsCompAiStreamingText;
