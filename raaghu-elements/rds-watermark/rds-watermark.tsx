import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import type { BoxProps } from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import clsx from "clsx";
import RdsBox from "../rds-box/rds-box";
import "./rds-watermark.scss";

export type RdsWatermarkColor =
  | "default"
  | "primary"
  | "secondary"
  | "error"
  | "warning"
  | "info"
  | "success"
  | (string & {});

export interface RdsWatermarkFont {
  color?: RdsWatermarkColor;
  fontSize?: number;
  fontWeight?: "normal" | "lighter" | "bold" | "bolder" | number;
  fontFamily?: string;
  fontStyle?: "none" | "normal" | "italic" | "oblique";
  textAlign?: CanvasTextAlign;
}

export interface RdsWatermarkProps extends Omit<BoxProps, "content" | "color"> {
  content?: string | string[];
  image?: string;
  width?: number;
  height?: number;
  rotate?: number;
  gap?: [number, number];
  offset?: [number, number];
  fontSize?: number;
  color?: RdsWatermarkColor;
  opacity?: number;
  font?: RdsWatermarkFont;
  zIndex?: number;
  disabled?: boolean;
  onRemove?: () => void;
  children?: ReactNode;
}

const DEFAULT_ROTATE = -22;
const DEFAULT_GAP = 100;
const DEFAULT_FONT_SIZE = 16;
const DEFAULT_FONT_WEIGHT = 400;
const DEFAULT_OPACITY = 0.15;
const DEFAULT_IMAGE_WIDTH = 120;
const DEFAULT_IMAGE_HEIGHT = 64;
const FONT_GAP = 3;
const FALLBACK_COLOR = "rgb(100, 100, 100)";

const COLOR_TOKEN_MAP: Record<string, string> = {
  default: "--rds-text-primary",
  primary: "--rds-primary-main",
  secondary: "--rds-secondary-main",
  error: "--rds-error-main",
  warning: "--rds-warning-main",
  info: "--rds-info-main",
  success: "--rds-success-main",
};

