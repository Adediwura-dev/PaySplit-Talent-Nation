/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

interface VercelConfig {
  headers: { source: string; headers: { key: string; value: string }[] }[]
}

/**
 * The production security headers (CSP and friends) live in vercel.json, the single source of
 * truth. `vite preview` serves the built app with the same headers so a CSP violation shows up
 * locally instead of after a deploy. The dev server is left alone: HMR needs inline scripts.
 */
function productionHeaders(): Record<string, string> {
  const vercel = JSON.parse(
    readFileSync(fileURLToPath(new URL('./vercel.json', import.meta.url)), 'utf8'),
  ) as VercelConfig
  const site = vercel.headers.find((h) => h.source === '/(.*)')
  return Object.fromEntries((site?.headers ?? []).map((h) => [h.key, h.value]))
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  preview: {
    headers: productionHeaders(),
  },
  test: {
    environment: 'jsdom',
    pool: 'vmThreads',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
})
