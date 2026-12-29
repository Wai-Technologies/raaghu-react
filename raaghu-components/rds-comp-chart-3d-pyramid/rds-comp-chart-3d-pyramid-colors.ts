import { useLayoutEffect, useState } from "react";
import { chart3dColors } from "../chart-3d-shared/chart-3d-utils";
import { useChartThemeMode } from "../chart-shared/chart-utils";

const SERIES_FALLBACK_HEX =
  "FF638436A2EBFFCE564BC0C0FF9F409966FF28A74517A2B8FFC107FD7E146F42C1DC3545";
const SERIES_VAR = "var(--rds-chart-series-";

function chartSeriesFallbackColor(seriesNumber: number): string {
  const index = ((seriesNumber - 1) % 12 + 12) % 12;
  return `#${SERIES_FALLBACK_HEX.slice(index * 6, index * 6 + 6)}`;
}

function meshOpaqueColor(resolved: string, customSlot: string | undefined, paletteIndex: number): string {
  const trimmed = resolved.trim();
  if (trimmed && !trimmed.startsWith("var(")) return trimmed;
  const fromCustom = customSlot?.trim();
  if (fromCustom?.startsWith(SERIES_VAR)) {
    const n = Number(fromCustom.slice(SERIES_VAR.length, fromCustom.indexOf(")")));
    if (n) return chartSeriesFallbackColor(n);
  }
  return chartSeriesFallbackColor((paletteIndex % 12) + 1);
}

function pyramidSliceColors(count: number, custom: string[] | undefined): string[] {
  return chart3dColors(count, custom).map((color, index) =>
    meshOpaqueColor(color, custom?.[index], index),
  );
}

/** Re-reads slice colours when theme mode or injected `--rds-chart-series-*` tokens change. */
export function usePyramid3dColors(
  count: number,
  backgroundColor?: string | string[] | undefined,
): string[] {
  useChartThemeMode();
  const [, setRevision] = useState(0);
  useLayoutEffect(() => {
    const notify = () => setRevision((r) => r + 1);
    const observer = new MutationObserver(notify);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "style"],
    });
    notify();
    return () => observer.disconnect();
  }, []);
  const custom = Array.isArray(backgroundColor)
    ? backgroundColor
    : typeof backgroundColor === "string"
      ? Array.from({ length: count }, () => backgroundColor)
      : undefined;
  return pyramidSliceColors(count, custom);
}