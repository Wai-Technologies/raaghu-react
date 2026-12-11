import AddIcon from '@mui/icons-material/Add';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import { EVENT_CALENDAR_CLASS as CLS, type EventCalendarLabels } from './event-calendar-constants';
import type { EventCalendarView } from './rds-comp-event-calendar.types';

interface EventCalendarToolbarProps {
  labels: EventCalendarLabels;
  titleId: string;
  title: string;
  views: EventCalendarView[];
  activeView: EventCalendarView;
  onToday: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onViewChange: (view: EventCalendarView) => void;
  onCreate?: () => void;
}

export default function EventCalendarToolbar({
  labels,
  titleId,
  title,
  views,
  activeView,
  onToday,
  onPrevious,
  onNext,
  onViewChange,
  onCreate,
}: EventCalendarToolbarProps) {
  return (
    <>
      <div className={`${CLS}__nav`}>
        <RdsButton variant="outlined" size="small" textCase="unset" layout="text-only" onClick={onToday}>
          {labels.today}
        </RdsButton>
        <RdsIconButton size="small" tooltip={labels.previous} icon={<ChevronLeftIcon />} onClick={onPrevious} />
        <RdsIconButton size="small" tooltip={labels.next} icon={<ChevronRightIcon />} onClick={onNext} />
        {onCreate && (
          <RdsButton
            variant="filled"
            size="small"
            textCase="unset"
            showLeftIcon
            changeLeftIcon={<AddIcon />}
            onClick={onCreate}
          >
            {labels.newEvent}
          </RdsButton>
        )}
      </div>
      <RdsTypography variant="h6" component="h2" id={titleId} className={`${CLS}__title`} aria-live="polite">
        {title}
      </RdsTypography>
      {views.length > 1 && (
        <div role="group" aria-label={labels.viewSwitcher} className={`${CLS}__views`}>
          {views.map((v) => (
            <RdsButton
              key={v}
              size="small"
              variant={v === activeView ? 'filled' : 'transparent'}
              layout="text-only"
              textCase="unset"
              selected={v === activeView}
              onClick={() => onViewChange(v)}
            >
              {labels.views[v]}
            </RdsButton>
          ))}
        </div>
      )}
    </>
  );
}