interface WatermarkImageTiles {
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

interface WatermarkTile {
  dataUrl: string;
  tileWidth: number;
  tileHeight: number;
  imageTiles?: WatermarkImageTiles;
}

interface TextTileOptions {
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

interface ImageTileOptions {
  image: string;
  width?: number;
  height?: number;
  rotate: number;
  gapX: number;
  gapY: number;
}

function clampOpacity(value: number): number {
  if (Number.isNaN(value)) return DEFAULT_OPACITY;
  return Math.min(1, Math.max(0, value));
}

function devicePixelRatio(): number {
  return typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
}

function readCssVar(el: HTMLElement | null, varName: string): string {
  if (typeof window === "undefined") return "";
  return window
    .getComputedStyle(el ?? document.documentElement)
    .getPropertyValue(varName)
    .trim();
}

function resolveCssColorToRgb(
  el: HTMLElement | null,
  cssColor: string,
): string {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    !cssColor
  ) {
    return cssColor;
  }
  const parent = el ?? document.body ?? document.documentElement;
  if (!parent) return cssColor;
  const probe = document.createElement("span");
  probe.style.cssText = `color:${cssColor};position:absolute;visibility:hidden;pointer-events:none`;
  parent.appendChild(probe);
  const resolved = window.getComputedStyle(probe).color;
  parent.removeChild(probe);
  return resolved || cssColor;
}

function resolveWatermarkColor(
  el: HTMLElement | null,
  color?: RdsWatermarkColor,
): string {
  const key = color ?? "default";
  const mappedToken = COLOR_TOKEN_MAP[key];
  if (mappedToken) {
    const resolved = readCssVar(el, mappedToken);
    return resolveCssColorToRgb(el, resolved || `var(${mappedToken})`);
  }

  const varMatch = /^var\(\s*(--[^,\s)]+)/.exec(key);
  if (varMatch) {
    const resolved = readCssVar(el, varMatch[1]);
    return resolveCssColorToRgb(el, resolved || key);
  }

  if (key.startsWith("--")) {
    const resolved = readCssVar(el, key);
    return resolveCssColorToRgb(el, resolved || `var(${key})`);
  }

  if (key !== "default") {
    return resolveCssColorToRgb(el, key);
  }

  return FALLBACK_COLOR;
}

function resolveWatermarkFontFamily(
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

function rotatedBounds(width: number, height: number, rotate: number) {
  const angle = (Math.PI / 180) * rotate;
  const halfW = width / 2;
  const halfH = height / 2;
  let left = 0;
  let right = 0;
  let top = 0;
  let bottom = 0;
  [
    [-halfW, -halfH],
    [halfW, -halfH],
    [halfW, halfH],
    [-halfW, halfH],
  ].forEach(([x, y]) => {
    const rx = x * Math.cos(angle) - y * Math.sin(angle);
    const ry = x * Math.sin(angle) + y * Math.cos(angle);
    left = Math.min(left, rx);
    right = Math.max(right, rx);
    top = Math.min(top, ry);
    bottom = Math.max(bottom, ry);
  });
  return {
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

function staggerOffsets(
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

  return toSvgTile(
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
  );
}

function buildSvgImageTile(options: {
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

  const realMaxSize = maxSize * ratio;
  const halfW = (markWidth * ratio) / 2;
  const halfH = (markHeight * ratio) / 2;
  let left = 0;
  let right = 0;
  let top = 0;
  let bottom = 0;
  [
    [-halfW, -halfH],
    [halfW, -halfH],
    [halfW, halfH],
    [-halfW, halfH],
  ].forEach(([x, y]) => {
    const rx = x * Math.cos(angle) - y * Math.sin(angle);
    const ry = x * Math.sin(angle) + y * Math.cos(angle);
    left = Math.min(left, rx);
    right = Math.max(right, rx);
    top = Math.min(top, ry);
    bottom = Math.max(bottom, ry);
  });
  const srcLeft = left + realMaxSize / 2;
  const srcTop = top + realMaxSize / 2;
  const srcWidth = Math.max(1, right - left);
  const srcHeight = Math.max(1, bottom - top);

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

function buildCanvasTextTile(options: TextTileOptions): WatermarkTile {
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

  return (
    buildClipsFromContentCanvas(
      content.canvas,
      markWidth,
      markHeight,
      rotate,
      gapX,
      gapY,
      ratio,
    ) ?? toSvg(markWidth, markHeight)
  );
}

function resolveImageMarkSize(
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

function buildDomImageTile(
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

function fillImageTiles(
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

function svgImageFallback(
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

function buildCanvasImageTile(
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

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref && typeof ref === "object") {
    (ref as { current: T | null }).current = value;
  }
}

function normalizeLines(content?: string | string[]): string[] {
  if (Array.isArray(content)) {
    return content
      .flatMap((line) => line.split("\n"))
      .filter((line) => line.length > 0);
  }
  return content ? content.split("\n").filter((line) => line.length > 0) : [];
}

function createWatermarkImage(withCors: boolean): HTMLImageElement {
  const img = new Image();
  img.referrerPolicy = "no-referrer";
  if (withCors) img.crossOrigin = "anonymous";
  return img;
}

const RdsWatermark = ({
  content,
  image,
  width,
  height,
  rotate = DEFAULT_ROTATE,
  gap,
  offset,
  fontSize,
  color,
  opacity = DEFAULT_OPACITY,
  font,
  zIndex,
  disabled = false,
  onRemove,
  children,
  className,
  sx,
  ref,
  ...props
}: RdsWatermarkProps) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const onRemoveRef = useRef(onRemove);
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const [imageTile, setImageTile] = useState<WatermarkTile | null>(null);
  const [textTile, setTextTile] = useState<WatermarkTile | null>(null);
  /** Bumps when light/dark theme vars change so canvas tiles repaint. */
  const [themeEpoch, setThemeEpoch] = useState(0);
  const { mode: colorSchemeMode, systemMode } = useColorScheme();
  const activeColorScheme =
    colorSchemeMode === "system" ? systemMode : colorSchemeMode;

  useEffect(() => {
    onRemoveRef.current = onRemove;
  }, [onRemove]);

  useEffect(() => {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
      return undefined;
    }

    let lastTheme = document.documentElement.getAttribute("data-theme");
    const bumpTheme = () => {
      const nextTheme = document.documentElement.getAttribute("data-theme");
      if (nextTheme === lastTheme) return;
      lastTheme = nextTheme;
      setThemeEpoch((value) => value + 1);
    };

    const observer = new MutationObserver(bumpTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const media =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    const onMedia = () => bumpTheme();
    media?.addEventListener?.("change", onMedia);

    return () => {
      observer.disconnect();
      media?.removeEventListener?.("change", onMedia);
    };
  }, []);

  const gapX = gap?.[0] ?? DEFAULT_GAP;
  const gapY = gap?.[1] ?? DEFAULT_GAP;
  const offsetLeft = offset?.[0] ?? gapX / 2;
  const offsetTop = offset?.[1] ?? gapY / 2;
  const positionLeft = offsetLeft - gapX / 2;
  const positionTop = offsetTop - gapY / 2;

  const resolvedFontSize = fontSize ?? font?.fontSize ?? DEFAULT_FONT_SIZE;
  const resolvedColorProp = color ?? font?.color ?? "default";
  const resolvedFontWeight = font?.fontWeight ?? DEFAULT_FONT_WEIGHT;
  const resolvedFontFamilyProp = font?.fontFamily;
  const resolvedFontStyle = font?.fontStyle ?? "normal";
  const resolvedTextAlign: CanvasTextAlign = font?.textAlign ?? "center";
  const resolvedOpacity = clampOpacity(opacity);
  const lines = useMemo(() => normalizeLines(content), [content]);

  const setHostRef = useCallback((node: HTMLDivElement | null) => {
    setContainerEl(node);
  }, []);

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      assignRef(ref as Ref<HTMLDivElement> | undefined, node);
    },
    [ref],
  );

  const buildTextTileOptions = useCallback(
    (host: HTMLElement | null): TextTileOptions => ({
      lines,
      width,
      height,
      rotate,
      gapX,
      gapY,
      color: resolveWatermarkColor(host, resolvedColorProp),
      fontSize: resolvedFontSize,
      fontWeight: resolvedFontWeight,
      fontFamily: resolveWatermarkFontFamily(host, resolvedFontFamilyProp),
      fontStyle: resolvedFontStyle,
      textAlign: resolvedTextAlign,
    }),
    [
      lines,
      width,
      height,
      rotate,
      gapX,
      gapY,
      resolvedColorProp,
      resolvedFontSize,
      resolvedFontWeight,
      resolvedFontFamilyProp,
      resolvedFontStyle,
      resolvedTextAlign,
    ],
  );

  // Canvas bakes the resolved color — paint immediately, then once more on
  // the next frame after theme CSS vars settle (no artificial delay).
  useEffect(() => {
    if (disabled || image || lines.length === 0) {
      setTextTile(null);
      return undefined;
    }
    if (!containerEl) return undefined;

    let cancelled = false;
    let rafId = 0;

    const paint = () => {
      if (cancelled) return;
      setTextTile(buildCanvasTextTile(buildTextTileOptions(containerEl)));
    };

    const paintNowAndNextFrame = () => {
      paint();
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(paint);
      }
    };

    if (themeEpoch === 0 && typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) paintNowAndNextFrame();
      });
    } else {
      paintNowAndNextFrame();
    }

    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    const onFontsDone = () => paintNowAndNextFrame();
    fonts?.addEventListener?.("loadingdone", onFontsDone);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      fonts?.removeEventListener?.("loadingdone", onFontsDone);
    };
  }, [
    disabled,
    image,
    lines.length,
    containerEl,
    buildTextTileOptions,
    themeEpoch,
    activeColorScheme,
  ]);

  useEffect(() => {
    if (disabled || !image) {
      setImageTile(null);
      return undefined;
    }

    let cancelled = false;
    const imageOptions: ImageTileOptions = {
      image,
      width,
      height,
      rotate,
      gapX,
      gapY,
    };

    const fallbackToText = () => {
      if (cancelled) return;
      if (lines.length === 0) {
        setImageTile(null);
        return;
      }
      setImageTile(buildCanvasTextTile(buildTextTileOptions(containerEl)));
    };

    const hasCanvas =
      typeof document !== "undefined" &&
      Boolean(document.createElement("canvas").getContext?.("2d"));

    if (typeof Image === "undefined" || !hasCanvas) {
      setImageTile(
        svgImageFallback(
          image,
          width ?? DEFAULT_IMAGE_WIDTH,
          height ?? DEFAULT_IMAGE_HEIGHT,
          rotate,
          gapX,
          gapY,
        ),
      );
      return undefined;
    }

    const img = createWatermarkImage(true);
    img.onload = () => {
      if (cancelled) return;
      const canvasTile = buildCanvasImageTile(img, imageOptions);
      setImageTile(canvasTile ?? buildDomImageTile(img, imageOptions));
    };
    img.onerror = () => {
      if (cancelled) return;
      const retry = createWatermarkImage(false);
      retry.onload = () => {
        if (cancelled) return;
        setImageTile(buildDomImageTile(retry, imageOptions));
      };
      retry.onerror = fallbackToText;
      retry.src = image;
    };
    img.src = image;

    return () => {
      cancelled = true;
    };
  }, [
    disabled,
    image,
    lines.length,
    width,
    height,
    rotate,
    gapX,
    gapY,
    containerEl,
    buildTextTileOptions,
  ]);

  const activeTile = disabled ? null : image ? imageTile : textTile;

  useEffect(() => {
    if (!containerEl) return undefined;

    const removeCurrentOverlay = () => {
      if (overlayRef.current?.parentNode === containerEl) {
        containerEl.removeChild(overlayRef.current);
      }
      overlayRef.current = null;
    };

    if (!activeTile) {
      removeCurrentOverlay();
      return undefined;
    }

    let observer: MutationObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let isReapplying = false;

    const layoutImageMarks = (overlay: HTMLDivElement) => {
      if (!activeTile.imageTiles) return;
      fillImageTiles(overlay, activeTile.imageTiles, positionLeft, positionTop);
    };

    const createOverlayElement = () => {
      const overlay = document.createElement("div");
      overlay.className = "rds-watermark__overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.setAttribute("data-rds-watermark", "true");
      overlay.style.pointerEvents = "none";
      overlay.style.userSelect = "none";
      overlay.style.opacity = String(resolvedOpacity);
      overlay.style.zIndex =
        zIndex !== undefined ? String(zIndex) : "var(--rds-z-index-raised)";

      if (activeTile.imageTiles) {
        overlay.style.backgroundImage = "none";
      } else {
        overlay.style.backgroundRepeat = "repeat";
        overlay.style.backgroundImage = `url("${activeTile.dataUrl}")`;
        overlay.style.backgroundSize = `${Math.floor(activeTile.tileWidth)}px ${Math.floor(activeTile.tileHeight)}px`;
        overlay.style.backgroundPosition = `${positionLeft}px ${positionTop}px`;
      }
      return overlay;
    };

    const attachOverlay = () => {
      isReapplying = true;
      observer?.disconnect();
      resizeObserver?.disconnect();
      removeCurrentOverlay();

      const nextOverlay = createOverlayElement();
      overlayRef.current = nextOverlay;
      containerEl.appendChild(nextOverlay);
      layoutImageMarks(nextOverlay);

      observer?.observe(containerEl, { childList: true });
      if (activeTile.imageTiles && typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          const current = overlayRef.current;
          if (current) layoutImageMarks(current);
        });
        resizeObserver.observe(containerEl);
      }
      isReapplying = false;
    };

    if (typeof MutationObserver !== "undefined") {
      observer = new MutationObserver((mutations) => {
        if (isReapplying) return;
        const currentOverlay = overlayRef.current;
        const wasRemoved = mutations.some((mutation) =>
          Array.from(mutation.removedNodes).some(
            (node) => node === currentOverlay,
          ),
        );
        if (
          wasRemoved ||
          (currentOverlay && !containerEl.contains(currentOverlay))
        ) {
          attachOverlay();
          onRemoveRef.current?.();
        }
      });
    }

    attachOverlay();

    return () => {
      observer?.disconnect();
      resizeObserver?.disconnect();
      removeCurrentOverlay();
    };
  }, [
    activeTile,
    containerEl,
    positionLeft,
    positionTop,
    resolvedOpacity,
    zIndex,
  ]);

  return (
    <RdsBox
      {...props}
      ref={setRootRef}
      className={clsx(
        "rds-watermark",
        disabled && "rds-watermark--disabled",
        className,
      )}
      sx={sx}
    >
      <div ref={setHostRef} className="rds-watermark__host">
        {children}
      </div>
    </RdsBox>
  );
};

RdsWatermark.displayName = "RdsWatermark";
export default RdsWatermark;
