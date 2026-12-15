/**
 * Watermark element tokens. Kept in their own module so consumers can import
 * defaults without pulling the full design-tokens graph.
 * Re-exported from design-tokens.ts as componentTokens.watermark.
 */
export const watermarkTokens = {
  /** Default mark rotation in degrees. */
  rotate: "-22",
  /** Default gap between tiled marks (px), used for both axes when `gap` is omitted. */
  gap: "100",
  /** Default text mark font size (px). */
  fontSize: "16",
  /** Default text mark font weight. */
  fontWeight: "400",
  /** Default overlay opacity (0–1). */
  opacity: "0.15",
  /** Default image mark width (px). */
  imageWidth: "120",
  /** Default image mark height (px). */
  imageHeight: "64",
  /** Extra line spacing for multi-line text marks (px). */
  fontGap: "3",
} as const;

export type WatermarkTokens = typeof watermarkTokens;
