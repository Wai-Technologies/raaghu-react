import { useSyncExternalStore } from "react";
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

function subscribeToTokens(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
  return () => observer.disconnect();
}

export function useSeriesTokens(): string {
  return useSyncExternalStore(subscribeToTokens, () => chartSeriesColors().join(), () => "");
}
