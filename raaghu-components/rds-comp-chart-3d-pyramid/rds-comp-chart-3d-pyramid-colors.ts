import { useSyncExternalStore } from "react";
import { chartPaletteTokens } from "../../raaghu-react-themes/tokens/design-tokens";
import { CHART_SERIES_VARS, getCSSVar, useChartThemeMode } from "../chart-shared/chart-utils";

const CHART_SERIES_VAR = /^--rds-chart-series-(\d+)$/;
const VAR_COLOR_REF = /^\s*var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\s*\)\s*$/;
const VAR_COLOR_IN_STRING = /var\(\s*(--[\w-]+)/;

function seriesColorFromVarName(varName: string): string {
  const match = CHART_SERIES_VAR.exec(varName);
  if (!match) return "";
  const index = Number(match[1]) as keyof typeof chartPaletteTokens.series;
  return chartPaletteTokens.series[index] ?? "";
}

function opaqueSeriesColor(paletteIndex: number): string {
  const seriesNumber = (paletteIndex % 12) + 1;
  const key = seriesNumber as keyof typeof chartPaletteTokens.series;
  return chartPaletteTokens.series[key] ?? chartPaletteTokens.series[1];
}

function pyramidSeriesVarRef(dataIndex: number): string {
  return `var(--rds-chart-series-${(dataIndex % 12) + 1})`;
}

function ensureOpaqueColor(color: string, paletteIndex: number): string {
  const trimmed = color.trim();
  if (trimmed && !trimmed.startsWith("var(")) return trimmed;
  return opaqueSeriesColor(paletteIndex);
}

/** @internal Exported for unit tests in this component folder only. */
export function resolvePyramidCssColor(value: string): string {
  const trimmed = value.trim();
  const match = VAR_COLOR_REF.exec(trimmed);
  if (!match) return trimmed;
  const varName = match[1];
  const cssFallback = match[2]?.trim() ?? "";
  const resolved = getCSSVar(varName, cssFallback);
  if (resolved && !resolved.startsWith("var(")) return resolved;
  const seriesFallback = seriesColorFromVarName(varName);
  if (seriesFallback) return seriesFallback;
  return cssFallback && !cssFallback.startsWith("var(") ? cssFallback : "";
}

function pyramidSeriesPalette(): string[] {
  return CHART_SERIES_VARS.map((v) => {
    const match = v.match(/var\((--[\w-]+)\)/);
    if (!match) return v;
    const varName = match[1];
    return getCSSVar(varName, seriesColorFromVarName(varName) || v);
  });
}

/** @internal Exported for unit tests in this component folder only. */
export function pyramidSliceColors(count: number, custom: string[] | undefined): string[] {
  const palette = pyramidSeriesPalette();
  return Array.from({ length: count }, (_, index) => {
    const color = custom?.[index];
    const raw = color ? resolvePyramidCssColor(color) : palette[index % palette.length];
    return ensureOpaqueColor(raw, index);
  });
}

function seriesTokenSnapshot(): string {
  return getCSSVar("--rds-chart-series-1", seriesColorFromVarName("--rds-chart-series-1"));
}

function subscribeSeriesTokens(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  let rafId = 0;
  const notify = () => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => onStoreChange());
  };

  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "class", "style"],
  });

  notify();

  return () => {
    cancelAnimationFrame(rafId);
    observer.disconnect();
  };
}

function usePyramidSeriesTokenSnapshot(): string {
  return useSyncExternalStore(subscribeSeriesTokens, seriesTokenSnapshot, () => "");
}

/** Re-reads slice colours when theme mode or injected `--rds-chart-series-*` tokens change. */
export function usePyramid3dColors(count: number, custom: string[] | undefined): string[] {
  const themeMode = useChartThemeMode();
  const seriesTokenSnapshot = usePyramidSeriesTokenSnapshot();
  void themeMode;
  void seriesTokenSnapshot;
  return pyramidSliceColors(count, custom);
}

export function pyramidSwatchColor(
  dataIndex: number,
  custom: string[] | undefined,
  resolvedMeshColor: string,
): string {
  const customColor = custom?.[dataIndex]?.trim();
  if (customColor && VAR_COLOR_IN_STRING.test(customColor)) return customColor;
  if (resolvedMeshColor && !resolvedMeshColor.startsWith("var(")) return resolvedMeshColor;
  return pyramidSeriesVarRef(dataIndex);
}

export function normalizePyramidBackgroundColors(
  backgroundColor: string | string[] | undefined,
  sliceCount: number,
): string[] | undefined {
  if (backgroundColor === undefined) return undefined;
  if (Array.isArray(backgroundColor)) return backgroundColor;
  if (typeof backgroundColor === "string") {
    return Array.from({ length: sliceCount }, () => backgroundColor);
  }
  return undefined;
}