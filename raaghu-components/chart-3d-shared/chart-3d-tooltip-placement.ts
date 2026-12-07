export type Chart3DTooltipSide = "left" | "right" | "bottom";

export interface Chart3DTooltipInput {
  anchorLeft: number;
  anchorRight: number;
  anchorY: number;
  lean?: number;
  preferred: "left" | "right";
  flip?: boolean;
  below?: { y: number; centreX: number };
  areaLeft: number;
  areaTop: number;
  containerWidth: number;
  tooltipWidth: number;
  tooltipHeight: number;
  offset: number;
}

export interface Chart3DTooltipPlacement {
  side: Chart3DTooltipSide;
  left: number;
  top: number;
  arrow: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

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
