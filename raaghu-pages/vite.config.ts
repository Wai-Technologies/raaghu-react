import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repoRoot = path.resolve(__dirname, '..');

// `@waiin/raaghu-react` points at the library source in this repo, so the app imports
// exactly what a consumer of the npm package imports.
export default defineConfig({
  root: __dirname,
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@', replacement: path.join(__dirname, 'src') },
      { find: /^@waiin\/raaghu-react$/, replacement: path.join(repoRoot, 'raaghu-components/index.ts') },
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
