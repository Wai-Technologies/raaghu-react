/**
 * Shared chart series + chrome palette. Re-exported from design-tokens.ts.
 * Lives outside design-tokens.ts on purpose: importing design-tokens pulls the full
 * token module into charts-3d (see pie3d-tokens.ts).
 *
 * Emitted as --rds-chart-series-* / --rds-chart-axis / --rds-chart-muted.
 */
export const chartPaletteTokens = {
  dataset: {
    teal: '#4BC0C0',
    blue: '#36A2EB',
  },
  /** Ordered series colors for multi-dataset / pie / doughnut / gauge charts */
  series: {
    1: '#FF6384',
    2: '#36A2EB',
    3: '#FFCE56',
    4: '#4BC0C0',
    5: '#FF9F40',
    6: '#9966FF',
    7: '#28A745',
    8: '#17A2B8',
    9: '#FFC107',
    10: '#FD7E14',
    11: '#6F42C1',
    12: '#DC3545',
  },
  /** Extra named colors used by area/stacked/radar demos */
  named: {
    cyanBright: '#4DCFFF',
    purple: '#863BFF',
    mint: '#62D5D9',
    lavender: '#928AE0',
    sand: '#EDB371',
    greenSoft: '#83BE5A',
    blueBright: '#059BFF',
    blueSolid: '#0000FF',
  },
  /** Axis ticks / labels / muted chrome (was hardcoded #666 across figma files) */
  axis: '#666666',
  muted: '#666666',
};