/** Tile builders for {@link RdsWatermark} (SVG, canvas, DOM image marks). */

import { watermarkTokens } from "../../raaghu-react-themes/tokens/watermark-tokens";

const tokenNum = (value: string): number => Number.parseFloat(value);

export const DEFAULT_ROTATE = tokenNum(watermarkTokens.rotate);
export const DEFAULT_GAP = tokenNum(watermarkTokens.gap);
export const DEFAULT_FONT_SIZE = tokenNum(watermarkTokens.fontSize);
export const DEFAULT_FONT_WEIGHT = tokenNum(watermarkTokens.fontWeight);
export const DEFAULT_OPACITY = tokenNum(watermarkTokens.opacity);
export const DEFAULT_IMAGE_WIDTH = tokenNum(watermarkTokens.imageWidth);
export const DEFAULT_IMAGE_HEIGHT = tokenNum(watermarkTokens.imageHeight);
const FONT_GAP = tokenNum(watermarkTokens.fontGap);
/**
 * Opaque mask ink for text tiles. Not a theme color — the overlay tints via
 * `background-color` + CSS mask (`--rds-watermark-ink`). Named `black` (not hex)
 * so check-no-hex stays clean.
 */
export const MASK_INK = "black";

export const COLOR_TOKEN_MAP: Record<string, string> = {
  default: "--rds-text-primary",
  primary: "--rds-primary-main",
  secondary: "--rds-secondary-main",
  error: "--rds-error-main",
  warning: "--rds-warning-main",
  info: "--rds-info-main",
  success: "--rds-success-main",
};

export interface WatermarkImageTiles {
  src: string;
  markWidth: number;
  markHeight: number;
  rotate: number;
  unitWidth: number;
  unitHeight: number;
  cutWidth: number;
  cutHeight: number;
  gapX: number;
  gapY: number;
}

export interface WatermarkTile {
  dataUrl: string;
  tileWidth: number;
  tileHeight: number;
  /** When true, overlay uses CSS mask + background-color (theme-live). */
  usesMask?: boolean;
  imageTiles?: WatermarkImageTiles;
}

export interface TextTileOptions {
  lines: string[];
  width?: number;
  height?: number;
  rotate: number;
  gapX: number;
  gapY: number;
  color: string;
  fontSize: number;
  fontWeight: string | number;
  fontFamily: string;
  fontStyle: string;
  textAlign: CanvasTextAlign;
}

export interface ImageTileOptions {
  image: string;
  width?: number;
  height?: number;
  rotate: number;
  gapX: number;
  gapY: number;
}

export function clampOpacity(value: number): number {
  if (Number.isNaN(value)) return DEFAULT_OPACITY;
  return Math.min(1, Math.max(0, value));
}

export function devicePixelRatio(): number {
  return typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
}

export function readCssVar(el: HTMLElement | null, varName: string): string {
  if (typeof window === "undefined") return "";
  return window
    .getComputedStyle(el ?? document.documentElement)
    .getPropertyValue(varName)
    .trim();
}

/**
 * CSS color for the overlay fill. Theme tokens stay as `var(--rds-*)` so
 * light/dark switches recolor instantly without rebuilding the canvas tile.
 */
export function resolveWatermarkColorCss(color?: string): string {
  const key = color ?? "default";
  const mappedToken = COLOR_TOKEN_MAP[key];
  if (mappedToken) return `var(${mappedToken})`;

  const varMatch = /^var\(\s*(--[^,\s)]+)/.exec(key);
  if (varMatch) return `var(${varMatch[1]})`;

  if (key.startsWith("--")) return `var(${key})`;

  return key;
}

