import { pieSliceColors, pieSwatchStyleColor } from './rds-comp-chart-3d-pie-colors';

describe('pieSliceColors', () => {
  it('returns opaque mesh colours for funnel-style series var() entries', () => {
    const colours = pieSliceColors(3, [
      'var(--rds-chart-series-1)',
      'var(--rds-chart-series-2)',
      'var(--rds-chart-series-3)',
    ]);
    expect(colours.every((c) => c.length > 0 && !c.startsWith('var('))).toBe(true);
    expect(colours[0]).toBe('#FF6384');
    expect(colours[1]).toBe('#36A2EB');
  });
});

describe('pieSwatchStyleColor', () => {
  it('keeps var() dataset colours for DOM swatches', () => {
    expect(pieSwatchStyleColor(0, ['var(--rds-chart-series-2)'], '#36A2EB')).toBe(
      'var(--rds-chart-series-2)',
    );
  });
});