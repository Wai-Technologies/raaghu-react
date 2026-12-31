import { useState, type HTMLAttributes, type Ref } from 'react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-document-reference.scss';

export interface RdsAiDocumentQuote {
  id: string;
  page: number;
  quote: string;
}

export interface RdsCompAiDocumentReferenceLabels {
  page: string;
  pages: string;
  references: string;
  previous: string;
  next: string;
  open: string;
}

export interface RdsCompAiDocumentReferenceProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'onChange' | 'defaultValue'> {
  name: string;
  totalPages?: number;
  references: RdsAiDocumentQuote[];
  value?: string;
  defaultValue?: string;
  onChange?: (reference: RdsAiDocumentQuote) => void;
  onOpen?: (reference: RdsAiDocumentQuote) => void;
  labels?: Partial<RdsCompAiDocumentReferenceLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiDocumentReferenceLabels = {
  page: 'Page',
  pages: 'pages',
  references: 'References',
  previous: 'Previous reference',
  next: 'Next reference',
  open: 'Open page',
};

const B = 'rds-comp-ai-document-reference';

const RdsCompAiDocumentReference = ({
  name,
  totalPages,
  references,
  value,
  defaultValue,
  onChange,
  onOpen,
  labels: labelsProp,
  className,
  ...rest
}: RdsCompAiDocumentReferenceProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [ownValue, setOwnValue] = useState(defaultValue);
  const activeId = value ?? ownValue ?? references[0]?.id;
  const index = Math.max(0, references.findIndex((reference) => reference.id === activeId));
  const active = references[index];

  const select = (reference?: RdsAiDocumentQuote) => {
    if (!reference) return;
    setOwnValue(reference.id);
    onChange?.(reference);
  };

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      <RdsCard variant="outlined" showIndicator={false} className={`${B}__card`}>
        <RdsBox className={`${B}__header`}>
          <DescriptionOutlinedIcon className={`${B}__icon`} aria-hidden="true" />
          <RdsTypography component="span" className={`${B}__name`} title={name}>
            {name}
          </RdsTypography>
          {totalPages !== undefined && (
            <RdsTypography component="span" className={`${B}__meta`}>
              {totalPages} {labels.pages}
            </RdsTypography>
          )}
        </RdsBox>
        <ol className={`${B}__list`} aria-label={labels.references}>
          {references.map((reference) => (
            <li key={reference.id}>
              <RdsButton
                variant="transparent"
                textCase="unset"
                className={`${B}__reference`}
                aria-current={reference === active || undefined}
                onClick={() => select(reference)}
              >
                <span className={`${B}__page`}>
                  {labels.page} {reference.page}
                </span>
                <span className={`${B}__quote`}>{reference.quote}</span>
              </RdsButton>
            </li>
          ))}
        </ol>
        {active && (
          <RdsBox className={`${B}__footer`}>
            {references.length > 1 && (
              <>
                <RdsIconButton
                  size="small"
                  aria-label={labels.previous}
                  icon={<ChevronLeftIcon />}
                  disabled={index === 0}
                  onClick={() => select(references[index - 1])}
                />
                <RdsTypography component="span" className={`${B}__meta`}>
                  {index + 1} / {references.length}
                </RdsTypography>
                <RdsIconButton
                  size="small"
                  aria-label={labels.next}
                  icon={<ChevronRightIcon />}
                  disabled={index === references.length - 1}
                  onClick={() => select(references[index + 1])}
                />
              </>
            )}
            {onOpen && (
              <RdsButton
                variant="outlined"
                size="small"
                textCase="unset"
                className={`${B}__open`}
                showRightIcon
                changeRightIcon={<OpenInNewIcon />}
                onClick={() => onOpen(active)}
              >
                {labels.open} {active.page}
              </RdsButton>
            )}
          </RdsBox>
        )}
      </RdsCard>
    </RdsBox>
  );
};

RdsCompAiDocumentReference.displayName = 'RdsCompAiDocumentReference';
export default RdsCompAiDocumentReference;
