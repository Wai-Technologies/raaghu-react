import clsx from 'clsx';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import RdsButton from '../../raaghu-elements/rds-button/rds-button';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';
import { EVENT_CALENDAR_CLASS as CLS, type EventCalendarLabels } from './event-calendar-constants';
import { colorClass, formatEventRange, type CalendarEvent } from './event-calendar-helpers';

interface EventCalendarDetailsProps {
  event: CalendarEvent;
  labels: EventCalendarLabels;
  locale?: string;
  hour24: boolean;
  onEdit?: () => void;
}

export default function EventCalendarDetails({ event, labels, locale, hour24, onEdit }: EventCalendarDetailsProps) {
  const { location, description } = event.source;
  return (
    <div className={clsx(`${CLS}__details`, colorClass(event))}>
      <RdsTypography variant="body1" component="p" className={`${CLS}__details-row`}>
        <AccessTimeIcon fontSize="small" aria-hidden="true" />
        {formatEventRange(event, locale, hour24, labels.allDay)}
      </RdsTypography>
      {location && (
        <RdsTypography variant="body1" component="p" className={`${CLS}__details-row`}>
          <PlaceOutlinedIcon fontSize="small" aria-hidden="true" />
          {location}
        </RdsTypography>
      )}
      {description && (
        <RdsTypography variant="body1" component="p" className={`${CLS}__details-text`}>
          {description}
        </RdsTypography>
      )}
      {onEdit && (
        <div className={`${CLS}__details-actions`}>
          <RdsButton variant="outlined" size="small" layout="text-only" textCase="unset" onClick={onEdit}>
            {labels.edit}
          </RdsButton>
        </div>
      )}
    </div>
  );
}
