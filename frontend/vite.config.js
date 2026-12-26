import process from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/** On the public site, the browser runs only this app's scripts, and sends data only to its backend. */
function contentSecurityPolicy() {
  const server = process.env.VITE_API_URL
  if (!server) return null
  const policy = [
    "script-src 'self'",
    `connect-src 'self' ${new URL(server).origin}`,
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  }
}

export default defineConfig({
  // GitHub Pages serves the site from a folder named after the repository.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
  server: {
    port: 5173,
    strictPort: true, // the backend only trusts this origin
    // Same-origin API calls in development, so no CORS setup is needed.
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    restoreMocks: true,
  },
})
