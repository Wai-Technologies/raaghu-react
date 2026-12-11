import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs';
import path from "path";
import pkg from './package.json';
import { buildBundledTokensCss } from './raaghu-react-themes/tokens/build-rds-css-vars';

/**
 * Every dependency and peer dependency stays external so consumers (and their bundlers)
 * decide what to include. In particular `react-player` (and the hls/dash players it pulls in)
 * is no longer inlined into the library output (RDS-066).
 */
const externalPackages = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
];
const isExternal = (id: string) =>
  !/\.(css|scss|json)$/.test(id) &&
  externalPackages.some((name) => id === name || id.startsWith(`${name}/`));

/**
 * Inlines only what `rds-comp-emoji-data.ts` reads from emojibase-data: the entries its runtime
 * filter keeps (has a character, version below 12, at most 7 UTF-16 units) and the fields
 * `emoji`, `label`, `tags`, `group` and `skins[].emoji/tone`. Order is preserved.
 */
function trimEmojiData(): Plugin {
  type Entry = { emoji?: string; label?: string; tags?: string[]; group?: number; version?: number; skins?: { emoji: string; tone: unknown }[] };
  return {
    name: 'trim-emoji-data',
    enforce: 'pre',
    load(id) {
      if (!id.replace(/\\/g, '/').endsWith('/emojibase-data/en/data.json')) return null;
      const data: Entry[] = JSON.parse(fs.readFileSync(id, 'utf8'));
      const trimmed = data
        .filter((e) => !!e.emoji && !(e.version && e.version >= 12) && e.emoji.length <= 7)
        .map(({ emoji, label, tags, group, skins }) => ({
          emoji,
          label,
          tags,
          group,
          ...(skins ? { skins: skins.map(({ emoji: skin, tone }) => ({ emoji: skin, tone })) } : {}),
        }));
      return JSON.stringify(trimmed);
    },
  };
}

/** Prepends light+dark --rds-* tokens so styles.css works without JS (RDS-035). */
function prependStaticTokensCss(): Plugin {
  return {
    name: 'prepend-static-tokens-css',
    writeBundle(outputOptions) {
      const outDir = outputOptions.dir ?? path.dirname(outputOptions.file ?? 'dist');
      const cssPath = path.join(outDir, 'raaghu-react.css');
      if (!fs.existsSync(cssPath)) return;
      const existing = fs.readFileSync(cssPath, 'utf8');
      if (existing.includes('/* Raaghu static design tokens')) return;
      const redefined = new Set(existing.match(/--rds-[\w-]+(?=\s*:)/g));
      const tokens = `/* Raaghu static design tokens (light + dark) */\n${buildBundledTokensCss(redefined)}\n\n`;
      fs.writeFileSync(cssPath, tokens + existing);
    },
  };
}

/**
 * Package entry points: published file name (`dist/<name>.mjs|.cjs|.d.ts`, see package.json "exports")
 * → the barrel that lists its exports. Each barrel sits with the components it exports.
 */
const packageEntries: Record<string, string> = {
  index: 'raaghu-components/index.ts',
  charts: 'raaghu-components/chart-shared/index.ts',
  'charts-3d': 'raaghu-components/chart-3d-shared/index.ts',
  editor: 'raaghu-components/rds-comp-text-editor/index.ts',
  date: 'raaghu-components/rds-comp-datepicker/index.ts',
  kanban: 'raaghu-components/rds-comp-kanban-board/index.ts',
  timeline: 'raaghu-elements/rds-timeline/index.ts',
  video: 'raaghu-components/rds-comp-video-player/index.ts',
  map: 'raaghu-components/rds-comp-map/index.ts',
  lottie: 'raaghu-components/rds-comp-empty-state/lottie-animation-renderer.tsx',
  treegrid: 'raaghu-components/rds-comp-custom-tree-grid/index.ts',
};
const withoutExtension = (file: string) => file.replace(/\.tsx?$/, '');
/** preserveModules names an entry chunk by its source path; map it back to the published name. */
const entryNameBySource: Record<string, string> = Object.fromEntries(
  Object.entries(packageEntries).map(([name, source]) => [withoutExtension(source), name])
);

