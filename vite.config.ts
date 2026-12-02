/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `base: './'` + HashRouter: the build works on any GitHub Pages path
// (user.github.io/<repo>/) without per-repo configuration or 404 hacks.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 650 },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
