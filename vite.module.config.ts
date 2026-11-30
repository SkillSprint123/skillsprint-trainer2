import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'
import config from './vite.config.ts'

export default mergeConfig(config, {
  // Vite library mode leaves NODE_ENV for consumers unless it is defined here.
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    // Preserve the standalone HTML and its assets from the first Vite build.
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL('./src/index.tsx', import.meta.url)),
      formats: ['es'],
      fileName: () => 'index.js',
    },
  },
})
