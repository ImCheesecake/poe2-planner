/// <reference types="vitest/config" />
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': resolve(import.meta.dirname, './src') } },
  worker: { format: 'es' },
  server: { host: '127.0.0.1', port: 8941, strictPort: true },
  preview: { host: '127.0.0.1', port: 8941, strictPort: true },
  test: { include: ['src/**/*.test.ts'] },
})
