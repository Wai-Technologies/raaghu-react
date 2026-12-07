import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import million from 'million/compiler'
import millionConfig from './million.config'
import path from "path";
import { existsSync, readFileSync } from 'fs';
import pkg from './package.json';

const externalPackages = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
];

const hasExportsMap = (name: string) => {
  const manifest = path.resolve(__dirname, 'node_modules', name, 'package.json');
  return existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).exports !== undefined;
};

const subpathExternal = new Set(externalPackages.filter(hasExportsMap));

export const isExternalPackage = (id: string) => {
  if (id.endsWith('.css')) return false;
  return externalPackages.some((name) =>
    id === name || (id.startsWith(`${name}/`) && subpathExternal.has(name)));
};

const outputName = (entryName: string) => entryName.replace(/node_modules/g, 'vendor');

export const libTarget = ['chrome107', 'edge107', 'firefox104', 'safari16'];

export default defineConfig(({ command }) => {
  return {
    plugins: [
      ...(command === 'serve' ? [million.vite(millionConfig)] : []),
      react(),
    ],
    resolve: {
      alias: {
        '@icons/material/UnfoldMoreHorizontalIcon': '@mui/icons-material/UnfoldMore',
        '@icons/material/CheckIcon': '@mui/icons-material/Check',
      },
    },
    build: {
      target: libTarget,
      cssTarget: libTarget,
      lib: {
        entry: path.resolve(__dirname, 'index.ts'),
        formats: ['es', 'cjs'],
        cssFileName: 'raaghu-react',
        fileName: (format, entryName) =>
          format === 'es' ? `esm/${outputName(entryName)}.mjs` : `cjs/${outputName(entryName)}.cjs`,
      },
      rollupOptions: {
        external: isExternalPackage,
        output: {
          preserveModules: true,
          preserveModulesRoot: __dirname,
          interop: 'auto',
          exports: 'named',
          sourcemapExcludeSources: true,
        },
      },
      sourcemap: true,
      emptyOutDir: true,
    },
    optimizeDeps: {
      include: ["chart.js"],
    },
  };
})
