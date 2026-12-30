import type { ReactNode } from 'react';

export type Align = 'left' | 'center' | 'right' | undefined;

export interface ListItemNode {
  checked?: boolean;
  blocks: Block[];
}

export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'quote'; blocks: Block[] }
  | { type: 'list'; ordered: boolean; start: number; loose: boolean; items: ListItemNode[] }
  | { type: 'table'; align: Align[]; head: string[]; rows: string[][] }
  | { type: 'rule' };

const MAX_DEPTH = 16;
const FENCE = /^( {0,3})(`{3,}|~{3,})[ \t]*([^`]*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/;
const RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^ {0,3}>[ \t]?/;
const LIST = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)(.*)$/;
const DELIMITER_CELL = /^:?-+:?$/;
const TASK = /^\[([ xX])\](?:[ \t]+|$)/;

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'));

const isTableStart = (lines: string[], i: number) => {
  const next = lines[i + 1];
  if (!lines[i].includes('|') || !next?.includes('|')) return false;
  const cells = splitRow(next);
  return cells.every((cell) => DELIMITER_CELL.test(cell)) && cells.length === splitRow(lines[i]).length;
};

const startsBlock = (lines: string[], i: number) =>
  FENCE.test(lines[i]) ||
  HEADING.test(lines[i]) ||
  RULE.test(lines[i]) ||
  QUOTE.test(lines[i]) ||
  LIST.test(lines[i]) ||
  isTableStart(lines, i);

const indentOf = (line: string) => line.length - line.trimStart().length;

export const parseBlocks = (lines: string[], depth = 0): Block[] => {
  const blocks: Block[] = [];
  if (depth > MAX_DEPTH) return [{ type: 'paragraph', text: lines.join('\n') }];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const [, indent, marker, info] = fence;
      const close = new RegExp(`^ {0,3}${marker[0]}{${marker.length},}[ \\t]*$`);
      const code: string[] = [];
      for (i += 1; i < lines.length && !close.test(lines[i]); i += 1) {
        code.push(lines[i].slice(Math.min(indent.length, indentOf(lines[i]))));
      }
      i += 1;
      blocks.push({ type: 'code', language: info.trim().split(/\s+/)[0], code: code.join('\n') });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      const text = (heading[2] ?? '').replace(/(^|[ \t])#+[ \t]*$/, '').trim();
      if (text) blocks.push({ type: 'heading', level: heading[1].length as 1 | 2 | 3 | 4 | 5 | 6, text });
      i += 1;
      continue;
    }

    if (RULE.test(line)) {
      blocks.push({ type: 'rule' });
      i += 1;
      continue;
    }

    if (QUOTE.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && (QUOTE.test(lines[i]) || (lines[i].trim() && !startsBlock(lines, i)))) {
        inner.push(lines[i].replace(QUOTE, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', blocks: parseBlocks(inner, depth + 1) });
      continue;
    }

    if (isTableStart(lines, i)) {
      const head = splitRow(line);
      const align = splitRow(lines[i + 1]).map<Align>((cell) =>
        cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'right') : cell.startsWith(':') ? 'left' : undefined,
      );
      const rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i].includes('|'); i += 1) {
        const cells = splitRow(lines[i]);
        rows.push(head.map((_, column) => cells[column] ?? ''));
      }
      blocks.push({ type: 'table', align, head, rows });
      continue;
    }

    const list = LIST.exec(line);
    if (list) {
      const ordered = /\d/.test(list[2]);
      const items: ListItemNode[] = [];
      let loose = false;

      while (i < lines.length) {
        const match = LIST.exec(lines[i]);
        if (!match || /\d/.test(match[2]) !== ordered || RULE.test(lines[i])) break;
        const contentIndent = match[1].length + match[2].length + Math.max(1, Math.min(match[3].length, 4));
        const content = [match[4]];

        for (i += 1; i < lines.length; i += 1) {
          const next = lines[i];
          if (!next.trim()) {
            const after = lines.slice(i + 1).find((value) => value.trim());
            if (after === undefined || (indentOf(after) < contentIndent && !LIST.test(after))) break;
            if (indentOf(after) < contentIndent) {
              loose = true;
              i += 1;
              break;
            }
            content.push('');
          } else if (indentOf(next) >= contentIndent) {
            content.push(next.slice(contentIndent));
          } else if (indentOf(next) > match[1].length && LIST.test(next.trimStart())) {
            content.push(next.trimStart());
          } else if (!startsBlock(lines, i) && content[content.length - 1]) {
            content.push(next.trimStart());
          } else {
            break;
          }
        }

        const task = TASK.exec(content[0]);
        if (task) content[0] = content[0].slice(task[0].length);
        if (content.includes('')) loose = true;
        items.push({ checked: task ? task[1] !== ' ' : undefined, blocks: parseBlocks(content, depth + 1) });
        while (i < lines.length && !lines[i].trim() && LIST.test(lines[i + 1] ?? '')) {
          loose = true;
          i += 1;
        }
      }

      blocks.push({ type: 'list', ordered, start: ordered ? parseInt(list[2], 10) : 1, loose, items });
      continue;
    }

    const paragraph = [line.trimStart()];
    for (i += 1; i < lines.length && lines[i].trim() && !startsBlock(lines, i); i += 1) {
      paragraph.push(lines[i].trimStart());
    }
    blocks.push({ type: 'paragraph', text: paragraph.join('\n').trimEnd() });
  }

  return blocks;
};

