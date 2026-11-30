import type { CSSProperties } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Custom-styling hooks every Raaghu element/component accepts on its root element.
 * They are hidden from the Storybook controls (see `.storybook/preview.ts`).
 */
export interface RdsStylingProps {
  /** Extra class name(s) applied to the root element. */
  className?: string;
  /** MUI `sx` styles applied to the root element. */
  sx?: SxProps<Theme>;
  /** Inline styles applied to the root element. */
  style?: CSSProperties;
}

/** For components whose `style` prop is already a visual variant: `sx` covers custom styles. */
export type RdsStylingPropsWithoutStyle = Omit<RdsStylingProps, 'style'>;

/** Joins class names, skipping empty values. */
export const joinClassNames = (...names: Array<string | false | null | undefined>): string =>
  names.filter(Boolean).join(' ');

/** Merges `sx` values (objects, arrays or functions) into one `sx` array. */
export const mergeSx = (...items: Array<SxProps<Theme> | false | null | undefined>): SxProps<Theme> =>
  items.flatMap((item) => (!item ? [] : Array.isArray(item) ? item : [item])) as SxProps<Theme>;

// CSS properties whose numeric values have no unit (same list React uses for `style`).
const UNITLESS_STYLE_KEYS = new Set([
  'animationIterationCount', 'aspectRatio', 'borderImageOutset', 'borderImageSlice', 'borderImageWidth',
  'columnCount', 'columns', 'fillOpacity', 'flex', 'flexGrow', 'flexShrink', 'floodOpacity', 'fontWeight',
  'gridArea', 'gridColumn', 'gridColumnEnd', 'gridColumnStart', 'gridRow', 'gridRowEnd', 'gridRowStart',
  'lineClamp', 'lineHeight', 'opacity', 'order', 'orphans', 'scale', 'stopOpacity', 'strokeDasharray',
  'strokeDashoffset', 'strokeMiterlimit', 'strokeOpacity', 'strokeWidth', 'tabSize', 'widows', 'zIndex', 'zoom',
]);

/**
 * Converts an inline `style` object to an `sx` object that renders the same way.
 * Inside `sx`, MUI treats numbers as theme units (`margin: 8` becomes `theme.spacing(8)`,
 * `width: 0.5` becomes 50%), so numeric values get `px` here, as React does for `style`.
 * Use it only where `style` cannot be passed through as `style`.
 */
export const styleToSx = (style?: CSSProperties): SxProps<Theme> | undefined => {
  if (!style) return undefined;
  const sx: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(style)) {
    sx[key] = typeof value === 'number' && value !== 0 && !UNITLESS_STYLE_KEYS.has(key) && !key.startsWith('--')
      ? `${value}px`
      : value;
  }
  return sx as SxProps<Theme>;
};
