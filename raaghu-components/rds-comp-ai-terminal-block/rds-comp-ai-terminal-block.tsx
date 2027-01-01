import { useEffect, useId, useMemo, useRef, useState, type HTMLAttributes, type Ref } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { CircularProgress } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import type { RdsAiToolStatus } from '../ai-shared/types';
import { useCopy } from '../ai-shared/use-copy';
import './rds-comp-ai-terminal-block.scss';

export interface RdsCompAiTerminalBlockLabels {
  running: string;
  complete: string;
  error: string;
  output: string;
  copy: string;
  copied: string;
  showAll: string;
  showLess: string;
}

export interface RdsCompAiTerminalBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  command: string;
  path?: string;
  status: RdsAiToolStatus;
  output?: string;
  errorOutput?: string;
  duration?: string;
  maxLines?: number;
  variant?: 'light' | 'dark';
  labels?: Partial<RdsCompAiTerminalBlockLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiTerminalBlockLabels = {
  running: 'Running',
  complete: 'Done',
  error: 'Failed',
  output: 'Output',
  copy: 'Copy output',
  copied: 'Copied',
  showAll: 'Show all',
  showLess: 'Show less',
};

const COLORS = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const ESC = String.fromCharCode(27);
const BEL = String.fromCharCode(7);
const SGR = new RegExp(`^${ESC}\\[([0-9;]*)m$`);
const SEQUENCE = new RegExp(
  `(${ESC}\\[[0-?]*[ -/]*[@-~]|${ESC}\\][^${BEL}${ESC}]*(?:${BEL}|${ESC}\\\\)?|${ESC}[ -/]*[0-~]?)`,
);
const CONTROLS = new RegExp(
  `[${String.fromCharCode(0)}-${String.fromCharCode(8)}${String.fromCharCode(11)}-${String.fromCharCode(31)}${String.fromCharCode(127)}]`,
  'g',
);

interface Segment {
  text: string;
  color?: string;
  bold?: boolean;
}

const applyCodes = (params: string, style: Omit<Segment, 'text'>) => {
  const codes = params.split(';').map(Number);
  let next = style;
  for (let index = 0; index < codes.length; index += 1) {
    const code = codes[index];
    if (code === 0) next = {};
    else if (code === 1) next = { ...next, bold: true };
    else if (code === 22) next = { ...next, bold: false };
    else if (code === 39) next = { ...next, color: undefined };
    else if (code >= 30 && code <= 37) next = { ...next, color: COLORS[code - 30] };
    else if (code >= 90 && code <= 97) next = { ...next, color: COLORS[code - 90] };
    else if (code === 38 || code === 48) index += codes[index + 1] === 5 ? 2 : 4;
  }
  return next;
};

const parseLines = (value: string) => {
  const lines: Segment[][] = [[]];
  let style: Omit<Segment, 'text'> = {};
  const text = value.replace(/\r\n/g, '\n').replace(/[^\n]*\r(?!\n|$)/g, '');
  text.split(SEQUENCE).forEach((part, index) => {
    if (index % 2) {
      const sgr = SGR.exec(part);
      if (sgr) style = applyCodes(sgr[1], style);
      return;
    }
    part
      .replace(CONTROLS, '')
      .split('\n')
      .forEach((chunk, line) => {
        if (line) lines.push([]);
        if (chunk) lines[lines.length - 1].push({ ...style, text: chunk });
      });
  });
  if (!lines[lines.length - 1].length) lines.pop();
  return lines;
};

const StatusIcon = ({ status }: { status: RdsAiToolStatus }) => {
  if (status === 'running') return <CircularProgress size="var(--rds-font-size-md)" color="inherit" aria-hidden="true" />;
  const Icon = status === 'error' ? ErrorOutlineIcon : CheckCircleOutlineIcon;
  return <Icon fontSize="inherit" aria-hidden="true" />;
};

const RdsCompAiTerminalBlock = ({
  command,
  path,
  status,
  output = '',
  errorOutput = '',
  duration,
  maxLines = 10,
  variant = 'light',
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiTerminalBlockProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [expanded, setExpanded] = useState(false);
  const { copied, copy } = useCopy();
  const outputRef = useRef<HTMLElement>(null);
  const outputId = useId();
  const lines = useMemo(
    () => [
      ...parseLines(output).map((segments) => ({ segments, error: false })),
      ...parseLines(errorOutput).map((segments) => ({ segments, error: true })),
    ],
    [output, errorOutput],
  );
  const running = status === 'running';
  const long = !running && lines.length > maxLines;
  const visible = long && !expanded ? lines.slice(-maxLines) : lines;
  const plain = lines.map((line) => line.segments.map((segment) => segment.text).join('')).join('\n');

  useEffect(() => {
    const element = outputRef.current;
    if (running && element) element.scrollTop = element.scrollHeight;
  }, [running, lines]);

  return (
    <RdsBox
      {...rest}
      ref={ref}
      className={clsx(
        'rds-comp-ai-terminal-block',
        `rds-comp-ai-terminal-block--${variant}`,
        `rds-comp-ai-terminal-block--${status}`,
        className,
      )}
      sx={sx}
      aria-busy={running || undefined}
    >
      <RdsBox className="rds-comp-ai-terminal-block__header">
        <RdsBox className="rds-comp-ai-terminal-block__title">
          {path && (
            <RdsTypography component="span" className="rds-comp-ai-terminal-block__path">
              {path}
            </RdsTypography>
          )}
          <RdsTypography component="code" className="rds-comp-ai-terminal-block__command">
            {command}
          </RdsTypography>
        </RdsBox>
        <RdsBox component="span" className="rds-comp-ai-terminal-block__status">
          <StatusIcon status={status} />
          {labels[status]}
          {duration && <span>{duration}</span>}
        </RdsBox>
        {plain && (
          <RdsIconButton
            className="rds-comp-ai-terminal-block__copy"
            size="small"
            tooltip={labels.copy}
            icon={copied ? <CheckIcon /> : <ContentCopyIcon />}
            onClick={() => copy(plain)}
          />
        )}
        <span className="rds-comp-ai-terminal-block__hidden" role="status">
          {copied ? labels.copied : ''}
        </span>
      </RdsBox>
      {lines.length > 0 && (
        <RdsBox
          component="pre"
          ref={outputRef}
          id={outputId}
          className="rds-comp-ai-terminal-block__output"
          role="group"
          aria-label={labels.output}
          tabIndex={0}
        >
          {visible.map((line, lineIndex) => (
            <span
              key={lines.length - visible.length + lineIndex}
              className={clsx('rds-comp-ai-terminal-block__line', line.error && 'rds-comp-ai-terminal-block__line--error')}
            >
              {line.segments.map((segment, index) => (
                <span
                  key={index}
                  className={
                    clsx(
                      segment.color && `rds-comp-ai-terminal-block__text--${segment.color}`,
                      segment.bold && 'rds-comp-ai-terminal-block__text--bold',
                    ) || undefined
                  }
                >
                  {segment.text}
                </span>
              ))}
              {'\n'}
            </span>
          ))}
        </RdsBox>
      )}
      {long && (
        <RdsButton
          className="rds-comp-ai-terminal-block__toggle"
          variant="transparent"
          size="small"
          textCase="unset"
          aria-expanded={expanded}
          aria-controls={outputId}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? labels.showLess : `${labels.showAll} (${lines.length})`}
        </RdsButton>
      )}
    </RdsBox>
  );
};

RdsCompAiTerminalBlock.displayName = 'RdsCompAiTerminalBlock';
export default RdsCompAiTerminalBlock;
