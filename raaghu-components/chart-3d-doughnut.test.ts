import { resolveExtrusion, resolveInnerRadiusRatio } from './chart-3d-doughnut';

describe('chart-3d-doughnut helpers', () => {
  it('resolves percentage and ratio inner sizes', () => {
    expect(resolveInnerRadiusRatio('50%')).toBe(0.5);
    expect(resolveInnerRadiusRatio(0.4)).toBe(0.4);
    // Absolute px diameter → ratio via demo framing (innerSize / 2 / 140).
    expect(resolveInnerRadiusRatio(100)).toBeCloseTo(100 / 2 / 140);
    expect(resolveInnerRadiusRatio(undefined)).toBe(0.5);
  });

  it('maps depth into extrusion units', () => {
    expect(resolveExtrusion(45)).toBeCloseTo(0.5625);
    expect(resolveExtrusion(undefined)).toBe(0.55);
    expect(resolveExtrusion(0)).toBe(0.15);
  });
});
