/** Ease-out curve for the 3D chart intro animations: fast start, gentle landing. Input is clamped to 0..1. */
export function easeOutCubic(t: number): number {
  const clamped = Math.min(Math.max(t, 0), 1);
  return 1 - Math.pow(1 - clamped, 3);
}
