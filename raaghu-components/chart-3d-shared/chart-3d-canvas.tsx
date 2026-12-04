import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { useStore } from "@react-three/fiber";

/** The React Three Fiber store of the canvas. */
export type CanvasStore = ReturnType<typeof useStore>;

/** Passes the canvas store up to the chart so it can size the canvas before paint. Renders nothing. */
export function CanvasStoreBridge({ onStore }: { onStore: (store: CanvasStore | null) => void }) {
  const store = useStore();
  useLayoutEffect(() => {
    onStore(store);
    return () => onStore(null);
  }, [store, onStore]);
  return null;
}

/**
 * Keeps the canvas the size of its chart area. React Three Fiber measures the area one frame late, so when the
 * area changes size (a new `size`, `height`, `width` or class) this sizes the canvas before paint, avoiding a
 * stretched frame. Pass a key that changes whenever the area's size can change, and give the returned callback
 * to {@link CanvasStoreBridge}.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useCanvasResizeSync(areaRef: RefObject<HTMLDivElement | null>, resizeKey: string) {
  const storeRef = useRef<CanvasStore | null>(null);
  const handleStore = useCallback((store: CanvasStore | null) => {
    storeRef.current = store;
  }, []);

  useLayoutEffect(() => {
    const wrapper = areaRef.current?.firstElementChild;
    const store = storeRef.current;
    if (!store || !(wrapper instanceof HTMLElement)) return;
    const box = wrapper.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) store.getState().setSize(box.width, box.height);
  }, [areaRef, resizeKey]);

  return handleStore;
}
