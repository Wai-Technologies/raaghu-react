import { chartPaletteTokens } from '../../raaghu-react-themes/tokens/design-tokens';
import {
  pyramidSliceColors,
  pyramidSwatchColor,
  resolvePyramidCssColor,
} from './rds-comp-chart-3d-pyramid-colors';

describe('resolvePyramidCssColor', () => {
  it('uses the static series palette when a chart series var is not injected yet', () => {
    expect(resolvePyramidCssColor('var(--rds-chart-series-2)')).toBe(chartPaletteTokens.series[2]);
  });
});

describe('pyramidSliceColors', () => {
  it('never returns an empty mesh colour for funnel-style series var() entries', () => {
    const colours = pyramidSliceColors(5, [
      'var(--rds-chart-series-2)',
      'var(--rds-chart-series-6)',
      'var(--rds-chart-series-4)',
      'var(--rds-chart-series-5)',
      'var(--rds-chart-series-1)',
    ]);
    expect(colours.every((colour) => colour.length > 0 && !colour.startsWith('var('))).toBe(true);
  });
});

describe('pyramidSwatchColor', () => {
  it('keeps var() dataset colours for DOM swatches', () => {
    const custom = ['var(--rds-chart-series-2)'];
    expect(pyramidSwatchColor(0, custom, chartPaletteTokens.series[2])).toBe('var(--rds-chart-series-2)');
  });

  it('uses a resolved hex for plain custom colours', () => {
    expect(pyramidSwatchColor(0, ['#abcdef'], '#abcdef')).toBe('#abcdef');
  });
});