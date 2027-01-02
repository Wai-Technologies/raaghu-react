import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-math-block.scss';

export interface RdsAiMathStep {
  id: string;
  formula: string;
  note?: string;
  spoken?: string;
}

export interface RdsCompAiMathBlockLabels {
  steps: string;
}

export interface RdsCompAiMathBlockProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'color'> {
  steps: RdsAiMathStep[];
  visibleSteps?: number;
  caption?: string;
  labels?: Partial<RdsCompAiMathBlockLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLElement>;
}

type MathNode = string | { type: 'frac'; num: MathNode[]; den: MathNode[] } | { type: 'sup' | 'sub' | 'sqrt'; body: MathNode[] };

const SYMBOLS: Record<string, [string, string]> = {
  times: ['×', ' times '],
  cdot: ['·', ' times '],
  div: ['÷', ' divided by '],
  pm: ['±', ' plus or minus '],
  le: ['≤', ' is less than or equal to '],
  ge: ['≥', ' is greater than or equal to '],
  neq: ['≠', ' is not equal to '],
  approx: ['≈', ' is approximately '],
  pi: ['π', ' pi '],
  infty: ['∞', ' infinity '],
  theta: ['θ', ' theta '],
  alpha: ['α', ' alpha '],
  beta: ['β', ' beta '],
  sum: ['Σ', ' the sum of '],
};

const parseMath = (source: string): MathNode[] => {
  let index = 0;

  const group = (): MathNode[] => {
    if (source[index] === '{') {
      index += 1;
      const body = list(true);
      index += 1;
      return body;
    }
    if (source[index] === '\\') return list(false, true);
    const char = source[index] ?? '';
    index += 1;
    return char ? [char] : [];
  };

  const list = (inBraces: boolean, single = false): MathNode[] => {
    const nodes: MathNode[] = [];
    while (index < source.length) {
      const char = source[index];
      if (inBraces && char === '}') break;
      if (char === '^' || char === '_') {
        index += 1;
        nodes.push({ type: char === '^' ? 'sup' : 'sub', body: group() });
      } else if (char === '\\') {
        const name = /^\\([a-zA-Z]+)/.exec(source.slice(index))?.[1] ?? '';
        index += name.length + 1;
        if (name === 'frac') {
          const num = group();
          nodes.push({ type: 'frac', num, den: group() });
        } else if (name === 'sqrt') {
          nodes.push({ type: 'sqrt', body: group() });
        } else {
          nodes.push(SYMBOLS[name]?.[0] ?? name);
        }
      } else {
        index += 1;
        nodes.push(char === '-' ? '−' : char);
      }
      if (single) break;
    }
    return nodes;
  };

  return list(false);
};

const speakText = (text: string) => {
  const symbol = Object.values(SYMBOLS).find(([shown]) => shown === text);
  if (symbol) return symbol[1];
  return text.replace(/−/g, ' minus ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ');
};

const speakMath = (nodes: MathNode[]): string =>
  nodes
    .map((node) => {
      if (typeof node === 'string') return speakText(node);
      const body = node.type === 'frac' ? '' : speakMath(node.body).trim();
      if (node.type === 'frac') return ` ${speakMath(node.num).trim()} over ${speakMath(node.den).trim()} `;
      if (node.type === 'sqrt') return ` the square root of ${body} `;
      if (node.type === 'sub') return ` sub ${body} `;
      if (body === '2') return ' squared ';
      if (body === '3') return ' cubed ';
      return ` to the power of ${body} `;
    })
    .join('')
    .replace(/\s+/g, ' ');

const DEFAULT_LABELS: RdsCompAiMathBlockLabels = { steps: 'Solution steps' };

const B = 'rds-comp-ai-math-block';

const renderMath = (nodes: MathNode[]): ReactNode[] =>
  nodes.map((node, index) => {
    if (typeof node === 'string') return node;
    if (node.type === 'frac') {
      return (
        <span key={index} className={`${B}__frac`}>
          <span className={`${B}__num`}>{renderMath(node.num)}</span>
          <span className={`${B}__den`}>{renderMath(node.den)}</span>
        </span>
      );
    }
    if (node.type === 'sqrt') {
      return (
        <span key={index} className={`${B}__sqrt`}>
          √<span className={`${B}__radicand`}>{renderMath(node.body)}</span>
        </span>
      );
    }
    const Tag = node.type;
    return <Tag key={index}>{renderMath(node.body)}</Tag>;
  });

const Formula = ({ step }: { step: RdsAiMathStep }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const nodes = parseMath(step.formula);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const check = () => setScrolls(element.scrollWidth - element.clientWidth > 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [step.formula]);

  return (
    <span ref={ref} className={`${B}__formula`} tabIndex={scrolls ? 0 : undefined}>
      <span className={`${B}__hidden`}>{step.spoken ?? speakMath(nodes).trim()}</span>
      <span className={`${B}__visual`} aria-hidden="true">
        {renderMath(nodes)}
      </span>
    </span>
  );
};

const RdsCompAiMathBlock = ({ steps, visibleSteps, caption, labels: labelsProp, className, ...rest }: RdsCompAiMathBlockProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const shown = visibleSteps === undefined ? steps : steps.slice(0, Math.max(0, visibleSteps));

  return (
    <RdsBox {...rest} component="figure" className={clsx(B, className)}>
      <RdsCard variant="outlined" showIndicator={false} className={`${B}__card`}>
        <ol className={`${B}__list`} aria-label={labels.steps} aria-live={visibleSteps === undefined ? undefined : 'polite'}>
          {shown.map((step) => (
            <li key={step.id} className={`${B}__step`}>
              <Formula step={step} />
              {step.note && (
                <RdsTypography component="span" className={`${B}__note`}>
                  {step.note}
                </RdsTypography>
              )}
            </li>
          ))}
        </ol>
      </RdsCard>
      {caption && (
        <RdsTypography component="figcaption" className={`${B}__caption`}>
          {caption}
        </RdsTypography>
      )}
    </RdsBox>
  );
};

RdsCompAiMathBlock.displayName = 'RdsCompAiMathBlock';
export default RdsCompAiMathBlock;
