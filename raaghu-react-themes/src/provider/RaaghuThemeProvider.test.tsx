import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
jest.mock('@mui/material/CssBaseline', () => ({
  __esModule: true,
  default: () => <i data-testid="css-baseline" />,
}));

import { RaaghuThemeProvider, useRaaghuTheme } from './RaaghuThemeProvider';
import { useTheme } from '@mui/material/styles';
import { lightTheme } from '../mui/light.theme';
import { readStoredRaaghuThemeMode, THEME_STORAGE_KEY } from './theme-utils';

function ModeProbe() {
  const { mode } = useRaaghuTheme();
  return <span data-testid="mode">{mode}</span>;
}

describe('RaaghuThemeProvider initial mode (CMP-11 / POT-02)', () => {
  const originalLocalStorage = window.localStorage;

  afterEach(() => {
    Object.defineProperty(window, 'localStorage', { value: originalLocalStorage, configurable: true });
    originalLocalStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('respects defaultMode on first visit (nothing stored)', () => {
    const { getByTestId } = render(
      <RaaghuThemeProvider defaultMode="dark">
        <ModeProbe />
      </RaaghuThemeProvider>,
    );
    expect(getByTestId('mode')).toHaveTextContent('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('prefers a stored preference over defaultMode', () => {
    originalLocalStorage.setItem(THEME_STORAGE_KEY, 'light');
    const { getByTestId } = render(
      <RaaghuThemeProvider defaultMode="dark">
        <ModeProbe />
      </RaaghuThemeProvider>,
    );
    expect(getByTestId('mode')).toHaveTextContent('light');
  });

  it('does not throw when localStorage access throws', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
      clear: () => undefined,
      key: () => null,
      length: 0,
    };
    Object.defineProperty(window, 'localStorage', { value: throwingStorage, configurable: true });

    expect(readStoredRaaghuThemeMode('dark')).toBe('dark');

    const { getByTestId } = render(
      <RaaghuThemeProvider defaultMode="dark">
        <ModeProbe />
      </RaaghuThemeProvider>,
    );
    expect(getByTestId('mode')).toHaveTextContent('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('does not write to the DOM during render (initializer is pure)', () => {
    const setAttributeSpy = jest.spyOn(document.documentElement, 'setAttribute');
    let writesDuringRender = -1;
    function RenderProbe() {
      writesDuringRender = setAttributeSpy.mock.calls.length;
      return null;
    }
    render(
      <RaaghuThemeProvider defaultMode="dark">
        <RenderProbe />
      </RaaghuThemeProvider>,
    );
    expect(writesDuringRender).toBe(0);
    expect(setAttributeSpy).toHaveBeenCalledWith('data-theme', 'dark');
    setAttributeSpy.mockRestore();
  });
});

describe('RaaghuThemeProvider theme / baseline / brand palette (TOK-03)', () => {
  function PaletteProbe() {
    const theme = useTheme();
    return (
      <>
        <span data-testid="primary">{theme.palette.primary.main}</span>
        <span data-testid="primary-light">{theme.palette.primary.light}</span>
        <span data-testid="secondary">{theme.palette.secondary.main}</span>
        <span data-testid="radius">{String(theme.shape.borderRadius)}</span>
      </>
    );
  }

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('deep-merges the theme prop into the MUI theme', () => {
    const { getByTestId } = render(
      <RaaghuThemeProvider defaultMode="light" theme={{ shape: { borderRadius: 99 } }}>
        <PaletteProbe />
      </RaaghuThemeProvider>,
    );
    expect(getByTestId('radius')).toHaveTextContent('99');
    expect(getByTestId('primary').textContent).toBe(lightTheme.palette.primary.main);
  });

  it('derives primary/secondary palette from literal brandOverrides', () => {
    const { getByTestId } = render(
      <RaaghuThemeProvider
        defaultMode="light"
        brandOverrides={{ '--rds-primary-main': '#ff6600', '--rds-secondary-main': '#00aa55' }}
      >
        <PaletteProbe />
      </RaaghuThemeProvider>,
    );
    expect(getByTestId('primary')).toHaveTextContent('#ff6600');
    expect(getByTestId('secondary')).toHaveTextContent('#00aa55');
    expect(getByTestId('primary-light').textContent).not.toBe(lightTheme.palette.primary.light);
  });

  it('ignores var() brand overrides and leaves the palette unchanged', () => {
    const { getByTestId } = render(
      <RaaghuThemeProvider defaultMode="light" brandOverrides={{ '--rds-primary-main': 'var(--brand)' }}>
        <PaletteProbe />
      </RaaghuThemeProvider>,
    );
    expect(getByTestId('primary').textContent).toBe(lightTheme.palette.primary.main);
  });

  it('renders CssBaseline by default and skips it with disableCssBaseline', () => {
    const { queryByTestId, unmount } = render(
      <RaaghuThemeProvider defaultMode="light">
        <span />
      </RaaghuThemeProvider>,
    );
    expect(queryByTestId('css-baseline')).not.toBeNull();
    unmount();
    const off = render(
      <RaaghuThemeProvider defaultMode="light" disableCssBaseline>
        <span />
      </RaaghuThemeProvider>,
    );
    expect(off.queryByTestId('css-baseline')).toBeNull();
  });
});
