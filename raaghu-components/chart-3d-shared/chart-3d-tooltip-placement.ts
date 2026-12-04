/** Where the arrow of a 3D chart tooltip points from. */
export type Chart3DTooltipSide = "left" | "right" | "bottom";

export interface Chart3DTooltipInput {
  /** Left edge of what the tooltip points at, in px from the left of the chart area. */
  anchorLeft: number;
  /** Right edge of what the tooltip points at, in px from the left of the chart area. */
  anchorRight: number;
  /** Vertical position of the target, in px from the top of the chart area. */
  anchorY: number;
  /**
   * Where the target sits on its object: -1 at the top, 0 in the middle, 1 at the bottom.
   * The tooltip hangs away from the middle of the object so it does not cover it.
   * @default 0
   */
  lean?: number;
  /** Side to try first. The tooltip moves to the other side when it does not fit (unless `flip` is off). */
  preferred: "left" | "right";
  /**
   * Whether the tooltip may move to the other side when the preferred side does not fit.
   * Turn it off when the other side has something the tooltip must not cover.
   * @default true
   */
  flip?: boolean;
  /**
   * Used when the tooltip fits on neither side: the tooltip goes under the drawing, centred on it.
   * `y` is the bottom edge of the drawing and `centreX` its middle, both in px from the chart area's top left.
   * Without it the tooltip is kept inside the container, even if that covers the drawing.
   */
  below?: { y: number; centreX: number };
  /** Left edge of the chart area inside the tooltip's container, in px. */
  areaLeft: number;
  /** Top edge of the chart area inside the tooltip's container, in px. */
  areaTop: number;
  /** Width of the tooltip's container, in px. */
  containerWidth: number;
  tooltipWidth: number;
  tooltipHeight: number;
  /** Space between the target and the tooltip, in px. Leaves room for the arrow. */
  offset: number;
}

export interface Chart3DTooltipPlacement {
  side: Chart3DTooltipSide;
  /** Left of the tooltip in its container, in px. */
  left: number;
  /** Top of the tooltip in its container, in px. */
  top: number;
  /**
   * Position of the arrow along the tooltip edge it sits on, in px: from the top for the left and right sides,
   * from the left for the bottom side. Always at least `offset` away from the corners.
   */
  arrow: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Chooses where the hover tooltip of a 3D chart goes. It sits beside the target, on the preferred side, flips to the
 * other side when it would leave the container, and goes under the drawing when it fits on neither side (narrow
 * charts, such as on a phone). Pure, so the placement can be tested without a canvas.
 */
export function placeChart3DTooltip(input: Chart3DTooltipInput): Chart3DTooltipPlacement {
  const {
    anchorLeft,
    anchorRight,
    anchorY,
    lean = 0,
    preferred,
    flip = true,
    below,
    areaLeft,
    areaTop,
    containerWidth,
    tooltipWidth,
    tooltipHeight,
    offset,
  } = input;

  const leftFor = (side: "left" | "right") =>
    areaLeft + (side === "right" ? anchorRight + offset : anchorLeft - offset - tooltipWidth);
  const fits = (side: "left" | "right") => leftFor(side) >= 0 && leftFor(side) + tooltipWidth <= containerWidth;
  const other = preferred === "right" ? "left" : "right";
  const preferredFits = fits(preferred);
  const otherFits = flip && fits(other);

  if (!preferredFits && !otherFits && below) {
    const left = clamp(areaLeft + below.centreX - tooltipWidth / 2, 0, containerWidth - tooltipWidth);
    return {
      side: "bottom",
      left,
      top: areaTop + below.y + offset,
      arrow: clamp(areaLeft + below.centreX - left, offset, tooltipWidth - offset),
    };
  }

  const side = preferredFits || !otherFits ? preferred : other;
  const top = Math.max(0, areaTop + anchorY - tooltipHeight * (0.5 - 0.5 * lean));
  return {
    side,
    left: clamp(leftFor(side), 0, containerWidth - tooltipWidth),
    top,
    arrow: clamp(areaTop + anchorY - top, offset, tooltipHeight - offset),
  };
}
