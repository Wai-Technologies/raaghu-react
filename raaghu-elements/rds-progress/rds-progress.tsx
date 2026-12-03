import React from 'react';
import {
  LinearProgress as MuiLinearProgress,
  CircularProgress as MuiCircularProgress,
  Box,
  Typography,
} from '@mui/material';
import { joinClassNames, mergeSx, type RdsStylingPropsWithoutStyle } from '../shared/utils/styling-props';
import './rds-progress.scss';

export interface RdsProgressProps extends RdsStylingPropsWithoutStyle {
  type?: 'linear' | 'circular';
  style?: 'circular' | 'line' | 'stepper' | 'dash' | 'block';
  value?: number;
  valueBuffer?: number;
  steps?: 0 | 1 | 2 | 3 | 4 | 5;
  variant?: 'determinate' | 'indeterminate' | 'buffer' | 'query';
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  size?: number;
  thickness?: number;
  showLabel?: boolean;
  label?: string;
  totalSteps?: number;
  stepperType?: 'number' | 'circle';
  animationDuration?: number;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

const RdsProgress = React.forwardRef<HTMLDivElement, RdsProgressProps>(function RdsProgress({
  type = 'linear',
  style = 'line',
  value,
  valueBuffer,
  steps,
  variant = 'indeterminate',
  color = 'primary',
  size = 50,
  thickness = 3.6,
  showLabel = false,
  label,
  totalSteps = 5,
  stepperType = 'number',
  sx,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...props
}, ref) {
  const getProgressValue = () => steps !== undefined && ['circular', 'line', 'stepper', 'dash', 'block'].includes(style) ? steps * 20 : value;

  const getColorValue = () => ({
    primary: 'var(--rds-color-primary)', secondary: 'var(--rds-color-secondary)', error: 'var(--rds-color-error)',
    info: 'var(--rds-color-info)', success: 'var(--rds-color-success)', warning: 'var(--rds-color-warning)',
  })[color] || 'var(--rds-color-primary)';

  const getBaseClasses = (styleType: string) => `rds-progress rds-progress--${styleType} rds-progress--${color}${variant === 'indeterminate' ? ' rds-progress--indeterminate' : ''}`;

  const finalValue = getProgressValue();
  // `sx` keeps styling the progress element itself (as before); the root only gets `ref` and `className`.
  const getRootProps = (rootClasses: string) => ({ ref, className: joinClassNames(rootClasses, className) });
  const colorValue = getColorValue();
  const getProgressbarProps = (defaultLabel: string) => ({
    role: 'progressbar' as const,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': Math.round(finalValue || 0),
    'aria-label': ariaLabelledby ? undefined : (ariaLabel ?? defaultLabel),
    'aria-labelledby': ariaLabelledby,
  });

  const renderWithLabel = (baseClasses: string, progressElement: React.ReactNode, labelPosition: 'overlay' | 'side') => {
    if (!showLabel || variant !== 'determinate') return <Box {...getRootProps(baseClasses)}>{progressElement}</Box>;
    
    const labelElement = <Typography variant={labelPosition === 'overlay' ? 'caption' : 'body2'} component="div" color="text.secondary" className="rds-progress__label">{label || `${Math.round(finalValue || 0)}%`}</Typography>;
    
    return labelPosition === 'overlay' ? (
      <Box {...getRootProps(baseClasses)}>
        <Box sx={{ position: 'relative', display: 'inline-flex' }}>
          {progressElement}
          <Box sx={{ top: 0, left: 0, bottom: 0, right: 0, position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {labelElement}
          </Box>
        </Box>
      </Box>
    ) : (
      <Box {...getRootProps(baseClasses)}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Box sx={{ width: '100%', mr: 1 }} className="rds-progress__bar">{progressElement}</Box>
          <Box sx={{ minWidth: 35 }}>{labelElement}</Box>
        </Box>
      </Box>
    );
  };

  const renderCircular = () => renderWithLabel(getBaseClasses('circular'), <MuiCircularProgress variant={variant as 'determinate' | 'indeterminate'} value={finalValue} color={color} size={size} thickness={thickness} sx={sx} aria-label={ariaLabelledby ? undefined : (ariaLabel ?? 'Loading')} aria-labelledby={ariaLabelledby} />, 'overlay');

  const renderLinear = () => renderWithLabel(getBaseClasses('line'), <MuiLinearProgress variant={variant} value={finalValue} valueBuffer={valueBuffer} color={color} sx={sx} aria-label={ariaLabelledby ? undefined : (ariaLabel ?? 'Progress')} aria-labelledby={ariaLabelledby} />, 'side');

  const renderStepper = () => {
    const currentStep = Math.ceil(((finalValue || 0) / 100) * totalSteps);
    return (
      <Box {...getRootProps(`rds-progress rds-progress--stepper rds-progress--${color}`)} {...getProgressbarProps('Progress')}>
        <Box sx={mergeSx({ display: 'flex', alignItems: 'center' }, sx)} className="rds-progress__stepper">
          {Array.from({ length: totalSteps }, (_, index) => {
            const stepNumber = index + 1;
            const isCompleted = index < currentStep;
            const isCurrent = index === currentStep - 1;
            const stepClass = (() => {
              if (isCompleted) return 'completed';
              if (isCurrent) return 'current';
              return 'upcoming';
            })();
            const typeClass = stepperType === 'circle' ? 'rds-progress__stepper-step--circle' : 'rds-progress__stepper-step--number';
            return (
              <React.Fragment key={`stepper-step-${stepNumber}`}>
                <Box
                  aria-hidden="true"
                  className={`rds-progress__stepper-step ${typeClass} rds-progress__stepper-step--${stepClass}`}
                  sx={{ width: 'var(--rds-progress-step-size)', height: 'var(--rds-progress-step-size)' }}
                >
                  {stepperType === 'number' ? (
                    <Typography variant="body2" className="rds-progress__stepper-number" sx={{ fontWeight: 'var(--rds-font-weight-bold)', fontSize: 'var(--rds-font-size-sm)' }}>{stepNumber}</Typography>
                  ) : (
                    <span className="rds-progress__stepper-inner-dot" />
                  )}
                </Box>
                {index < totalSteps - 1 && (
                  <Box
                    className={`rds-progress__stepper-connector ${isCompleted ? 'rds-progress__stepper-connector--completed' : ''}`}
                      sx={{ width: 'var(--rds-progress-connector-width)', height: 'var(--rds-spacing-xxs)' }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </Box>
      </Box>
    );
  };

  const renderSegmented = (type: 'dash' | 'block') => {
    const count = 5;
    const filledCount = Math.ceil(((finalValue || 0) / 100) * count);
    const isDash = type === 'dash';
    
    return (
      <Box {...getRootProps(`rds-progress rds-progress--${type} rds-progress--${color}`)} {...getProgressbarProps('Progress')}>
        <Box sx={mergeSx({ display: 'flex', alignItems: 'center' }, sx)}>
          <Box sx={{ display: 'flex', gap: isDash ? 0.5 : 0, alignItems: 'center' }}>
            {Array.from({ length: count }, (_, index) => {
              const getBorderRadius = () => {
                if (isDash) {
                  return 'var(--rds-border-radius-sm)';
                } else {
                  if (index === 0) return 'var(--rds-border-radius-sm) 0 0 var(--rds-border-radius-sm)';
                  if (index === count - 1) return '0 var(--rds-border-radius-sm) var(--rds-border-radius-sm) 0';
                  return '0';
                }
              };

              return (
                <Box
                  aria-hidden="true"
                  key={`progress-${type}-segment-${index + 1}`}
                  className={`rds-progress__${type} ${index < filledCount ? `rds-progress__${type}--filled` : ''}`}
                  sx={{
                    width: isDash ? 'var(--rds-progress-dash-width)' : 'var(--rds-progress-block-width)', 
                    height: isDash ? 'var(--rds-progress-dash-height)' : 'var(--rds-progress-block-height)', 
                    backgroundColor: index < filledCount ? colorValue : 'var(--rds-color-gray-300)',
                    borderRadius: getBorderRadius(),
                    ...(isDash ? {} : { display: 'flex', alignItems: 'center', justifyContent: 'center', color: index < filledCount ? 'var(--rds-color-white)' : 'var(--rds-color-gray-600)', fontWeight: 'var(--rds-font-weight-bold)', fontSize: 'var(--rds-font-size-sm)' })
                  }}
                >
                  {!isDash && `Step ${index + 1}`}
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>
    );
  };

  switch (style) {
    case 'circular': return renderCircular();
    case 'line': return renderLinear();
    case 'stepper': return renderStepper();
    case 'dash': return renderSegmented('dash');
    case 'block': return renderSegmented('block');
    default: return renderLinear();
  }
});
RdsProgress.displayName = 'RdsProgress';
export default RdsProgress;
