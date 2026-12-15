import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import clsx from "clsx";
import RdsBox, { type RdsBoxProps } from "../rds-box/rds-box";
import {
  DEFAULT_FONT_SIZE,
  DEFAULT_FONT_WEIGHT,
  DEFAULT_GAP,
  DEFAULT_IMAGE_HEIGHT,
  DEFAULT_IMAGE_WIDTH,
  DEFAULT_OPACITY,
  DEFAULT_ROTATE,
  MASK_INK,
  applyOverlayPresentation,
  buildCanvasImageTile,
  buildCanvasTextTile,
  buildDomImageTile,
  clampOpacity,
  createWatermarkImage,
  fillImageTiles,
  resolveWatermarkColorCss,
  resolveWatermarkFontFamily,
  svgImageFallback,
  type ImageTileOptions,
  type TextTileOptions,
  type WatermarkTile,
} from "./rds-watermark-tiles";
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

/** Font overrides for text watermarks. */
export interface RdsWatermarkFont {
  /** Theme token name or CSS color. Falls back to the root `color` prop. */
  color?: RdsWatermarkColor;
  /** Font size in px. Falls back to the root `fontSize` prop. */
  fontSize?: number;
  /** CSS font-weight. @default 400 */
  fontWeight?: "normal" | "lighter" | "bold" | "bolder" | number;
  /** CSS font-family. Defaults to `--rds-font-family-base`. */
  fontFamily?: string;
  /** CSS font-style. @default 'normal' */
  fontStyle?: "none" | "normal" | "italic" | "oblique";
  /** Canvas text alignment. @default 'center' */
  textAlign?: CanvasTextAlign;
}

/** Props for {@link RdsWatermark}. */
export interface RdsWatermarkProps
  extends Omit<RdsBoxProps, "content" | "color" | "ref"> {
  /** Watermark text (string or lines). Used when there is no loaded `image` tile. */
  content?: string | string[];
  /** Image URL for the watermark mark. Falls back to `content` if loading fails. */
  image?: string;
  /** Mark width in px. */
  width?: number;
  /** Mark height in px. */
  height?: number;
  /**
   * Rotation in degrees.
   * @default -22
   */
  rotate?: number;
  /** Horizontal and vertical gap between marks `[x, y]` in px. @default [100, 100] */
  gap?: [number, number];
  /** Offset of the first mark from the top-left `[x, y]` in px. */
  offset?: [number, number];
  /** Text size in px when using `content`. @default 16 */
  fontSize?: number;
  /** Theme token name or CSS color for text watermarks. @default 'default' */
  color?: RdsWatermarkColor;
  /**
   * Overlay opacity (0–1).
   * @default 0.15
   */
  opacity?: number;
  /** Font overrides for text watermarks. */
  font?: RdsWatermarkFont;
  /** Overlay stacking order. Defaults to `--rds-z-index-raised`. */
  zIndex?: number;
  /**
   * Hide the watermark without unmounting children.
   * @default false
   */
  disabled?: boolean;
  /** Called when a removed overlay is re-applied (tamper detection). */
  onRemove?: () => void;
  /** Content rendered under the watermark overlay. */
  children?: ReactNode;
  /** Ref forwarded to the root {@link RdsBox}. */
  ref?: Ref<HTMLDivElement>;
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

/**
 * Page watermark with text or image tiling, Raaghu theming, and a
 * tamper-resistant imperative overlay.
 */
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

  useEffect(() => {
    onRemoveRef.current = onRemove;
  }, [onRemove]);

  const gapX = gap?.[0] ?? DEFAULT_GAP;
  const gapY = gap?.[1] ?? DEFAULT_GAP;
  const offsetLeft = offset?.[0] ?? gapX / 2;
  const offsetTop = offset?.[1] ?? gapY / 2;
  const positionLeft = offsetLeft - gapX / 2;
  const positionTop = offsetTop - gapY / 2;

  const resolvedFontSize = fontSize ?? font?.fontSize ?? DEFAULT_FONT_SIZE;
  const resolvedColorProp = color ?? font?.color ?? "default";
  const resolvedColorCss = resolveWatermarkColorCss(resolvedColorProp);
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
      assignRef(ref, node);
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
      // Shape only — overlay `background-color` + mask tint the mark live.
      color: MASK_INK,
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
      resolvedFontSize,
      resolvedFontWeight,
      resolvedFontFamilyProp,
      resolvedFontStyle,
      resolvedTextAlign,
    ],
  );

  // Keep a text tile ready whenever content exists so a failed image can fall back.
  useEffect(() => {
    if (disabled || lines.length === 0) {
      setTextTile(null);
      return undefined;
    }
    if (!containerEl) return undefined;

    let cancelled = false;

    const paint = () => {
      if (cancelled) return;
      setTextTile(buildCanvasTextTile(buildTextTileOptions(containerEl)));
    };

    paint();

    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (fonts?.ready) {
      void fonts.ready.then(() => {
        if (!cancelled) paint();
      });
    }
    const onFontsDone = () => paint();
    fonts?.addEventListener?.("loadingdone", onFontsDone);

    return () => {
      cancelled = true;
      fonts?.removeEventListener?.("loadingdone", onFontsDone);
    };
  }, [disabled, lines.length, containerEl, buildTextTileOptions]);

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
      // Clear the image slot so `content` text (if any) can show via activeTile.
      retry.onerror = () => {
        if (!cancelled) setImageTile(null);
      };
      retry.src = image;
    };
    img.src = image;

    return () => {
      cancelled = true;
    };
  }, [disabled, image, width, height, rotate, gapX, gapY]);

  // Prefer a loaded image tile; otherwise use text content.
  const activeTile = disabled ? null : (imageTile ?? textTile);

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
      applyOverlayPresentation(overlay, {
        tile: activeTile,
        positionLeft,
        positionTop,
        colorCss: resolvedColorCss,
        opacity: resolvedOpacity,
        zIndex,
      });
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
    resolvedColorCss,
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
      <RdsBox ref={setHostRef} className="rds-watermark__host">
        {children}
      </RdsBox>
    </RdsBox>
  );
};

RdsWatermark.displayName = "RdsWatermark";
export default RdsWatermark;
