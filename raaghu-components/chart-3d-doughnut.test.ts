import { resolveExtrusion, resolveInnerRadiusPx } from './chart-3d-doughnut';

describe('chart-3d-doughnut helpers', () => {
  it('resolves percentage, ratio and px inner sizes against outer radius', () => {
    expect(resolveInnerRadiusPx('50%', 200)).toBe(100);
    expect(resolveInnerRadiusPx(0.4, 200)).toBeCloseTo(80);
    expect(resolveInnerRadiusPx(100, 200)).toBe(50);
    expect(resolveInnerRadiusPx(undefined, 200)).toBe(100);
  });

  it('maps depth into extrusion units', () => {
    expect(resolveExtrusion(45)).toBeCloseTo(0.5625);
    expect(resolveExtrusion(undefined)).toBe(0.55);
    expect(resolveExtrusion(0)).toBe(0.15);
  });
});
