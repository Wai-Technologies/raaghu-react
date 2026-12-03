import { useEffect, useRef, type DependencyList, type RefObject } from 'react';
import { isChartDeepEqual, useChartThemeMode } from './chart-utils';
import {
  createChart3DDoughnutScene,
  type Chart3DDoughnutScene,
  type Chart3DDoughnutSceneOptions,
} from './chart-3d-doughnut';

export interface UseChart3DConfig {
  /** Builds the current scene options (called when deps/theme change). */
  buildOptions: () => Chart3DDoughnutSceneOptions;
  /** Runs after mount and every update (e.g. apply CSS size). Must be idempotent. */
  onReady?: (container: HTMLDivElement) => void;
}

export interface UseChart3DResult {
  containerRef: RefObject<HTMLDivElement | null>;
  sceneRef: RefObject<Chart3DDoughnutScene | null>;
}

/**
 * Owns one 3D doughnut scene (Canvas 2D Highcharts-style): create once, update when
 * `deps` or theme mode change, destroy on unmount. Mirrors {@link useChart}.
 */
export function useChart3D(
  config: UseChart3DConfig,
  deps: DependencyList,
): UseChart3DResult {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<Chart3DDoughnutScene | null>(null);
  const appliedDepsRef = useRef<DependencyList | null>(null);
  const themeMode = useChartThemeMode();
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const nextDeps = [...deps, themeMode];
    if (
      sceneRef.current &&
      appliedDepsRef.current &&
      isChartDeepEqual(appliedDepsRef.current, nextDeps)
    ) {
      return;
    }

    const options = configRef.current.buildOptions();
    if (sceneRef.current) {
      sceneRef.current.update(options);
    } else {
      const scene = createChart3DDoughnutScene(options);
      scene.mount(container);
      sceneRef.current = scene;
    }

    configRef.current.onReady?.(container);
    appliedDepsRef.current = nextDeps;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(() => {
      sceneRef.current?.resize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      sceneRef.current?.destroy();
      sceneRef.current = null;
      appliedDepsRef.current = null;
    };
  }, []);

  return { containerRef, sceneRef };
}
