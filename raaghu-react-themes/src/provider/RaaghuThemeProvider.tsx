import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeProvider, createTheme, type ThemeOptions } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { darkTheme } from '../mui/dark.theme';
import { lightTheme } from '../mui/light.theme';
import { brandPaletteFromOverrides } from '../mui/palette';
import {
  applyRaaghuTheme,
  getRaaghuThemeMode,
  prefersDarkColorScheme,
  readStoredRaaghuThemeMode,
  resolveEffectiveMode,
  type RaaghuThemeMode,
  type RdsBrandOverrides,
} from './theme-utils';

/** `useLayoutEffect` in the browser, `useEffect` on the server (avoids the SSR warning). */
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface RaaghuThemeProviderProps {
  children: ReactNode;
  /** Controlled theme mode */
  mode?: RaaghuThemeMode;
  /** Initial mode when uncontrolled (defaults to stored preference or system) */
  defaultMode?: RaaghuThemeMode;
  /** When true, reads localStorage / prefers-color-scheme on mount */
  initializeOnMount?: boolean;
  onModeChange?: (mode: RaaghuThemeMode) => void;
  /**
   * Optional white-label / brand overrides applied on top of the base token set.
   * Keys must be valid `--rds-*` CSS variable names.
   *
   * @example
   * <RaaghuThemeProvider brandOverrides={{ '--rds-primary-main': '#FF6600' }}>
   *   <App />
   * </RaaghuThemeProvider>
   */
  brandOverrides?: RdsBrandOverrides;
  /** Optional MUI theme options deep-merged over the Raaghu theme. */
  theme?: ThemeOptions;
  /** When true, `CssBaseline` is not rendered. Defaults to false. */
  disableCssBaseline?: boolean;
}

/**
 * Industry-standard theme root: syncs MUI ThemeProvider with Raaghu CSS custom properties.
 *
 * Usage:
 * ```tsx
 * import 'raaghu-react-themes/src/styles/index.scss';
 * import { RaaghuThemeProvider } from 'raaghu-react-themes';
 *
 * <RaaghuThemeProvider>
 *   <App />
 * </RaaghuThemeProvider>
 * ```
 */
export function RaaghuThemeProvider({
  children,
  mode: controlledMode,
  defaultMode = 'system',
  initializeOnMount = true,
  onModeChange,
  brandOverrides,
  theme: themeOptions,
  disableCssBaseline = false,
}: Readonly<RaaghuThemeProviderProps>) {
  const isControlled = controlledMode !== undefined;
  // Pure initializer: reads the stored preference (falling back to `defaultMode`)
  // without writing to the DOM; the layout effect below applies the theme.
  const [internalMode, setInternalMode] = useState<RaaghuThemeMode>(() =>
    !isControlled && initializeOnMount && typeof window !== 'undefined'
      ? readStoredRaaghuThemeMode(defaultMode)
      : defaultMode,
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? prefersDarkColorScheme() : false,
  );
  const mode = controlledMode ?? internalMode;

  const brandOverridesKey = brandOverrides ? JSON.stringify(brandOverrides) : '';
  const stableBrandOverrides = useMemo<RdsBrandOverrides | undefined>(
    () => (brandOverridesKey ? JSON.parse(brandOverridesKey) : undefined),
    [brandOverridesKey],
  );

  useIsomorphicLayoutEffect(() => {
    applyRaaghuTheme(mode, stableBrandOverrides, { persist: !isControlled });
  }, [mode, systemPrefersDark, stableBrandOverrides, isControlled]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      setSystemPrefersDark(prefersDarkColorScheme());
    };

    setSystemPrefersDark(prefersDarkColorScheme());
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const effectiveMode = mode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : resolveEffectiveMode(mode);
  const muiTheme = useMemo(() => {
    const base = effectiveMode === 'dark' ? darkTheme : lightTheme;
    const brand = brandPaletteFromOverrides(stableBrandOverrides);
    if (!brand && !themeOptions) return base;
    const palette: Record<string, unknown> = {};
    (['primary', 'secondary'] as const).forEach((slot) => {
      const colors = brand?.[slot];
      if (colors?.main) {
        palette[slot] = { ...base.palette.augmentColor({ color: { main: colors.main }, name: slot }), ...colors };
      }
    });
    return createTheme(base, { palette }, themeOptions ?? {});
  }, [effectiveMode, stableBrandOverrides, themeOptions]);

  const setMode = useCallback(
    (next: RaaghuThemeMode) => {
      if (!isControlled) {
        setInternalMode(next);
      }
      onModeChange?.(next);
    },
    [isControlled, onModeChange],
  );

  const contextValue = useMemo(
    () => ({
      mode,
      setMode,
      toggleMode: () => {
        const next = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
        setMode(next);
      },
      isDark: effectiveMode === 'dark',
    }),
    [mode, effectiveMode, setMode],
  );

  return (
    <RaaghuThemeContext.Provider value={contextValue}>
      <ThemeProvider theme={muiTheme}>
        {!disableCssBaseline && <CssBaseline />}
        {children}
      </ThemeProvider>
    </RaaghuThemeContext.Provider>
  );
}

interface RaaghuThemeContextValue {
  mode: RaaghuThemeMode;
  setMode: (mode: RaaghuThemeMode) => void;
  toggleMode: () => void;
  isDark: boolean;
}

const RaaghuThemeContext = React.createContext<RaaghuThemeContextValue | null>(null);

export function useRaaghuTheme(): RaaghuThemeContextValue {
  const ctx = React.useContext(RaaghuThemeContext);
  if (!ctx) {
    return {
      mode: getRaaghuThemeMode(),
      setMode: applyRaaghuTheme,
      toggleMode: () => applyRaaghuTheme(getRaaghuThemeMode() === 'light' ? 'dark' : 'light'),
      isDark: getRaaghuThemeMode() === 'dark',
    };
  }
  return ctx;
}

