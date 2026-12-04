import Tooltip from '@mui/material/Tooltip';
import type { ReactElement, ReactNode } from 'react';

const TIP_SLOT_PROPS = { tooltip: { className: 'rtg__tip' } };

/**
 * Styled hover / focus name for an icon button. The span keeps it working on disabled buttons; the
 * button keeps its own `aria-label`, so the span is not given one.
 */
export function GridTip({ title, children }: { title: ReactNode; children: ReactElement }) {
  return (
    <Tooltip title={title} enterDelay={300} slotProps={TIP_SLOT_PROPS}>
      <span className="rtg__tip-anchor" aria-label={undefined}>
        {children}
      </span>
    </Tooltip>
  );
}
