import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import million from 'million/compiler'
import millionConfig from './million.config'
import path from "path";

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
      // Keep in sync with "browserslist" in package.json.
      target: ['chrome107', 'edge107', 'firefox104', 'safari16'],
      cssTarget: ['chrome107', 'edge107', 'firefox104', 'safari16'],
      lib: {
        entry: path.resolve(__dirname, 'index.ts'),
        name: 'RaaghuReact',
        formats: ['es', 'cjs', 'umd'],
        fileName: (format) => ({ es: 'raaghu-react.es.mjs', cjs: 'raaghu-react.cjs' }[format as string] ?? `raaghu-react.${format}.js`)
      },
      rollupOptions: {
        external: ['react', 'react-dom', '@mui/material', '@emotion/react', '@emotion/styled', 'exceljs', 'jspdf', 'jspdf-autotable'],
        output: {
          interop: 'auto',
          // Ship source maps without embedding the original sources.
          sourcemapExcludeSources: true,
          globals: {
            react: 'React',
            'react-dom': 'ReactDOM',
            '@mui/material': 'MuiMaterial',
            '@emotion/react': 'EmotionReact',
            '@emotion/styled': 'EmotionStyled'
          }
        }
      },
      sourcemap: true,
      emptyOutDir: true,
    },
    optimizeDeps: {
      include: ["chart.js"],
    },
  };
})
