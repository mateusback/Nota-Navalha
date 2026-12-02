/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `base: './'` + HashRouter: the build works on any GitHub Pages path
// (user.github.io/<repo>/) without per-repo configuration or 404 hacks.
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        // Libraries change rarely: their own files stay cached across our (frequent) deploys.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/[\/](react|react-dom|scheduler)[\/]/.test(id)) return 'react'
          if (/[\/](framer-motion|motion-dom|motion-utils)[\/]/.test(id)) return 'motion'
          if (/[\/](react-router)[\/]/.test(id)) return 'router'
          if (/[\/]@supabase[\/]/.test(id)) return 'supabase'
        },
      },
    },
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
