import { defineConfig } from 'vite'
import common from './vite.config'
export default defineConfig({
  ...common,
  build: { ...common.build, emptyOutDir: false, rollupOptions: { input: 'field62.html' } },
})
