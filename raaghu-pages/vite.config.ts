import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repoRoot = path.resolve(__dirname, '..');

// The published entry points, shared with the library's vite.config.ts and
// scripts/emit-declarations.js so all three stay in step.
const packageEntries: Record<string, string> = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'scripts/package-entries.json'), 'utf8'),
);

// `@waiin/raaghu-react` points at the library source in this repo, so the app imports
// exactly what a consumer of the npm package imports. Each published subpath (`/charts`,
// `/date`, …) must resolve to its real entry file; otherwise it falls through to the
// catch-all below and resolves to `<repo>/charts`, which does not exist.
const publishedSubpathAliases = Object.entries(packageEntries).map(([subpath, entry]) => ({
  find: subpath === 'index' ? /^@waiin\/raaghu-react$/ : new RegExp(`^@waiin/raaghu-react/${subpath}$`),
  replacement: path.join(repoRoot, entry),
}));

export default defineConfig({
  root: __dirname,
  plugins: [react()],
  resolve: {
    // Order matters: Vite takes the first matching alias.
    alias: [
      { find: '@', replacement: path.join(__dirname, 'src') },
      ...publishedSubpathAliases,
      {
        find: /^@waiin\/raaghu-react\/(?:styles|raaghu-react)\.css$/,
        replacement: path.join(repoRoot, 'raaghu-react-themes/src/styles/index.scss'),
      },
      // Fallback for the deep source paths this app imports directly, e.g. the token SCSS
      // (`@waiin/raaghu-react/raaghu-react-themes/tokens/breakpoints`). Must stay last.
      { find: /^@waiin\/raaghu-react\/(.*)$/, replacement: path.join(repoRoot, '$1') },
    ],
  },
  server: {
    port: 5174,
  },
  build: {
    outDir: path.join(__dirname, 'dist'),
    emptyOutDir: true,
  },
});
