/**
 * Dark-mode detection kept in its own module so lightweight consumers
 * (for example chart utilities) do not pull in the full theme runtime
 * and its token set. Re-exported from `theme-utils` for compatibility.
 */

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
