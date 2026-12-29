import { useLayoutEffect, useState } from "react";
import { chart3dColors } from "../chart-3d-shared/chart-3d-utils";
import { getCSSVar, useChartThemeMode } from "../chart-shared/chart-utils";

const SERIES_FALLBACK_HEX =
  "FF638436A2EBFFCE564BC0C0FF9F409966FF28A74517A2B8FFC107FD7E146F42C1DC3545";
const SERIES_VAR = "var(--rds-chart-series-";

function chartSeriesFallbackColor(seriesNumber: number): string {
  const index = ((seriesNumber - 1) % 12 + 12) % 12;
  return `#${SERIES_FALLBACK_HEX.slice(index * 6, index * 6 + 6)}`;
}

function seriesNumberFromCustom(customSlot: string | undefined): number | undefined {
  const fromCustom = customSlot?.trim();
  if (!fromCustom?.startsWith(SERIES_VAR)) return undefined;
  const n = Number(fromCustom.slice(SERIES_VAR.length, fromCustom.indexOf(")")));
  return n || undefined;
}

function meshOpaqueColor(resolved: string, customSlot: string | undefined, paletteIndex: number): string {
  const trimmed = resolved.trim();
  if (trimmed && !trimmed.startsWith("var(")) return trimmed;
  const fromCustom = seriesNumberFromCustom(customSlot);
  if (fromCustom) return chartSeriesFallbackColor(fromCustom);
  return chartSeriesFallbackColor((paletteIndex % 12) + 1);
}

/** @internal Exported for unit tests in this component folder only. */
export function pieSliceColors(count: number, custom: string[] | undefined): string[] {
  return chart3dColors(count, custom).map((color, index) => {
    const trimmed = color.trim();
    if (trimmed && !trimmed.startsWith("var(") && trimmed.length > 0) return trimmed;
    const slot = custom?.[index];
    const seriesNum = seriesNumberFromCustom(slot) ?? (index % 12) + 1;
    const themed = getCSSVar(`--rds-chart-series-${seriesNum}`, "");
    if (themed && !themed.startsWith("var(")) return themed;
    return meshOpaqueColor(color, slot, index);
  });
}

/** Opaque colours for Three.js meshes; re-reads when theme or injected tokens change. */
export function usePie3dColors(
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
  return pieSliceColors(count, custom);
}

/** CSS `backgroundColor` for legend / tooltip swatches (keeps `var()` when the dataset uses series tokens). */
export function pieSwatchStyleColor(
  dataIndex: number,
  backgroundColor: string | string[] | undefined,
  meshColor: string,
): string {
  const slot = (
    Array.isArray(backgroundColor)
      ? backgroundColor[dataIndex]
      : typeof backgroundColor === "string"
        ? backgroundColor
        : undefined
  )?.trim();
  if (slot?.startsWith(SERIES_VAR)) return slot;
  if (meshColor && !meshColor.startsWith("var(")) return meshColor;
  return `var(--rds-chart-series-${(dataIndex % 12) + 1})`;
}