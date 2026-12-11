import { chartSeriesColors, getCSSVar } from "../chart-shared/chart-utils";

export function resolveCssColor(value: string): string {
  const match = value.match(/^var\((--[\w-]+)(?:,\s*([^)]+))?\)$/);
  if (!match) return value;
  return getCSSVar(match[1], match[2]?.trim() ?? "");
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

export function chart3dColors(count: number, custom: string[] | undefined): string[] {
  const palette = chartSeriesColors();
  return Array.from({ length: count }, (_, index) => {
    const color = custom?.[index];
    return color ? resolveCssColor(color) : palette[index % palette.length];
  });
}

export function toCssSize(value: string | number | undefined): string | undefined {
  return typeof value === "number" ? `${value}px` : value;
}
