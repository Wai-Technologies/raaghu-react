import React from 'react';
import { Collapse as MuiCollapse, CollapseProps, Box, Typography, IconButton } from '@mui/material';
import './rds-collapse.scss';
import ExpandMore from '@mui/icons-material/ExpandMore';

export interface RdsCollapseProps extends Omit<CollapseProps, 'children' | 'onToggle' | 'ref'> {
  title?: string;
  children: React.ReactNode;
  /**
   * Expanded state. When passed together with `onToggle` the component is fully
   * controlled (`expanded` is authoritative). When passed without `onToggle` it
   * keeps the legacy behaviour: it sets the state and resets it whenever it changes.
   */
  expanded?: boolean;
  /** Initial expanded state for uncontrolled usage. */
  defaultExpanded?: boolean;
  onToggle?: (expanded: boolean) => void;
  showToggleButton?: boolean;
}

const RdsCollapse = React.forwardRef<HTMLDivElement, RdsCollapseProps>(function RdsCollapse({
  title,
  children,
  expanded,
  defaultExpanded = false,
  onToggle,
  showToggleButton = true,
  ...props
}, ref) {
  const isControlled = expanded !== undefined && onToggle !== undefined;
  const [internalExpanded, setInternalExpanded] = React.useState<boolean>(expanded ?? defaultExpanded);
  const [prevExpandedProp, setPrevExpandedProp] = React.useState<boolean | undefined>(expanded);

  // Legacy (no `onToggle`): a changed `expanded` prop resets the internal state.
  // Adjusted during render instead of in an effect to avoid a stale first paint.
  if (!isControlled && expanded !== prevExpandedProp) {
    setPrevExpandedProp(expanded);
    if (expanded !== undefined) {
      setInternalExpanded(expanded);
    }
  }

  const isExpanded = isControlled ? (expanded as boolean) : internalExpanded;

  const handleToggle = () => {
    const newExpanded = !isExpanded;
    if (!isControlled) {
      setInternalExpanded(newExpanded);
    }
    onToggle?.(newExpanded);
  };

  return (
    <Box>
      {((typeof title === 'string' && title) || showToggleButton) && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            cursor: showToggleButton ? 'pointer' : 'default',
            py: 1,
          }}
          onClick={showToggleButton ? handleToggle : undefined}
        >
          {typeof title === 'string' && title && (
            <Typography variant="h6" component="div">
              {title}
            </Typography>
          )}
          {showToggleButton && (
            <IconButton
              aria-label={isExpanded ? 'Collapse' : 'Expand'}
              aria-expanded={isExpanded}
              size="small"
              sx={{
                transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
                p: 0,
                ml: 0,
              }}
            >
              <ExpandMore />
            </IconButton>
          )}
        </Box>
      )}
      <MuiCollapse ref={ref} in={isExpanded} {...props}>
        <Box sx={{ pt: typeof title === 'string' && title ? 1 : 0 }}>
          {children}
        </Box>
      </MuiCollapse>
    </Box>
  );
});

RdsCollapse.displayName = 'RdsCollapse';
export default RdsCollapse;