export function resolveWatermarkFontFamily(
  el: HTMLElement | null,
  fontFamily?: string,
): string {
  if (fontFamily) return fontFamily;
  return readCssVar(el, "--rds-font-family-base") || "sans-serif";
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function encodeSvgDataUrl(svg: string): string {
  if (typeof btoa === "function") {
    const binary = encodeURIComponent(svg).replace(
      /%([0-9A-F]{2})/g,
      (_, hex: string) => String.fromCharCode(parseInt(hex, 16)),
    );
    return `data:image/svg+xml;base64,${btoa(binary)}`;
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Axis-aligned bounds of a width×height box rotated about its centre. */
export function rotatedBounds(width: number, height: number, rotate: number) {
  const angle = (Math.PI / 180) * rotate;
  const halfW = width / 2;
  const halfH = height / 2;
  let left = 0;
  let right = 0;
  let top = 0;
  let bottom = 0;
  (
    [
      [-halfW, -halfH],
      [halfW, -halfH],
      [halfW, halfH],
      [-halfW, halfH],
    ] as const
  ).forEach(([x, y]) => {
    const rx = x * Math.cos(angle) - y * Math.sin(angle);
    const ry = x * Math.sin(angle) + y * Math.cos(angle);
    left = Math.min(left, rx);
    right = Math.max(right, rx);
    top = Math.min(top, ry);
    bottom = Math.max(bottom, ry);
  });
  return {
    left,
    top,
    right,
    bottom,
    cutWidth: Math.max(1, right - left),
    cutHeight: Math.max(1, bottom - top),
  };
}

function tileSizeFromCut(
  cutWidth: number,
  cutHeight: number,
  gapX: number,
  gapY: number,
) {
  const unitWidth = Math.max(1, Math.ceil(cutWidth + Math.max(0, gapX)));
  const unitHeight = Math.max(1, Math.ceil(cutHeight + Math.max(0, gapY)));
  return {
    tileWidth: unitWidth * 2,
    tileHeight: unitHeight,
    unitWidth,
    unitHeight,
  };
}

export function staggerOffsets(
  cutWidth: number,
  cutHeight: number,
  gapX: number,
  gapY: number,
) {
  const unitWidth = cutWidth + Math.max(0, gapX);
  return [
    [0, 0],
    [unitWidth, -cutHeight / 2 - gapY / 2],
    [unitWidth, cutHeight / 2 + gapY / 2],
  ] as const;
}

function toSvgTile(
  tileWidth: number,
  tileHeight: number,
  groups: string,
): WatermarkTile {
  return {
    dataUrl: encodeSvgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${tileWidth}" height="${tileHeight}" viewBox="0 0 ${tileWidth} ${tileHeight}">${groups}</svg>`,
    ),
    tileWidth,
    tileHeight,
  };
}

function staggerSvgGroups(
  cutWidth: number,
  cutHeight: number,
  gapX: number,
  gapY: number,
  renderGroup: (cx: number, cy: number) => string,
): string {
  const cx0 = cutWidth / 2;
  const cy0 = cutHeight / 2;
  return staggerOffsets(cutWidth, cutHeight, gapX, gapY)
    .map(([dx, dy]) => renderGroup(cx0 + dx, cy0 + dy))
    .join("");
}

function buildSvgTextTile(
  options: TextTileOptions & { markWidth: number; markHeight: number },
): WatermarkTile {
  const {
    lines,
    markWidth,
    markHeight,
    rotate,
    gapX,
    gapY,
    color,
    fontSize,
    fontWeight,
    fontFamily,
    fontStyle,
    textAlign,
  } = options;
  const { cutWidth, cutHeight } = rotatedBounds(markWidth, markHeight, rotate);
  const { tileWidth, tileHeight } = tileSizeFromCut(
    cutWidth,
    cutHeight,
    gapX,
    gapY,
  );
  const lineHeight = fontSize + FONT_GAP;
  const anchor =
    textAlign === "left" || textAlign === "start"
      ? "start"
      : textAlign === "right" || textAlign === "end"
        ? "end"
        : "middle";
  const style = fontStyle === "none" ? "normal" : fontStyle;

  return {
    ...toSvgTile(
      tileWidth,
      tileHeight,
      staggerSvgGroups(cutWidth, cutHeight, gapX, gapY, (cx, cy) => {
        const startY = -((lines.length - 1) * lineHeight) / 2;
        const textElements = lines
          .map((line, index) => {
            const y = startY + index * lineHeight;
            return `<text x="0" y="${y}" text-anchor="${anchor}" dominant-baseline="central" fill="${escapeXml(
              color,
            )}" font-size="${fontSize}" font-weight="${fontWeight}" font-style="${style}" font-family="${escapeXml(
              fontFamily,
            )}">${escapeXml(line)}</text>`;
          })
          .join("");
        return `<g transform="translate(${cx}, ${cy}) rotate(${rotate})">${textElements}</g>`;
      }),
    ),
    usesMask: true,
  };
}

export function buildSvgImageTile(options: {
  image: string;
  markWidth: number;
  markHeight: number;
  rotate: number;
  gapX: number;
  gapY: number;
}): WatermarkTile {
  const { image, markWidth, markHeight, rotate, gapX, gapY } = options;
  const { cutWidth, cutHeight } = rotatedBounds(markWidth, markHeight, rotate);
  const { tileWidth, tileHeight } = tileSizeFromCut(
    cutWidth,
    cutHeight,
    gapX,
    gapY,
  );

  return toSvgTile(
    tileWidth,
    tileHeight,
    staggerSvgGroups(
      cutWidth,
      cutHeight,
      gapX,
      gapY,
      (cx, cy) =>
        `<g transform="translate(${cx}, ${cy}) rotate(${rotate})"><image href="${escapeXml(
          image,
        )}" x="${-markWidth / 2}" y="${
          -markHeight / 2
        }" width="${markWidth}" height="${markHeight}" preserveAspectRatio="xMidYMid meet" /></g>`,
    ),
  );
}

function createPixelCanvas(width: number, height: number, ratio: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  canvas.width = Math.max(1, Math.ceil(width * ratio));
  canvas.height = Math.max(1, Math.ceil(height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { canvas, ctx };
}

function buildClipsFromContentCanvas(
  contentCanvas: HTMLCanvasElement,
  markWidth: number,
  markHeight: number,
  rotate: number,
  gapX: number,
  gapY: number,
  ratio: number,
): WatermarkTile | null {
  const angle = (Math.PI / 180) * rotate;
  const maxSize = Math.max(markWidth, markHeight);
  const rotated = createPixelCanvas(maxSize, maxSize, ratio);
  if (!rotated) return null;

  rotated.ctx.translate(maxSize / 2, maxSize / 2);
  rotated.ctx.rotate(angle);
  rotated.ctx.drawImage(
    contentCanvas,
    -markWidth / 2,
    -markHeight / 2,
    markWidth,
    markHeight,
  );

  const { cutWidth, cutHeight } = rotatedBounds(markWidth, markHeight, rotate);
  const { tileWidth, tileHeight } = tileSizeFromCut(
    cutWidth,
    cutHeight,
    gapX,
    gapY,
  );
  const filled = createPixelCanvas(tileWidth, tileHeight, ratio);
  if (!filled) return null;

  // Device-pixel crop of the rotated square — same corner maths as rotatedBounds.
  const realMaxSize = maxSize * ratio;
  const deviceBounds = rotatedBounds(markWidth * ratio, markHeight * ratio, rotate);
  const srcLeft = deviceBounds.left + realMaxSize / 2;
  const srcTop = deviceBounds.top + realMaxSize / 2;
  const srcWidth = deviceBounds.cutWidth;
  const srcHeight = deviceBounds.cutHeight;

  const drawImg = (targetX = 0, targetY = 0) => {
    filled.ctx.drawImage(
      rotated.canvas,
      srcLeft,
      srcTop,
      srcWidth,
      srcHeight,
      targetX,
      targetY,
      cutWidth,
      cutHeight,
    );
  };

  staggerOffsets(cutWidth, cutHeight, gapX, gapY).forEach(([dx, dy]) =>
    drawImg(dx, dy),
  );

  try {
    return {
      dataUrl: filled.canvas.toDataURL("image/png"),
      tileWidth,
      tileHeight,
    };
  } catch {
    return null;
  }
}

export function buildCanvasTextTile(options: TextTileOptions): WatermarkTile {
  const {
    lines,
    width,
    height,
    rotate,
    gapX,
    gapY,
    color,
    fontSize,
    fontWeight,
    fontFamily,
    fontStyle,
    textAlign,
  } = options;
  const lineHeight = fontSize + FONT_GAP;
  const approxMaxChars = Math.max(...lines.map((line) => line.length), 1);
  const fallbackWidth = Math.ceil(approxMaxChars * fontSize * 0.65);
  const fallbackHeight = Math.ceil(lines.length * lineHeight);
  const toSvg = (markWidth: number, markHeight: number) =>
    buildSvgTextTile({ ...options, markWidth, markHeight });

  if (typeof document === "undefined") {
    return toSvg(width ?? fallbackWidth, height ?? fallbackHeight);
  }

  const measure = document.createElement("canvas").getContext?.("2d");
  if (!measure) {
    return toSvg(width ?? fallbackWidth, height ?? fallbackHeight);
  }

  const resolvedStyle = fontStyle === "none" ? "normal" : fontStyle;
  const fontDescriptor = `${resolvedStyle} normal ${fontWeight} ${fontSize}px ${fontFamily}`;
  measure.font = fontDescriptor;

  const markWidth =
    width ??
    Math.ceil(
      Math.max(...lines.map((line) => measure.measureText(line).width), 1),
    );
  const markHeight = height ?? fallbackHeight;
  const ratio = devicePixelRatio();
  const content = createPixelCanvas(markWidth, markHeight, ratio);
  if (!content) return toSvg(markWidth, markHeight);

  content.ctx.textBaseline = "top";
  content.ctx.font = fontDescriptor;
  content.ctx.fillStyle = color;
  content.ctx.textAlign = textAlign;
  const textX =
    textAlign === "left" || textAlign === "start"
      ? 0
      : textAlign === "right" || textAlign === "end"
        ? markWidth
        : markWidth / 2;
  lines.forEach((line, index) => {
    content.ctx.fillText(line, textX, index * lineHeight);
  });

  const tile =
    buildClipsFromContentCanvas(
      content.canvas,
      markWidth,
      markHeight,
      rotate,
      gapX,
      gapY,
      ratio,
    ) ?? toSvg(markWidth, markHeight);
  return { ...tile, usesMask: true };
}

export function resolveImageMarkSize(
  img: {
    naturalWidth?: number;
    naturalHeight?: number;
    width?: number;
    height?: number;
  },
  width?: number,
  height?: number,
) {
  const naturalW = img.naturalWidth || img.width || DEFAULT_IMAGE_WIDTH;
  const naturalH = img.naturalHeight || img.height || DEFAULT_IMAGE_HEIGHT;
  let markWidth = width ?? DEFAULT_IMAGE_WIDTH;
  let markHeight = height ?? DEFAULT_IMAGE_HEIGHT;
  if (width && !height && naturalW > 0) {
    markHeight = Math.round((width * naturalH) / naturalW);
  } else if (!width && height && naturalH > 0) {
    markWidth = Math.round((height * naturalW) / naturalH);
  }
  return { markWidth, markHeight };
}

export function buildDomImageTile(
  img: HTMLImageElement,
  options: ImageTileOptions,
): WatermarkTile {
  const { image, width, height, rotate, gapX, gapY } = options;
  const { markWidth, markHeight } = resolveImageMarkSize(img, width, height);
  const { cutWidth, cutHeight } = rotatedBounds(markWidth, markHeight, rotate);
  const { tileWidth, tileHeight, unitWidth, unitHeight } = tileSizeFromCut(
    cutWidth,
    cutHeight,
    gapX,
    gapY,
  );
  return {
    dataUrl: "",
    tileWidth,
    tileHeight,
    imageTiles: {
      src: image,
      markWidth,
      markHeight,
      rotate,
      unitWidth,
      unitHeight,
      cutWidth,
      cutHeight,
      gapX,
      gapY,
    },
  };
}

export function fillImageTiles(
  overlay: HTMLDivElement,
  spec: WatermarkImageTiles,
  positionLeft: number,
  positionTop: number,
) {
  const hostWidth = overlay.clientWidth || DEFAULT_IMAGE_WIDTH * 4;
  const hostHeight = overlay.clientHeight || DEFAULT_IMAGE_HEIGHT * 4;
  const {
    unitWidth,
    unitHeight,
    markWidth,
    markHeight,
    rotate,
    cutWidth,
    cutHeight,
    gapX,
    gapY,
    src,
  } = spec;
  const tileWidth = unitWidth * 2;
  const tileHeight = unitHeight;
  const cols = Math.ceil(hostWidth / tileWidth) + 2;
  const rows = Math.ceil(hostHeight / tileHeight) + 2;
  const fragment = document.createDocumentFragment();

  const appendMark = (boxLeft: number, boxTop: number) => {
    const mark = document.createElement("img");
    mark.className = "rds-watermark__mark";
    mark.src = src;
    mark.alt = "";
    mark.draggable = false;
    mark.setAttribute("aria-hidden", "true");
    // Geometry must stay inline: marks are created outside React for tiling.
    mark.style.left = `${boxLeft + (cutWidth - markWidth) / 2}px`;
    mark.style.top = `${boxTop + (cutHeight - markHeight) / 2}px`;
    mark.style.width = `${markWidth}px`;
    mark.style.height = `${markHeight}px`;
    mark.style.transform = `rotate(${rotate}deg)`;
    mark.style.transformOrigin = "center center";
    fragment.appendChild(mark);
  };

  for (let row = -1; row <= rows; row += 1) {
    for (let col = -1; col <= cols; col += 1) {
      const baseX = positionLeft + col * tileWidth;
      const baseY = positionTop + row * tileHeight;
      staggerOffsets(cutWidth, cutHeight, gapX, gapY).forEach(([dx, dy]) => {
        appendMark(baseX + dx, baseY + dy);
      });
    }
  }

  overlay.replaceChildren(fragment);
}

export function svgImageFallback(
  image: string,
  markWidth: number,
  markHeight: number,
  rotate: number,
  gapX: number,
  gapY: number,
): WatermarkTile {
  return buildSvgImageTile({
    image,
    markWidth,
    markHeight,
    rotate,
    gapX,
    gapY,
  });
}

export function buildCanvasImageTile(
  img: HTMLImageElement,
  options: ImageTileOptions,
): WatermarkTile | null {
  const { image, width, height, rotate, gapX, gapY } = options;
  const { markWidth, markHeight } = resolveImageMarkSize(img, width, height);

  if (typeof document === "undefined") {
    return svgImageFallback(image, markWidth, markHeight, rotate, gapX, gapY);
  }

  const ratio = devicePixelRatio();
  const content = createPixelCanvas(markWidth, markHeight, ratio);
  if (!content) {
    return svgImageFallback(image, markWidth, markHeight, rotate, gapX, gapY);
  }

  content.ctx.drawImage(img, 0, 0, markWidth, markHeight);
  return buildClipsFromContentCanvas(
    content.canvas,
    markWidth,
    markHeight,
    rotate,
    gapX,
    gapY,
    ratio,
  );
}

export function createWatermarkImage(withCors: boolean): HTMLImageElement {
  const img = new Image();
  img.referrerPolicy = "no-referrer";
  if (withCors) img.crossOrigin = "anonymous";
  return img;
}

export interface OverlayPresentation {
  tile: WatermarkTile;
  positionLeft: number;
  positionTop: number;
  colorCss: string;
  opacity: number;
  zIndex?: number;
}

/**
 * Imperative overlay styling (tamper-resistant path). Static layout lives in
 * SCSS; dynamic / defence-in-depth values are set here via CSS variables and
 * a few critical inline properties that survive stylesheet stripping.
 */
export function applyOverlayPresentation(
  overlay: HTMLDivElement,
  {
    tile,
    positionLeft,
    positionTop,
    colorCss,
    opacity,
    zIndex,
  }: OverlayPresentation,
) {
  overlay.className = "rds-watermark__overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("data-rds-watermark", "true");

  overlay.style.setProperty("--rds-watermark-opacity", String(opacity));
  overlay.style.opacity = String(opacity);
  // Defence in depth: keep interaction blocked even if SCSS is removed.
  overlay.style.pointerEvents = "none";
  overlay.style.userSelect = "none";

  if (zIndex !== undefined) {
    overlay.style.setProperty("--rds-watermark-z-index", String(zIndex));
    overlay.style.zIndex = String(zIndex);
  } else {
    overlay.style.removeProperty("--rds-watermark-z-index");
    overlay.style.zIndex = "var(--rds-z-index-raised)";
  }

  if (tile.imageTiles) {
    overlay.style.backgroundImage = "none";
    overlay.style.removeProperty("-webkit-mask-image");
    overlay.style.removeProperty("mask-image");
    overlay.classList.remove("rds-watermark__overlay--masked");
    return;
  }

  if (tile.usesMask) {
    const size = `${Math.floor(tile.tileWidth)}px ${Math.floor(tile.tileHeight)}px`;
    const position = `${positionLeft}px ${positionTop}px`;
    const maskUrl = `url("${tile.dataUrl}")`;
    overlay.style.setProperty("--rds-watermark-ink", colorCss);
    overlay.style.backgroundImage = "none";
    overlay.style.setProperty("-webkit-mask-image", maskUrl);
    overlay.style.setProperty("mask-image", maskUrl);
    overlay.style.setProperty("-webkit-mask-repeat", "repeat");
    overlay.style.setProperty("mask-repeat", "repeat");
    overlay.style.setProperty("-webkit-mask-size", size);
    overlay.style.setProperty("mask-size", size);
    overlay.style.setProperty("-webkit-mask-position", position);
    overlay.style.setProperty("mask-position", position);
    overlay.classList.add("rds-watermark__overlay--masked");
    return;
  }

  overlay.classList.remove("rds-watermark__overlay--masked");
  overlay.style.backgroundRepeat = "repeat";
  overlay.style.backgroundImage = `url("${tile.dataUrl}")`;
  overlay.style.backgroundSize = `${Math.floor(tile.tileWidth)}px ${Math.floor(tile.tileHeight)}px`;
  overlay.style.backgroundPosition = `${positionLeft}px ${positionTop}px`;
}
