import path from "path"
import { defineConfig } from 'vitest/config'

// Vitest 2 uses its own Vite 5 runtime. Do not import the Vite 7 build plugins.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
