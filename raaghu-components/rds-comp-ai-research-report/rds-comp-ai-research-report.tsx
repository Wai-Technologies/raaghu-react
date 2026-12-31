import { type HTMLAttributes, type ReactNode, type Ref } from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import type { SxProps, Theme } from '@mui/material/styles';
import clsx from 'clsx';
import RdsBox from '../../raaghu-elements/rds-box/rds-box';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsCard from '../../raaghu-elements/rds-card/rds-card';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsProgress from '../../raaghu-elements/rds-progress/rds-progress';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import './rds-comp-ai-research-report.scss';

export type RdsAiReportSectionStatus = 'waiting' | 'writing' | 'done';

export interface RdsAiReportSection {
  id: string;
  title: string;
  status: RdsAiReportSectionStatus;
  sources?: number;
}

export interface RdsCompAiResearchReportLabels {
  of: string;
  sections: string;
  progress: string;
  list: string;
  waiting: string;
  writing: string;
  done: string;
  source: string;
  sourcesPlural: string;
}

export interface RdsCompAiResearchReportProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'title'> {
  title: string;
  sections: RdsAiReportSection[];
  onSectionClick?: (section: RdsAiReportSection) => void;
  labels?: Partial<RdsCompAiResearchReportLabels>;
  sx?: SxProps<Theme>;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_LABELS: RdsCompAiResearchReportLabels = {
  of: 'of',
  sections: 'sections',
  progress: 'Report progress',
  list: 'Report sections',
  waiting: 'Waiting',
  writing: 'Writing',
  done: 'Done',
  source: 'source',
  sourcesPlural: 'sources',
};

const B = 'rds-comp-ai-research-report';

const StatusIcon = ({ status }: { status: RdsAiReportSectionStatus }) => {
  if (status === 'done') return <CheckCircleIcon className={`${B}__icon`} aria-hidden="true" />;
  if (status === 'writing') return <RdsProgress shape="circular" size={16} thickness={5} className={`${B}__icon`} aria-hidden="true" />;
  return <RadioButtonUncheckedIcon className={`${B}__icon`} aria-hidden="true" />;
};

const RdsCompAiResearchReport = ({ title, sections, onSectionClick, labels: labelsProp, className, ...rest }: RdsCompAiResearchReportProps) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const total = sections.length;
  const done = sections.filter((section) => section.status === 'done').length;

  const content = (section: RdsAiReportSection): ReactNode => (
    <>
      <StatusIcon status={section.status} />
      <span className={`${B}__body`}>
        <span className={`${B}__title`}>{section.title}</span>
        <span className={`${B}__status`}>{labels[section.status]}</span>
      </span>
      {section.sources !== undefined && (
        <RdsChip
          size="small"
          variant="outlined"
          className={`${B}__sources`}
          label={`${section.sources} ${section.sources === 1 ? labels.source : labels.sourcesPlural}`}
        />
      )}
    </>
  );

  return (
    <RdsBox {...rest} className={clsx(B, className)}>
      <RdsCard variant="outlined" showIndicator={false} className={`${B}__card`}>
        <RdsTypography component="span" className={`${B}__heading`}>
          {title}
        </RdsTypography>
        <RdsBox className={`${B}__summary`}>
          <RdsTypography component="span" role="status" className={`${B}__count`}>
            {done} {labels.of} {total} {labels.sections}
          </RdsTypography>
          <RdsProgress
            shape="line"
            mode="determinate"
            value={total ? (done / total) * 100 : 0}
            className={`${B}__bar`}
            aria-label={labels.progress}
          />
        </RdsBox>
        <ol className={`${B}__list`} aria-label={labels.list}>
          {sections.map((section) => (
            <li key={section.id} className={clsx(`${B}__item`, `${B}__item--${section.status}`)}>
              {onSectionClick ? (
                <RdsButton variant="transparent" textCase="unset" className={`${B}__section`} onClick={() => onSectionClick(section)}>
                  {content(section)}
                </RdsButton>
              ) : (
                <RdsBox className={`${B}__section`}>{content(section)}</RdsBox>
              )}
            </li>
          ))}
        </ol>
      </RdsCard>
    </RdsBox>
  );
};

export default RdsCompAiResearchReport;
