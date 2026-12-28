import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    tanstackStart({ spa: { enabled: true, prerender: { outputPath: '/index.html' } } }),
    react(),
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      'react-native': resolve(import.meta.dirname, '../src/native.web.tsx'),
      'zustand': resolve(import.meta.dirname, '../node_modules/zustand'),
    },
  },
  environments: {
    client: {
      build: {
        modulePreload: false,
        rolldownOptions: { output: { entryFileNames: 'app.js', codeSplitting: false } },
      },
    },
  },
})
