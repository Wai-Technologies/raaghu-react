import { forwardRef, type ReactNode, type CSSProperties } from 'react';
import { Button as MuiButton, type ButtonProps } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import clsx from 'clsx';
import Add from '@mui/icons-material/Add';
import Delete from '@mui/icons-material/Delete';
import Save from '@mui/icons-material/Save';
import Edit from '@mui/icons-material/Edit';
import Close from '@mui/icons-material/Close';
import ArrowForward from '@mui/icons-material/ArrowForward';
import ArrowBack from '@mui/icons-material/ArrowBack';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import ChevronRight from '@mui/icons-material/ChevronRight';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import KeyboardArrowUp from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';
import RdsCompSpinner, { SpinnerLayout, SpinnerSize } from '../../raaghu-components/rds-comp-spinner/rds-comp-spinner';
import { warnDeprecatedProp } from '../shared/utils/deprecation';
import './rds-button.scss';

function getIconComponent(iconType?: string): ReactNode {
  switch (iconType) {
    case 'add': return <Add />;
    case 'delete': return <Delete />;
    case 'save': return <Save />;
    case 'edit': return <Edit />;
    case 'close': return <Close />;
    case 'arrow-forward': return <ArrowForward />;
    case 'chevron':
    case 'chevron_right': return <ChevronRight />;
    case 'chevron_left': return <ChevronLeft />;
    case 'chevron_up': return <KeyboardArrowUp />;
    case 'chevron_down': return <KeyboardArrowDown />;
    case 'arrow-back': return <ArrowBack />;
    case 'circle': return <RadioButtonUnchecked />;
    default: return null;
  }
}
const resolveIcon = (icon?: ReactNode | string): ReactNode => {
  if (typeof icon === 'string') {
    return getIconComponent(icon);
  }
  return icon;
};

export interface RdsButtonProps extends Omit<ButtonProps, 'variant' | 'style'> {
  text?: string;
  isLoading?: boolean;
  shape?: 'pill' | 'rectangle';
  /** Shows the button in its selected (pressed) style. */
  selected?: boolean;
  /**
   * @deprecated Use `disabled` and `selected` instead.
   * `'hover'` only forces the hover look and is kept for backward compatibility.
   */
  state?: 'default' | 'hover' | 'disabled' | 'selected';
  layout?: 'icon+text' | 'icon-only' | 'text-only';
  /** @deprecated Use `style` instead. */
  variant?: 'filled' | 'outlined' | 'transparent';
  /** Visual style of the button, or an inline style object. */
  style?: 'filled' | 'outlined' | 'transparent' | CSSProperties;
  color?: ButtonProps['color'];
  showLeftIcon?: boolean;
  showRightIcon?: boolean;
  changeLeftIcon?: ReactNode;
  changeRightIcon?: ReactNode;
  textCase?: 'uppercase' | 'lowercase' | 'capitalize' | 'unset';
}

