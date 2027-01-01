import type { HTMLAttributes, ReactNode, Ref } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-code-diff.scss';

export interface RdsAiDiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
}

export interface RdsCompAiCodeDiffLabels {
  added: string;
  removed: string;
  changes: (fileName: string) => string;
  noChanges: string;
}

export interface RdsCompAiCodeDiffProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {
  fileName: string;
  lines: RdsAiDiffLine[];
  showLineNumbers?: boolean;
  startLine?: number;
  header?: ReactNode;
  labels?: Partial<RdsCompAiCodeDiffLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiCodeDiffLabels = {
  added: 'added',
  removed: 'removed',
  changes: (fileName) => `Changes in ${fileName}`,
  noChanges: 'No changes',
};

const SIGNS: Record<RdsAiDiffLine['type'], string> = { added: '+', removed: '-', unchanged: ' ' };
const CHANGES = ['added', 'removed'] as const;

const numberLines = (lines: RdsAiDiffLine[], startLine: number) => {
  let before = startLine;
  let after = startLine;
  return lines.map((line) => ({
    ...line,
    before: line.type === 'added' ? undefined : before++,
    after: line.type === 'removed' ? undefined : after++,
  }));
};

const RdsCompAiCodeDiff = ({
  fileName,
  lines,
  showLineNumbers = false,
  startLine = 1,
  header,
  labels: labelsProp,
  className,
  sx,
  ref,
  ...rest
}: RdsCompAiCodeDiffProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const counts = CHANGES.map((type) => ({ type, total: lines.filter((line) => line.type === type).length }));

  return (
    <RdsBox {...rest} ref={ref} className={clsx('rds-comp-ai-code-diff', className)} sx={sx}>
      <RdsBox className="rds-comp-ai-code-diff__header">
        {header ?? (
          <>
            <RdsTypography component="span" className="rds-comp-ai-code-diff__file">
              {fileName}
            </RdsTypography>
            {counts.map(({ type, total }) => (
              <RdsBox key={type} component="span" className={`rds-comp-ai-code-diff__count rds-comp-ai-code-diff__count--${type}`}>
                {SIGNS[type]}
                {total}
                <span className="rds-comp-ai-code-diff__hidden"> {labels[type]}</span>
              </RdsBox>
            ))}
          </>
        )}
      </RdsBox>
      {counts.every(({ total }) => total === 0) ? (
        <RdsTypography component="div" className="rds-comp-ai-code-diff__empty">
          {labels.noChanges}
        </RdsTypography>
      ) : (
        <RdsBox className="rds-comp-ai-code-diff__body" role="group" aria-label={labels.changes(fileName)} tabIndex={0}>
          <RdsBox className="rds-comp-ai-code-diff__lines">
            {numberLines(lines, startLine).map((line, index) => (
              <RdsBox key={index} className={`rds-comp-ai-code-diff__line rds-comp-ai-code-diff__line--${line.type}`}>
                {showLineNumbers && (
                  <>
                    <span className="rds-comp-ai-code-diff__number">{line.before}</span>
                    <span className="rds-comp-ai-code-diff__number">{line.after}</span>
                  </>
                )}
                <span className="rds-comp-ai-code-diff__sign" aria-hidden="true">
                  {SIGNS[line.type]}
                </span>
                {line.type !== 'unchanged' && <span className="rds-comp-ai-code-diff__hidden">{labels[line.type]} </span>}
                <code className="rds-comp-ai-code-diff__code">{line.content}</code>
              </RdsBox>
            ))}
          </RdsBox>
        </RdsBox>
      )}
    </RdsBox>
  );
};

RdsCompAiCodeDiff.displayName = 'RdsCompAiCodeDiff';
export default RdsCompAiCodeDiff;
