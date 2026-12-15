import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { useStore } from "@react-three/fiber";

export type CanvasStore = ReturnType<typeof useStore>;

export function CanvasStoreBridge({ onStore }: { onStore: (store: CanvasStore | null) => void }) {
  const store = useStore();
  useLayoutEffect(() => {
    onStore(store);
    return () => onStore(null);
  }, [store, onStore]);
  return null;
}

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
