import Tooltip from '@mui/material/Tooltip';
import type { ReactElement, ReactNode } from 'react';

const TIP_SLOT_PROPS = { tooltip: { className: 'rtg__tip' } };

export function GridTip({ title, children }: { title: ReactNode; children: ReactElement }) {
  return (
    <Tooltip title={title} enterDelay={300} slotProps={TIP_SLOT_PROPS}>
      <span className="rtg__tip-anchor" aria-label={undefined}>
        {children}
      </span>
    </Tooltip>
  );
}
