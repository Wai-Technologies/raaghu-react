import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path";
import { libTarget } from './vite.config';

export default defineConfig({
  plugins: [react()],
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
      name: 'RaaghuReact',
      formats: ['umd'],
      cssFileName: 'raaghu-react',
      fileName: () => 'raaghu-react.umd.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom', '@mui/material', '@emotion/react', '@emotion/styled'],
      output: {
        interop: 'auto',
        sourcemapExcludeSources: true,
        inlineDynamicImports: true,
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          '@mui/material': 'MuiMaterial',
          '@emotion/react': 'EmotionReact',
          '@emotion/styled': 'EmotionStyled',
        },
      },
    },
    sourcemap: true,
    emptyOutDir: false,
  },
});
