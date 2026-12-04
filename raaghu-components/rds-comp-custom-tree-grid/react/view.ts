/**
 * Zoom and density (view scale).
 *
 * Zoom scales the whole grid: column widths and row heights in the layout maths, and text,
 * padding and icons through the `--rtg-zoom` CSS variable. Column widths stay stored at 100%
 * (what is persisted, exported and reported), so zooming never loses a user's widths.
 *
 * Density only changes row height and cell padding: compact / normal / comfortable. With the
 * default 36px rows that is 28 / 36 / 44px; a custom `rowHeight` is scaled the same way.
 */

export type GridDensity = 'compact' | 'normal' | 'comfortable';

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 2;
export const ZOOM_STEP = 0.1;

/** Row-height factor per density (relative to `rowHeight`). */
export const DENSITY_SCALE: Readonly<Record<GridDensity, number>> = {
  compact: 28 / 36,
  normal: 1,
  comfortable: 44 / 36,
};

export const DENSITIES: readonly GridDensity[] = ['compact', 'normal', 'comfortable'];

export const isDensity = (v: unknown): v is GridDensity =>
  v === 'compact' || v === 'normal' || v === 'comfortable';

/** Clamp to [ZOOM_MIN, ZOOM_MAX] and round to 2 decimals (no float drift from repeated steps). */
export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom)) * 100) / 100;
}

/** Scale a px value, never below 1. */
export const scalePx = (px: number, factor: number) => Math.max(1, Math.round(px * factor));
