import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import remarkGfm from 'remark-gfm';
import ts from 'typescript';
import type { StorybookConfig } from '@storybook/react-vite';
import type { InlineConfig } from 'vite';

// `storybook build` (npm run build-storybook) vs `storybook dev` / vitest.
const isStaticStorybookBuild = process.argv.includes('build');

const WRAPPER_SYMBOLS = ['default', '__function', 'displayName', 'FC', 'FunctionComponent', 'ForwardRefExoticComponent', 'MemoExoticComponent'];

const resolveComponentName = (exp: ts.Symbol, source: ts.SourceFile): string | false => {
  if (!WRAPPER_SYMBOLS.includes(exp.getName())) return false;
  for (const statement of source.statements) {
    if (ts.isExportAssignment(statement) && ts.isIdentifier(statement.expression)) return statement.expression.text;
    if (ts.isFunctionDeclaration(statement) && ts.getCombinedModifierFlags(statement) & ts.ModifierFlags.Default) {
      return statement.name?.text ?? false;
    }
  }
  return false;
};

const config: StorybookConfig = {
  stories: [
    '../stories/Introduction.mdx',
    '../stories/**/*.mdx',
    "../raaghu-elements/**/*.stories.@(js|jsx|ts|tsx)",
    "../raaghu-components/!(rds-comp-grid|rds-comp-tree-structure|rds-comp-date-and-time-picker|rds-comp-custom-tree-grid)/**/*.stories.@(js|jsx|ts|tsx)",
    "../raaghu-layouts/**/*.stories.@(js|jsx|ts|tsx)",
  ],
  addons: [
    {
      name: getAbsolutePath("@storybook/addon-docs"),
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
    getAbsolutePath("@storybook/addon-a11y"),
    // Dev/test-only addons. Istanbul-instrumenting every module in a production build
    // pushed `storybook build` past the heap limit in CI, so skip them there.
    ...(isStaticStorybookBuild
      ? []
      : [
          getAbsolutePath("@storybook/addon-coverage"),
          getAbsolutePath("@storybook/addon-mcp"),
          getAbsolutePath("@storybook/addon-vitest"),
        ]),
  ],
  framework: {
    name: getAbsolutePath("@storybook/react-vite"),
    options: {},
  },
  staticDirs: [{ from: '../.storybook/public', to: '/' }],
  typescript: {
    check: false,
    reactDocgen: 'react-docgen-typescript',
    reactDocgenTypescriptOptions: {
      tsconfigPath: 'tsconfig.json',
      shouldExtractLiteralValuesFromEnum: true,
      shouldRemoveUndefinedFromOptional: true,
      componentNameResolver: resolveComponentName,
      propFilter: (prop) => {
        if ((prop.tags && 'deprecated' in prop.tags) || /(^|\n)\s*@deprecated\b/.test(prop.description ?? '')) return false;
        const files = [...(prop.declarations ?? []), ...(prop.parent ? [prop.parent] : [])].map((d) => d.fileName);
        return files.some((file) => !/node_modules/.test(file));
      },
      exclude: ['**/*.test.tsx', '**/*.spec.tsx', '**/*.test.ts', '**/*.spec.ts'],
    },
  },
  async viteFinal(config: InlineConfig) {
    const reactPath = fileURLToPath(new URL('../node_modules/react', import.meta.url));
    const reactDomPath = fileURLToPath(new URL('../node_modules/react-dom', import.meta.url));
    return {
      ...config,
      esbuild: { ...config.esbuild, keepNames: true },
      resolve: {
        ...config.resolve,
        dedupe: [...new Set([...(config.resolve?.dedupe ?? []), 'react', 'react-dom', '@emotion/react'])],
        alias: {
          ...(typeof config.resolve?.alias === 'object' ? config.resolve.alias : {}),
          react: reactPath,
          'react-dom': reactDomPath,
          'react/jsx-runtime': fileURLToPath(new URL('../node_modules/react/jsx-runtime.js', import.meta.url)),
          'react/jsx-dev-runtime': fileURLToPath(new URL('../node_modules/react/jsx-dev-runtime.js', import.meta.url)),
        },
      },
      optimizeDeps: {
        ...config.optimizeDeps,
        include: [
          ...(config.optimizeDeps?.include ?? []),
          'react',
          'react-dom',
          'react/jsx-runtime',
          '@mui/material',
          '@mui/material/styles',
          '@mui/material/Box',
          '@mui/material/CssBaseline',
          '@mui/material/FormControl',
          '@mui/material/Grid',
          '@mui/material/IconButton',
          '@mui/material/ImageList',
          '@mui/material/ImageListItem',
          '@mui/material/ListItemText',
          '@mui/material/Menu',
          '@mui/material/MenuItem',
          '@mui/material/Radio',
          '@mui/material/Select',
          '@mui/material/SvgIcon',
          '@mui/material/Typography',
          '@mui/lab',
          '@mui/lab/Timeline',
        ],
      },
      css: {
        ...config.css,
        preprocessorOptions: {
          ...config.css?.preprocessorOptions,
          scss: {
            ...config.css?.preprocessorOptions?.scss,
            api: 'modern',
          },
        },
      },
    };
  },
};

export default config;

function getAbsolutePath(value: string): any {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
