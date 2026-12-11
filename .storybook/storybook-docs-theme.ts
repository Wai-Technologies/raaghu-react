import React, { Component, useEffect, useState, type ReactNode } from 'react';
import {
  AnchorMdx,
  CodeOrSourceMdx,
  Docs,
  DocsContainer,
  HeadersMdx,
  type DocsContainerProps,
} from '@storybook/addon-docs/blocks';
import { MDXProvider } from '@storybook/addon-docs/mdx-react-shim';
import { renderElement, unmountElement } from '@storybook/react-dom-shim';
import { create, themes } from 'storybook/theming/create';
import {
  getStorybookThemeFromUrl,
  resolveEffectiveMode,
  type RaaghuThemeMode,
} from '../raaghu-react-themes/src/provider/theme-utils';
import { raaghuDarkChrome } from './storybook-palette';

/** Storybook docs theme aligned with Raaghu dark surfaces. */
export const raaghuDocsDark = create({
  ...themes.dark,
  ...raaghuDarkChrome,
});

export const raaghuDocsLight = create({
  ...themes.light,
});

export function getDocsTheme(mode: RaaghuThemeMode = 'system') {
  return resolveEffectiveMode(mode) === 'dark' ? raaghuDocsDark : raaghuDocsLight;
}

function parseThemeMode(value: unknown): RaaghuThemeMode | null {
  if (value === 'light' || value === 'dark' || value === 'system') return value;
  return null;
}

/** Toolbar global wins over the system theme captured when the preview module loads. */
function themeFromDocsContext(context: DocsContainerProps['context']): RaaghuThemeMode {
  try {
    const story = context.storyById();
    const fromGlobals = parseThemeMode(context.getStoryContext(story).globals?.theme);
    if (fromGlobals) return fromGlobals;
  } catch {
    // Docs can render before a primary story is attached.
  }
  return getStorybookThemeFromUrl() ?? 'system';
}

export function RaaghuDocsContainer({ children, context }: DocsContainerProps) {
  const [mode, setMode] = useState<RaaghuThemeMode>(() => themeFromDocsContext(context));

  useEffect(() => {
    const sync = (event?: { globals?: Record<string, unknown> }) => {
      setMode(parseThemeMode(event?.globals?.theme) ?? themeFromDocsContext(context));
    };
    sync();
    context.channel.on('globalsUpdated', sync);
    return () => {
      context.channel.off('globalsUpdated', sync);
    };
  }, [context]);

  return React.createElement(DocsContainer, { context, theme: getDocsTheme(mode) }, children);
}

class DocsErrorBoundary extends Component<{ showException: (err: Error) => void; children?: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err: Error) {
    this.props.showException(err);
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

const docsKeys = new WeakMap<object, number>();
let nextDocsKey = 0;
const docsKeyFor = (context: object) => {
  if (!docsKeys.has(context)) docsKeys.set(context, (nextDocsKey += 1));
  return docsKeys.get(context);
};

/**
 * Same as Storybook's DocsRenderer, but keeps the docs tree mounted when the docs page
 * re-renders (e.g. on a theme/globals change). Storybook's renderer uses
 * `key={Math.random()}`, which remounts every story while they are re-rendering for the
 * new globals; its teardown then gives up and calls `location.reload()`, so the whole
 * Docs page reloaded on every light/dark switch. The key now only changes when a
 * different docs page (a new docs context) is rendered.
 */
export class RaaghuDocsRenderer {
  render = (
    context: DocsContainerProps['context'],
    docsParameter: Record<string, unknown> & { components?: Record<string, unknown> },
    element: HTMLElement,
  ) => {
    const components = { code: CodeOrSourceMdx, a: AnchorMdx, ...HeadersMdx, ...docsParameter?.components };
    return new Promise<void>((resolve, reject) => {
      renderElement(
        React.createElement(
          DocsErrorBoundary,
          { showException: reject, key: docsKeyFor(context) },
          React.createElement(
            MDXProvider,
            { components } as React.ComponentProps<typeof MDXProvider>,
            React.createElement(Docs, { context, docsParameter } as React.ComponentProps<typeof Docs>),
          ),
        ),
        element,
      ).then(() => resolve());
    });
  };

  unmount = (element: HTMLElement) => {
    unmountElement(element);
  };
}
