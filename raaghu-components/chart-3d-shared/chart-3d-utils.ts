import { chartSeriesColors, getCSSVar } from "../chart-utils";

/** Resolves `var(--name, fallback)` to its computed value. Other colour strings are returned unchanged. */
export function resolveCssColor(value: string): string {
  const match = value.match(/^var\((--[\w-]+)(?:,\s*([^)]+))?\)$/);
  if (!match) return value;
  return getCSSVar(match[1], match[2]?.trim() ?? "");
}

/** True when the user asks for reduced motion. False on the server, where there is no window. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/**
 * Colour for each drawn part: the dataset colour when given, otherwise the series palette.
 * It reads CSS variables, which differ in light and dark mode, so callers recompute it when the theme changes.
 */
export function chart3dColors(count: number, custom: string[] | undefined): string[] {
  const palette = chartSeriesColors();
  return Array.from({ length: count }, (_, index) => {
    const color = custom?.[index];
    return color ? resolveCssColor(color) : palette[index % palette.length];
  });
}

/** Converts a number (px) or CSS length to a CSS size. */
export function toCssSize(value: string | number | undefined): string | undefined {
  return typeof value === "number" ? `${value}px` : value;
}
