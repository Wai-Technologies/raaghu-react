import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { RaaghuThemeProvider, useRaaghuTheme } from './RaaghuThemeProvider';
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
