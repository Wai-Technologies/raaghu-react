import storybook from "eslint-plugin-storybook";

import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { globalIgnores } from 'eslint/config'

/** Forbids Bootstrap utility class names in className (RDS-069): use MUI Stack/Box or rds-* classes. */
const BOOTSTRAP_CLASS = new RegExp(
  '^(' +
    [
      'd-(flex|block|inline|inline-block|none|grid)',
      'row', 'col', 'col-\\d+', 'col-(sm|md|lg|xl|xxl)(-\\d+)?', 'container', 'container-fluid',
      'flex-(row|column)(-reverse)?',
      'justify-content-(start|end|center|between|around|evenly)',
      'align-(items|self)-(start|end|center|baseline|stretch)',
      '[mp][tblrxy]?-[0-5]', '[mp][tblrxy]?-auto', '(mb|mt|ms|me|ps|pe|pt|pb)-\\d+',
      'text-(start|end|center|left|right|justify|lowercase|uppercase|capitalize)',
      'fw-(bold|bolder|normal|light|lighter)',
      '[wh]-(\\d+|auto)', 'm[wh]-\\d+',
    ].join('|') +
    ')$'
);
const noBootstrapClasses = {
  meta: {
    type: 'problem',
    docs: { description: 'Forbid Bootstrap utility class names' },
    messages: { bootstrapClass: 'Bootstrap utility class "{{className}}" is forbidden. Use MUI Stack, Box, or rds-* classes instead.' },
    schema: [],
  },
  create(context) {
    const check = (node, value) => {
      if (typeof value !== 'string') return;
      for (const className of value.split(/\s+/)) {
        if (BOOTSTRAP_CLASS.test(className)) context.report({ node, messageId: 'bootstrapClass', data: { className } });
      }
    };
    return {
      JSXAttribute(node) {
        if (node.name.name !== 'className' || !node.value) return;
        if (node.value.type === 'Literal') return check(node.value, node.value.value);
        const expr = node.value.type === 'JSXExpressionContainer' ? node.value.expression : null;
        if (expr?.type === 'Literal') check(expr, expr.value);
        if (expr?.type === 'TemplateLiteral') expr.quasis.forEach((quasi) => check(quasi, quasi.value.cooked));
      },
    };
  },
};

export default tseslint.config([
  globalIgnores(['dist', 'node_modules', 'storybook-static', 'coverage', '.claude', '**/*.figma.tsx', '**/*.figma.ts']),
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'custom-rules': {
        rules: {
          'no-bootstrap-classes': noBootstrapClasses,
        },
      },
    },
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'custom-rules/no-bootstrap-classes': 'error',

      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        ignoreRestSiblings: true,
      }],
      '@typescript-eslint/no-unused-expressions': ['error', {
        allowShortCircuit: true,
        allowTernary: true,
        allowTaggedTemplates: true,
      }],
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',

      'react-hooks/exhaustive-deps': 'warn',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/static-components': 'off',
      'react-hooks/immutability': 'off',

      'react-refresh/only-export-components': 'warn',
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/*.stories.{ts,tsx}', '**/tests/**'],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    files: ['**/*.d.ts'],
    rules: {
      'no-var': 'off',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    ignores: [
      'raaghu-components/rds-comp-chart-*/**',
      'raaghu-components/chart-3d-shared/**',
      'raaghu-components/chart-shared/chart-utils.ts',
      'raaghu-components/chart-shared/chart-js-register.ts',
      'raaghu-components/chart-shared/use-chart.ts',
      'raaghu-components/rds-comp-empty-state/lottie-animation-renderer.tsx',
      'raaghu-components/rds-comp-video-player/**',
      'raaghu-components/rds-comp-map/**',
      'raaghu-components/rds-comp-kanban-board/**',
      'raaghu-components/rds-comp-custom-tree-grid/**',
      'raaghu-components/rds-comp-grid/**',
      'raaghu-components/rds-comp-text-editor/**',
      'raaghu-components/rds-comp-datepicker/**',
      'raaghu-components/rds-comp-contribution/**',
      'raaghu-components/rds-comp-date-and-time-picker/**',
      'raaghu-components/rds-comp-emoji-generator/**',
      'raaghu-elements/rds-timeline/**',
      '**/*.test.{ts,tsx}',
      '**/*.stories.{ts,tsx}',
      '**/*.figma.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'chart.js/auto', message: 'Import chart.js parts through chart-js-register.' },
            { name: 'emojibase-data/en/data.json', message: 'Import emojibase-data only inside rds-comp-emoji-generator.' },
          ],
          patterns: [
            {
              group: [
                'chart.js', 'chart.js/*',
                'lottie-react', 'lottie-react/*',
                'react-player', 'react-player/*',
                'react-svg-worldmap', 'react-svg-worldmap/*',
                '@dnd-kit/*',
                'lexical', '@lexical/*',
                'dayjs', 'dayjs/*',
                '@mui/x-date-pickers', '@mui/x-date-pickers/*',
                '@mui/lab', '@mui/lab/*',
                'three', 'three/*',
                '@react-three/*',
              ],
              message: 'Optional peer dependency: import it only inside its feature folder, exported from a subpath entry (charts, charts-3d, date, editor, kanban, timeline, video, map, lottie, treegrid).',
            },
          ],
        },
      ],
    },
  },
], storybook.configs["flat/recommended"]);