const RdsButton = forwardRef<HTMLButtonElement, RdsButtonProps>(({
  text,
  children,
  isLoading = false,
  disabled,
  shape = 'rectangle',
  sx,
  style: styleProp,
  variant,
  color = 'primary',
  layout = 'icon+text',
  showLeftIcon = false,
  showRightIcon = false,
  changeLeftIcon = 'add',
  changeRightIcon = 'save',
  state: stateProp,
  selected = false,
  textCase = 'uppercase',
  className,
  ...props
}, ref) => {
  const theme = useTheme();
  const isButtonDisabled = Boolean(disabled) || stateProp === 'disabled' || isLoading;
  let state: 'default' | 'hover' | 'disabled' | 'selected' = 'default';
  if (disabled || stateProp === 'disabled') state = 'disabled';
  else if (selected || stateProp === 'selected') state = 'selected';
  else if (stateProp === 'hover') state = 'hover';
  if (stateProp !== undefined) warnDeprecatedProp('RdsButton', 'state', '`disabled` and `selected`');
  if (variant !== undefined) warnDeprecatedProp('RdsButton', 'variant', '`style`');
  const style = (typeof styleProp === 'string' ? styleProp : undefined) ?? variant;
  const inlineStyle = typeof styleProp === 'object' ? styleProp : undefined;
  let normalizedLayout = layout;
  if (typeof layout === 'string') {
    switch (layout.trim().toLowerCase()) {
      case 'icon + text':
        normalizedLayout = 'icon+text';
        break;
      case 'icon only':
        normalizedLayout = 'icon-only';
        break;
      case 'text only':
        normalizedLayout = 'text-only';
        break;
      default:
        normalizedLayout = layout;
    }
  }
  const getShapeStyles = () => {
    if (shape === 'pill') {
      return {
        borderRadius: 'var(--rds-border-radius-pill)',
      };
    }
    return {
      borderRadius: 'var(--rds-border-radius-sm)',
    };
  };

  const getTextCaseStyles = () => ({
    textTransform: (textCase === 'unset' ? 'none' : textCase) as CSSProperties['textTransform'],
  });

  const styleVariantClass =
    style === 'filled' ? 'rds-button__primary'
    : style === 'outlined' ? 'rds-button__secondary'
    : style === 'transparent' ? 'rds-button__text'
    : '';

  const stateClass =
    state === 'hover' ? 'rds-button__state-hover'
    : state === 'selected' ? 'rds-button__state-selected'
    : state === 'disabled' ? 'rds-button__state-disabled'
    : 'rds-button__state-default';

  const shapeClass = shape === 'pill' ? 'rds-button--shape-pill' : 'rds-button--shape-rectangle';

  const layoutClass =
    normalizedLayout === 'icon+text' ? 'rds-button--layout-icon-text'
    : normalizedLayout === 'icon-only' ? 'rds-button--layout-icon-only'
    : 'rds-button--layout-text-only';

  const hasIconClass = (normalizedLayout === 'icon+text' && (showLeftIcon || showRightIcon)) ? 'rds-button--has-icon' : '';

  const getStartIcon = () => {
    if (normalizedLayout === 'icon-only') {
      return undefined;
    }
    if (normalizedLayout === 'icon+text' && showLeftIcon) {
      return resolveIcon(changeLeftIcon);
    }
    return undefined;
  };

  const getEndIcon = () => {
    if (normalizedLayout === 'icon-only') {
      return undefined;
    }
    if (normalizedLayout === 'icon+text' && showRightIcon) {
      return resolveIcon(changeRightIcon);
    }
    return undefined;
  };

  const renderContent = () => {
    if (isLoading) {
      return <RdsCompSpinner
        color="light"
        labelText={text || "Loading"}
        layout={SpinnerLayout.SpinnerAndLabel}
        showLabel
        size={SpinnerSize.Small}
      />;
    }
    if (normalizedLayout === 'icon-only') {
      if (showLeftIcon) {
        return resolveIcon(changeLeftIcon);
      }
      if (showRightIcon) {
        return resolveIcon(changeRightIcon);
      }
      return null;
    }
    if (normalizedLayout === 'icon+text' || normalizedLayout === 'text-only') {
      return text || children;
    }
    return null;
  };

  const getPaletteColor = (shade: 'main' | 'dark' | 'light' | 'contrastText'): string | undefined => {
    if (!color || color === 'inherit') return undefined;
    const paletteColor = theme.palette[color as keyof typeof theme.palette];
    if (paletteColor && typeof paletteColor === 'object' && shade in paletteColor) {
      return (paletteColor as unknown as Record<string, string>)[shade];
    }
    return undefined;
  };

  const paletteMain = getPaletteColor('main');
  const paletteDark = getPaletteColor('dark');
  const paletteLight = getPaletteColor('light');
  const paletteContrast = getPaletteColor('contrastText') ?? 'var(--rds-neutral-0)';

  const getOutlinedHoverStyles = () => {
    if (!paletteMain) return {};
    return {
      backgroundColor: `${paletteMain} !important`,
      color: `${paletteContrast} !important`,
      borderColor: `${paletteMain} !important`,
      '& .MuiButton-startIcon, & .MuiButton-endIcon, & .MuiSvgIcon-root': {
        color: 'inherit !important',
      },
    };
  };

  const getFilledSelectedStyles = () => {
    if (!paletteDark) return {};
    return {
      backgroundColor: `${paletteDark} !important`,
      color: `${paletteContrast} !important`,
      boxShadow: 'var(--rds-elevation-1)',
      '&:hover': {
        backgroundColor: `${paletteDark} !important`,
        color: `${paletteContrast} !important`,
      },
      '& .MuiButton-startIcon, & .MuiButton-endIcon, & .MuiSvgIcon-root': {
        color: 'inherit !important',
      },
    };
  };

  const getOutlinedSelectedStyles = () => {
    if (!paletteDark) return {};
    return {
      backgroundColor: `${paletteDark} !important`,
      color: `${paletteContrast} !important`,
      borderColor: `${paletteDark} !important`,
      boxShadow: 'var(--rds-elevation-1)',
      '&:hover': {
        backgroundColor: `${paletteDark} !important`,
        color: `${paletteContrast} !important`,
        borderColor: `${paletteDark} !important`,
      },
      '& .MuiButton-startIcon, & .MuiButton-endIcon, & .MuiSvgIcon-root': {
        color: 'inherit !important',
      },
    };
  };

  const getTextSelectedStyles = () => {
    if (!paletteLight || !paletteMain) return {};
    return {
      backgroundColor: `${paletteLight} !important`,
      color: `${paletteMain} !important`,
      boxShadow: 'var(--rds-elevation-1)',
      '&:hover': {
        backgroundColor: `${paletteLight} !important`,
        color: `${paletteMain} !important`,
      },
    };
  };

  const shapeStyles = getShapeStyles();
  const textCaseStyles = getTextCaseStyles();
  const outlinedHoverStyles = getOutlinedHoverStyles();
  const filledSelectedStyles = getFilledSelectedStyles();
  const outlinedSelectedStyles = getOutlinedSelectedStyles();
  const textSelectedStyles = getTextSelectedStyles();
  const contentElement = renderContent();

  const hasIcons = normalizedLayout === 'icon+text' && (showLeftIcon || showRightIcon);

  return (
    <MuiButton
      ref={ref}
      disabled={isButtonDisabled}
      variant={style === 'filled' ? 'contained' : style === 'transparent' ? 'text' : style}
      color={color}
      aria-pressed={selected ? true : undefined}
      className={clsx('rds-button', layoutClass, hasIconClass, styleVariantClass, stateClass, shapeClass, isLoading && 'rds-button__loading', className)}
      sx={{
        ...shapeStyles,
        ...textCaseStyles,
        '& .MuiButton-startIcon': { margin: 0 },
        '& .MuiButton-endIcon': { margin: 0 },
        ...(hasIcons ? { gap: 'var(--rds-spacing-xs)' } : {}),
        ...(style === 'outlined' && paletteMain && state !== 'disabled' ? {
          ...(state === 'hover' ? {
            ...outlinedHoverStyles,
            transform: 'translateY(var(--rds-spacing-neg-1))',
            boxShadow: 'var(--rds-elevation-2)',
          } : {}),
          ...(state === 'selected' ? outlinedSelectedStyles : {}),
          '&:hover': {
            ...outlinedHoverStyles,
            transform: 'translateY(var(--rds-spacing-neg-1))',
            boxShadow: 'var(--rds-elevation-2)',
          },
        } : {}),
        ...(style === 'filled' && state === 'selected' ? filledSelectedStyles : {}),
        ...(style === 'transparent' && state === 'selected' ? textSelectedStyles : {}),
        ...sx,
      }}
      style={{
        ...shapeStyles as CSSProperties,
        ...textCaseStyles as CSSProperties,
        ...(style === 'filled' && paletteMain && state !== 'selected' && state !== 'disabled' ? { backgroundColor: paletteMain } : {}),
        ...(style === 'filled' && paletteContrast && state !== 'selected' && state !== 'disabled' ? { color: paletteContrast } : {}),
        ...(isLoading ? { opacity: 1 } : {}),
        ...(sx as any),
        ...inlineStyle,
      }}
      startIcon={getStartIcon()}
      endIcon={getEndIcon()}
      {...props}
    >
      {contentElement}
    </MuiButton>
  );
});

RdsButton.displayName = 'RdsButton';
export default RdsButton;
