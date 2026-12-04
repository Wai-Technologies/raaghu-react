/**
 * 3D pyramid chart tokens. Kept in their own module so the 3D chart imports just these values.
 * Re-exported from design-tokens.ts and used as componentTokens.chart.pyramid3d.
 *
 * Lives outside design-tokens.ts on purpose: the bundler keeps the whole design-tokens
 * module (its merged top-level statement is impure), which would pull the full token set
 * into the charts-3d bundle.
 */
export const pyramid3dTokens = {
  /** Medium chart height (also the default). */
  height: '420px',
  /** Small chart height. */
  heightSmall: '200px',
  /** Large chart height. */
  heightLarge: '480px',
  /** Widest the chart area gets on a large screen. Keeps the pyramid's proportions and centres it, instead of stretching across the page. */
  maxWidth: '960px',
  /** Height of the Storybook docs frame, so the pyramid, title and legend fit. Not used by the component itself. */
  docsFrameHeight: '640px',
  /** Small chart size on phones (square, screens up to 600px wide). */
  mobileSmall: '200px',
  /** Medium chart size on phones (square, screens up to 600px wide). */
  mobileMedium: '220px',
  /** Large chart width on phones (screens up to 600px wide). */
  mobileLargeWidth: '300px',
  /** Large chart height on phones (screens up to 600px wide). */
  mobileLargeHeight: '330px',
  /** Width of the pyramid base as a fraction of the chart width. */
  widthRatio: '0.8',
  /** Height of the pyramid (apex to base centre) as a fraction of the chart height. */
  heightRatio: '0.8',
  /** Width of the pyramid base as a multiple of the pyramid height. Sets the shape, so every size looks like the same pyramid. */
  maxBaseToHeight: '1.2',
  /** Viewing angle when none is given, in degrees. Matches the Highcharts `pyramid3d` default. */
  defaultAlpha: '10',
  /** Largest viewing angle the chart accepts, in degrees. 90 looks straight down on the pyramid. */
  maxAlpha: '90',
  /** Distance of the camera from the pyramid, in scene units. A far camera keeps perspective weak, like Highcharts `viewDistance`. */
  cameraDistance: '16',
  /** Field of view of the camera, in degrees. A narrow field keeps perspective weak. */
  cameraFov: '10',
  /** Number of sides each slice is built with. More sides look smoother. */
  radialSegments: '64',
  /** Smallest share of the available height the pyramid keeps when it is tilted steeply, so it never collapses. */
  minHeightShare: '0.1',
  /** Smallest share of the pyramid height a slice gets, so a very small value is still visible. Bigger slices give up the room. Labels and tooltips keep the real values. */
  minSliceShare: '0.08',
  /** Where the middle of the pyramid sits, as a fraction of the chart height from the top. */
  centerY: '0.45',
  /** Smallest base radius when labels are shown, as a fraction of the chart width. Stops it shrinking to nothing. */
  minRadiusRatio: '0.12',
  /** Space kept between the labels (or the pyramid) and the edge of the chart, in px. */
  edgeMargin: '8',
  /** Length of the angled part of a leader line, from the edge of a section, in px. */
  labelLeaderLength: '14',
  /** Length of the short horizontal part between the angled leader and its label, in px. */
  labelGap: '6',
  /** Space between the end of the horizontal part and the label text, in px. */
  labelTextGap: '4',
  /** Widest a slice label gets, as a share of the chart width. Longer labels wrap onto a second line. */
  labelMaxWidth: '50%',
  /** Smallest vertical space between two labels, in px. Labels are pushed apart when sections are too thin. */
  labelSpacing: '2',
  /** Space between the edge of a section (or its label) and the hover tooltip, in px. Leaves room for the tooltip arrow. */
  tooltipOffset: '10',
  /** How long the pyramid takes to grow in on mount. Skipped for reduced motion. */
  introDuration: '1000ms',
  /** Size the pyramid starts from before it grows to full size, as a fraction of full size. */
  introStartScale: '0.4',
  /** How quickly hover changes settle. Higher is faster. */
  hoverSpeed: '12',
  /** How much a hovered section widens, as a fraction of its width. */
  hoverPopScale: '0.04',
  /** Opacity of the sections that are not hovered. */
  hoverDimOpacity: '0.35',
  /** Ambient light in light mode. Three.js dims lit surfaces by about pi, so this keeps colours near their set values. */
  lightAmbient: '1',
  /** Ambient light in dark mode. */
  lightAmbientDark: '1.2',
  /** Key (directional) light intensity. */
  lightKey: '2.2',
  /** Key light X position in scene units. */
  lightKeyX: '0',
  /** Key light Y position in scene units. */
  lightKeyY: '3',
  /** Key light Z position in scene units. */
  lightKeyZ: '6',
  /** Minimum canvas device pixel ratio. */
  dprMin: '1',
  /** Maximum canvas device pixel ratio. */
  dprMax: '2',
  /** Stop hover animation when within this distance of the target value. */
  motionEpsilon: '0.001',
  /** Smallest cosine when fitting pyramid height at steep tilt, so division stays stable. */
  minCos: '0.05',
  /** Iteration count for the pyramid height fit solver. */
  fitPasses: '4',
  /** Vertical midpoint used with `centerY` to place the pyramid in the view, as a fraction from the top. */
  verticalMid: '0.5',
  /** Height segments for each slice mesh. One segment keeps each slice a single cylinder. */
  sliceHeightSegments: '1',
};