export const toLines = (source: string) => source.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');

const SAFE_PROTOCOLS = ['http:', 'https:', 'mailto:'];

export const resolveUrl = (value: string): URL | null => {
  try {
    return new URL(value, typeof window === 'undefined' ? 'http://localhost' : window.location.href);
  } catch {
    return null;
  }
};

export const isSafeLink = (href: string) => {
  const url = resolveUrl(href);
  return !!url && SAFE_PROTOCOLS.includes(url.protocol);
};

export interface InlineOptions {
  renderImage: (key: number, src: string, alt: string, inLink: boolean) => ReactNode;
}

const PUNCTUATION = /[!-/:-@[-`{-~]/;
const WORD = /[\p{L}\p{N}]/u;
const URL_PART = String.raw`(?:[^()\s]|\([^()\s]*\))`;
const DESTINATION = new RegExp(String.raw`^\(\s*(<[^<>\n]*>|${URL_PART}*)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)`);
const AUTOLINK = /^<((?:https?:\/\/|mailto:)[^\s<>]+)>/i;
const BARE_URL = /^https?:\/\/[^\s<]+/i;
const DELIMITERS = ['***', '___', '**', '__', '~~', '*', '_'];

const findBracket = (text: string, from: number) => {
  let depth = 0;
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === '\\') i += 1;
    else if (text[i] === '[') depth += 1;
    else if (text[i] === ']') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
};

const findClosing = (text: string, delimiter: string, from: number) => {
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === '\\') {
      i += 1;
    } else if (text[i] === '`') {
      const run = /^`+/.exec(text.slice(i))![0];
      const end = text.indexOf(run, i + run.length);
      i = (end < 0 ? i : end) + run.length - 1;
    } else if (text.startsWith(delimiter, i)) {
      if (delimiter.length === 1 && text[i + 1] === delimiter) {
        i += 1;
        continue;
      }
      const intraword = delimiter[0] === '_' && WORD.test(text[i + delimiter.length] ?? '');
      if (i > from && !/\s/.test(text[i - 1]) && !intraword) return i;
    }
  }
  return -1;
};

const link = (href: string, children: ReactNode, key: number) =>
  isSafeLink(href) ? (
    <a key={key} className="rds-comp-ai-markdown__link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    <span key={key}>{children}</span>
  );

export const renderInline = (text: string, options: InlineOptions, inLink = false, depth = 0): ReactNode[] => {
  if (depth > MAX_DEPTH) return [text];
  const nodes: ReactNode[] = [];
  let buffer = '';
  let i = 0;
  const flush = () => {
    if (buffer) nodes.push(buffer);
    buffer = '';
  };
  const push = (node: (key: number) => ReactNode) => {
    flush();
    nodes.push(node(nodes.length));
  };
  const inner = (value: string, linked = inLink) => renderInline(value, options, linked, depth + 1);

  while (i < text.length) {
    const char = text[i];
    const rest = text.slice(i);

    if (char === '\\' && text[i + 1] === '\n') {
      push((key) => <br key={key} />);
      i += 2;
      continue;
    }
    if (char === '\\' && PUNCTUATION.test(text[i + 1] ?? '')) {
      buffer += text[i + 1];
      i += 2;
      continue;
    }
    if (char === '\n' && / {2,}$/.test(buffer)) {
      buffer = buffer.trimEnd();
      push((key) => <br key={key} />);
      i += 1;
      continue;
    }

    if (char === '`') {
      const run = /^`+/.exec(rest)![0];
      const close = new RegExp(`(?<!\`)${run}(?!\`)`, 'g');
      close.lastIndex = i + run.length;
      const match = close.exec(text);
      if (match) {
        const code = text.slice(i + run.length, match.index).replace(/\n/g, ' ').replace(/^ (.*\S.*) $/, '$1');
        push((key) => (
          <code key={key} className="rds-comp-ai-markdown__inline-code">
            {code}
          </code>
        ));
        i = match.index + run.length;
      } else {
        buffer += run;
        i += run.length;
      }
      continue;
    }

    const image = char === '!' && text[i + 1] === '[';
    if (image || (char === '[' && !inLink)) {
      const open = i + (image ? 1 : 0);
      const close = findBracket(text, open);
      const destination = close < 0 ? null : DESTINATION.exec(text.slice(close + 1));
      if (destination) {
        const label = text.slice(open + 1, close);
        const href = destination[1].replace(/^<|>$/g, '');
        if (image) {
          push((key) => options.renderImage(key, href, label, inLink));
        } else {
          push((key) => link(href, inner(label, true), key));
        }
        i = close + 1 + destination[0].length;
        continue;
      }
    }

    if (!inLink) {
      const auto = char === '<' ? AUTOLINK.exec(rest) : null;
      if (auto) {
        push((key) => link(auto[1], auto[1], key));
        i += auto[0].length;
        continue;
      }
      const bare = (char === 'h' || char === 'H') && !WORD.test(text[i - 1] ?? '') ? BARE_URL.exec(rest) : null;
      if (bare) {
        let url = bare[0].replace(/[.,:;!?"'*_~]+$/, '');
        while (url.endsWith(')') && url.split('(').length < url.split(')').length) url = url.slice(0, -1);
        push((key) => link(url, url, key));
        i += url.length;
        continue;
      }
    }

    const delimiter = DELIMITERS.find((value) => text.startsWith(value, i));
    if (delimiter) {
      const after = text[i + delimiter.length] ?? '';
      const intraword = delimiter[0] === '_' && WORD.test(text[i - 1] ?? '');
      const close = after && !/\s/.test(after) && !intraword ? findClosing(text, delimiter, i + delimiter.length) : -1;
      if (close >= 0) {
        const content = inner(text.slice(i + delimiter.length, close));
        push((key) => {
          if (delimiter === '~~') return <del key={key}>{content}</del>;
          if (delimiter.length === 1) return <em key={key}>{content}</em>;
          if (delimiter.length === 2) return <strong key={key}>{content}</strong>;
          return (
            <strong key={key}>
              <em>{content}</em>
            </strong>
          );
        });
        i = close + delimiter.length;
      } else {
        buffer += delimiter;
        i += delimiter.length;
      }
      continue;
    }

    buffer += char;
    i += 1;
  }

  flush();
  return nodes;
};
