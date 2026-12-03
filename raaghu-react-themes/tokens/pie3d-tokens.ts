/**
 * 3D pie chart tokens. Kept in their own module so the 3D chart imports just these values.
 * Re-exported from design-tokens.ts and used as componentTokens.chart.pie3d.
 *
 * Lives outside design-tokens.ts on purpose: the bundler keeps the whole design-tokens
 * module (its merged top-level statement is impure), which would pull the full token set
 * into the charts-3d bundle.
 */
export const pie3dTokens = {
  /** Medium chart height (also the default). */
  height: '420px',
  /** Small chart height. */
  heightSmall: '200px',
  /** Large chart height. */
  heightLarge: '480px',
  /** Height of the Storybook docs frame, so the pie, title and legend fit. Not used by the component itself. */
  docsFrameHeight: '640px',
  /** Small chart size on phones (square, screens up to 600px wide). */
  mobileSmall: '200px',
  /** Medium chart size on phones (square, screens up to 600px wide). */
  mobileMedium: '220px',
  /** Large chart width on phones (screens up to 600px wide). */
  mobileLargeWidth: '300px',
  /** Large chart height on phones (screens up to 600px wide). */
  mobileLargeHeight: '330px',
  /** Largest size of the pie when slice labels are shown, so the labels have room around it. 1 is full size. */
  labelScale: '0.72',
  /** How much the pie shrinks per px of chart width when slice labels are shown. Narrow charts get a smaller pie. */
  labelScalePerPx: '0.0025',
  /** Length of the angled part of a leader line, from a slice's edge, in px. */
  labelLeaderLength: '14',
  /** Length of the short horizontal part between the angled leader and its label, in px. */
  labelGap: '6',
  /** Space between the end of the horizontal part and the label text, in px. */
  labelTextGap: '4',
  /** Space between the edge of a slice (or its label) and the hover tooltip, in px. Leaves room for the tooltip arrow. */
  tooltipOffset: '10',
  /** How long the pie takes to spin in on mount. Skipped for reduced motion. */
  introDuration: '1000ms',
  /** Size the pie starts from before it grows to full size, as a fraction of full size. */
  introStartScale: '0.4',
  /** How quickly hover changes settle. Higher is faster. */
  hoverSpeed: '12',
  /** How far a hovered slice moves out, in scene units. */
  hoverPopDistance: '0.06',
  /** How far a sliced slice stays pulled out, in scene units. */
  slicedDistance: '0.05',
  /** Opacity of the slices that are not hovered. */
  hoverDimOpacity: '0.35',
  /** Ambient light in light mode. Three.js dims lit surfaces by about pi, so this keeps colours near their set values. */
  lightAmbient: '1',
  /** Ambient light in dark mode. */
  lightAmbientDark: '1.2',
  /** Key (directional) light. */
  lightKey: '2.2',
};
