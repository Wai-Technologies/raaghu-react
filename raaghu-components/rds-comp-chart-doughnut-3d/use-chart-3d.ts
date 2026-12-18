import { useEffect, useRef, type DependencyList, type RefObject } from 'react';
import { isChartDeepEqual, useChartThemeMode } from '../chart-shared/chart-utils';
import {
  createChart3DDoughnutScene,
  type Chart3DDoughnutScene,
  type Chart3DDoughnutSceneOptions,
} from './chart-3d-doughnut';

/**
 * Owns one 3D doughnut scene: create once, update when `deps` or the theme mode change,
 * destroy on unmount. Mirrors {@link useChart}.
 */
export function useChart3D(
  buildOptions: () => Chart3DDoughnutSceneOptions,
  deps: DependencyList,
): RefObject<HTMLDivElement | null> {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<Chart3DDoughnutScene | null>(null);
  const appliedDepsRef = useRef<DependencyList | null>(null);
  const themeMode = useChartThemeMode();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const nextDeps = [...deps, themeMode];
    if (sceneRef.current && appliedDepsRef.current && isChartDeepEqual(appliedDepsRef.current, nextDeps)) {
      return;
    }

    const options = buildOptions();
    if (sceneRef.current) {
      sceneRef.current.update(options);
    } else {
      sceneRef.current = createChart3DDoughnutScene(options);
      sceneRef.current.mount(container);
    }
    appliedDepsRef.current = nextDeps;
  });

  useEffect(() => {
    const container = containerRef.current;
    const observer =
      container && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => sceneRef.current?.resize())
        : null;
    if (container) observer?.observe(container);
    return () => {
      observer?.disconnect();
      sceneRef.current?.destroy();
      sceneRef.current = null;
      appliedDepsRef.current = null;
    };
  }, []);

  return containerRef;
}