/**
 * Writes `dist/<name>.d.ts` for every package entry: a re-export of the declarations tsc emits for
 * its barrel (`npm run build:types`), so the types sit next to `dist/<name>.mjs` as "exports" expects.
 */
function emitEntryDeclarations(): Plugin {
  return {
    name: 'emit-entry-declarations',
    apply: 'build',
    generateBundle(options, bundle) {
      if (options.format !== 'es') return;
      for (const [name, source] of Object.entries(packageEntries)) {
        const chunk = bundle[`${name}.mjs`];
        if (!chunk || chunk.type !== 'chunk') continue;
        const target = `./${withoutExtension(source)}`;
        const lines = [`export * from '${target}';`];
        if (chunk.exports.includes('default')) lines.push(`export { default } from '${target}';`);
        this.emitFile({ type: 'asset', fileName: `${name}.d.ts`, source: `${lines.join('\n')}\n` });
      }
    },
  };
}

/** Prepends "use client" to component, index, provider and hook modules for React Server Components. */
function addUseClientDirective(): Plugin {
  const directive = '"use client";\n';
  const subpathEntries = Object.keys(packageEntries).join('|');
  const isClientModule = (fileName: string) =>
    !fileName.includes('vendor') &&
    (/\/rds-[^/]+\/rds-[^/]+\.(mjs|cjs)$/.test(fileName) ||
      new RegExp(`^(${subpathEntries})\\.(mjs|cjs)$`).test(fileName) ||
      /provider|hooks/.test(fileName));
  return {
    name: 'add-use-client-directive',
    generateBundle(_, bundle) {
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'chunk' && isClientModule(fileName) && !chunk.code.startsWith(directive)) {
          chunk.code = directive + chunk.code;
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      prependStaticTokensCss(),
      addUseClientDirective(),
      emitEntryDeclarations(),
      trimEmojiData(),
    ],
    resolve: {
      alias: {
        '@icons/material/UnfoldMoreHorizontalIcon': '@mui/icons-material/UnfoldMore',
        '@icons/material/CheckIcon': '@mui/icons-material/Check',
      },
    },
    build: {
      lib: {
        entry: Object.fromEntries(
          Object.entries(packageEntries).map(([name, source]) => [name, path.resolve(__dirname, source)])
        ),
        name: 'RaaghuReact',
        formats: ['es', 'cjs'],
        // With preserveModules, `entryName` is the module path relative to
        // `preserveModulesRoot` (e.g. `raaghu-elements/rds-button/rds-button`). Entry barrels are
        // renamed to their published name at the dist root (`raaghu-components/charts` → `charts`).
        // `.mjs` / `.cjs` keep Node resolving each file with the right module system
        // (package.json has no "type" field).
        // Inlined third-party JSON (e.g. emojibase-data) is rewritten from `node_modules/` to
        // `vendor/` because npm never packs nested `node_modules` directories.
        fileName: (format, entryName) =>
          `${(entryNameBySource[entryName] ?? entryName).replace(/(^|\/)node_modules\//g, '$1vendor/')}.${format === 'es' ? 'mjs' : 'cjs'}`,
        // Keep the stylesheet at dist/raaghu-react.css (package exports + prependStaticTokensCss).
        cssFileName: 'raaghu-react',
      },
      rollupOptions: {
        external: isExternal,
        output: {
          interop: 'auto',
          // One output file per source module so bundlers can tree-shake per component (RDS-066).
          preserveModules: true,
          preserveModulesRoot: __dirname,
        },
      },
      // No source maps: the sources are not published, so maps would only add weight.
      sourcemap: false,
      emptyOutDir: true,
    },
    optimizeDeps: {
      include: ["chart.js"],
    },
  };
})
