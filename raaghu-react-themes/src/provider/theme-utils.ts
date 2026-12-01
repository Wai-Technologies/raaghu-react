/**
 * Canonical theme utilities for Raaghu Design System.
 * Single source for DOM theme state — used by RaaghuThemeProvider,
 * Storybook, chart-utils, and client applications.
 */

import { injectTokens, type RdsBrandOverrides } from '../../tokens/build-rds-css-vars';

/**
 * Supported theme modes for the Raaghu Design System.
 *
 * - `'light'`  — always light, ignores OS preference
 * - `'dark'`   — always dark, ignores OS preference
 * - `'system'` — follows the OS/browser `prefers-color-scheme` automatically
 */
export type RaaghuThemeMode = 'light' | 'dark' | 'system';

/**
 * Reads OS dark-mode preference. Checks parent/top windows so embedded
 * contexts (e.g. Storybook preview iframes) inherit the host preference.
 */
export function prefersDarkColorScheme(): boolean {
  if (typeof window === 'undefined') return false;

  const candidates: Window[] = [window];

  try {
    if (window.parent && window.parent !== window) {
      candidates.push(window.parent);
    }
  } catch {
    // Cross-origin parent — ignore.
  }

  try {
    if (window.top && window.top !== window) {
      candidates.push(window.top);
    }
  } catch {
    // Cross-origin top — ignore.
  }

  const seen = new Set<Window>();
  for (const candidate of candidates) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);

    try {
      if (candidate.matchMedia?.('(prefers-color-scheme: dark)')?.matches) {
        return true;
      }
    } catch {
      // Ignore inaccessible frames.
    }
  }

  return false;
}

/**
 * Resolves `'system'` to the actual effective mode by reading
 * `prefers-color-scheme`. `'light'` and `'dark'` are returned as-is.
 */
export function resolveEffectiveMode(mode: RaaghuThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  return prefersDarkColorScheme() ? 'dark' : 'light';
}

export interface ApplyRaaghuThemeOptions {
  /** When false, skips writing to localStorage (useful in Storybook). */
  persist?: boolean;
}

export { type RdsBrandOverrides };

export const THEME_STORAGE_KEY = 'raaghu-theme';

/** CSS classes applied to document.body when a theme is active */
const RAAGHU_THEME_BODY_CLASSES = {
  light: ['light-theme', 'theme-light'],
  dark: ['dark-theme', 'theme-dark'],
} as const;

/**
 * Returns true when the document is in dark mode.
 * Checks data-theme and legacy body/html class patterns.
 */
export function isDarkMode(): boolean {
  if (typeof document === 'undefined') return false;

  const htmlTheme = document.documentElement.getAttribute('data-theme');
  const bodyTheme = document.body.getAttribute('data-theme');

  return (
    htmlTheme === 'dark' ||
    bodyTheme === 'dark' ||
    document.documentElement.classList.contains('rds-theme--dark') ||
    document.body.classList.contains('dark-theme') ||
    document.body.classList.contains('theme-dark') ||
    document.documentElement.classList.contains('theme-dark')
  );
}

/**
 * Applies theme to the DOM so runtime --rds-* tokens and MUI stay in sync.
 *
 * @param mode - `'light'`, `'dark'`, or `'system'` (follows OS preference).
 * @param overrides - Optional brand overrides applied on top of the base token set.
 */
export function applyRaaghuTheme(
  mode: RaaghuThemeMode,
  overrides?: RdsBrandOverrides,
  options?: ApplyRaaghuThemeOptions,
): void {
  if (typeof document === 'undefined') return;

  const effectiveMode = resolveEffectiveMode(mode);
  const isDark = effectiveMode === 'dark';

  document.documentElement.setAttribute('data-theme', effectiveMode);
  document.documentElement.classList.toggle('rds-theme--dark', isDark);
  document.documentElement.classList.toggle('theme-dark', isDark);
  document.documentElement.classList.toggle('theme-light', !isDark);

  const allBodyClasses = [
    ...RAAGHU_THEME_BODY_CLASSES.light,
    ...RAAGHU_THEME_BODY_CLASSES.dark,
  ];
  document.body.classList.remove(...allBodyClasses);
  document.body.classList.add(
    ...(isDark ? RAAGHU_THEME_BODY_CLASSES.dark : RAAGHU_THEME_BODY_CLASSES.light),
  );

  if (options?.persist !== false) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
      }
    } catch {
      // Storage blocked (sandboxed iframe, privacy mode, quota) — theme still applies.
    }
  }

  injectTokens(effectiveMode, overrides);
}

export function getRaaghuThemeMode(): RaaghuThemeMode {
  if (typeof document === 'undefined') return 'light';
  const htmlTheme = document.documentElement.getAttribute('data-theme');
  if (htmlTheme === 'dark' || htmlTheme === 'light') {
    return htmlTheme;
  }
  return isDarkMode() ? 'dark' : 'light';
}

/**
 * Reads the stored theme preference without touching the DOM (pure; safe in
 * render / `useState` initializers). Returns `fallback` when nothing valid is
 * stored or when storage is unavailable or throws.
 */
export function readStoredRaaghuThemeMode(
  fallback: RaaghuThemeMode = 'system',
): RaaghuThemeMode {
  let stored: string | null = null;
  try {
    stored = typeof localStorage !== 'undefined' ? localStorage.getItem(THEME_STORAGE_KEY) : null;
  } catch {
    stored = null;
  }

  return stored === 'dark' || stored === 'light' || stored === 'system' ? stored : fallback;
}

/**
 * Initializes theme from localStorage or system preference and applies it to the DOM.
 * Returns `fallback` (default `'system'`) when no stored preference exists.
 */
export function initializeRaaghuTheme(fallback: RaaghuThemeMode = 'system'): RaaghuThemeMode {
  const mode = readStoredRaaghuThemeMode(fallback);
  applyRaaghuTheme(mode);
  return mode;
}
