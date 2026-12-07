/**
 * Scroll-height scaling for very large row counts (framework-free).
 *
 * Browsers cap an element's height (Chrome ≈ 33.5M px, Firefox ≈ 17.9M px; beyond that the
 * scrollbar stops at the cap and the last rows are unreachable). One million 36px rows need 36M
 * px, so the body is given at most `maxPhysical` px and the scroll position is mapped:
 *
 *   physical scrollTop (what the browser scrolls, ≤ maxPhysical)
 *        ⇅ proportional
 *   virtual top (an offset into the real row layout, up to rowLayout.totalSize)
 *
 * The grid keeps both in sync. Dragging the scrollbar thumb maps proportionally; wheel
 * scrolling is applied to the virtual top one-to-one (see `useVirtualRanges`), so a wheel
 * notch moves the same distance with 1k or 1M rows.
 */

/** Default physical cap: safely under every browser's limit. */
export const DEFAULT_MAX_SCROLL_HEIGHT = 15_000_000;

export interface ScrollScale {
  /** True when the rows are taller than the cap and positions are mapped. */
  scaled: boolean;
  /** Height of the rows (the real layout size). */
  virtualSize: number;
  /** Height given to the scroll content. */
  physicalSize: number;
  /** Physical scrollTop → virtual top, for a body viewport of `viewport` px. */
  toVirtual: (physicalTop: number, viewport: number) => number;
  /** Virtual top → physical scrollTop. */
  toPhysical: (virtualTop: number, viewport: number) => number;
  /** Largest virtual top (last row at the bottom of the viewport). */
  maxVirtual: (viewport: number) => number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function createScrollScale(
  virtualSize: number,
  maxPhysical: number = DEFAULT_MAX_SCROLL_HEIGHT
): ScrollScale {
  const size = Math.max(0, virtualSize);
  const cap = Math.max(1, maxPhysical);
  const maxVirtual = (viewport: number) => Math.max(0, size - Math.max(0, viewport));
  if (size <= cap) {
    return {
      scaled: false,
      virtualSize: size,
      physicalSize: size,
      toVirtual: (p) => Math.max(0, p),
      toPhysical: (v) => Math.max(0, v),
      maxVirtual,
    };
  }
  const maxPhysicalTop = (viewport: number) => Math.max(0, cap - Math.max(0, viewport));
  return {
    scaled: true,
    virtualSize: size,
    physicalSize: cap,
    toVirtual: (p, viewport) => {
      const maxP = maxPhysicalTop(viewport);
      if (maxP <= 0) return 0;
      return clamp(p, 0, maxP) * (maxVirtual(viewport) / maxP);
    },
    toPhysical: (v, viewport) => {
      const maxV = maxVirtual(viewport);
      if (maxV <= 0) return 0;
      return clamp(v, 0, maxV) * (maxPhysicalTop(viewport) / maxV);
    },
    maxVirtual,
  };
}
