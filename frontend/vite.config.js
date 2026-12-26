import { copyFileSync, readFileSync } from 'node:fs'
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

/**
 * GitHub Pages has no rewrites. It serves login.html for /login, and 404.html, with a 404 status,
 * for every address without a file. So each main page in App.jsx gets a copy of index.html.
 */
function gitHubPagesFiles() {
  let folder
  return {
    name: 'github-pages-files',
    apply: () => Boolean(process.env.BASE_PATH),
    configResolved: (config) => {
      folder = config.build.outDir
    },
    closeBundle: () => {
      const routes = readFileSync('src/App.jsx', 'utf8').matchAll(/path="\/([a-z-]+)/g)
      for (const name of new Set(['404', ...[...routes].map(([, name]) => name)])) {
        copyFileSync(`${folder}/index.html`, `${folder}/${name}.html`)
      }
    },
  }
}

export default defineConfig({
  // GitHub Pages serves the site from a folder named after the repository.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss(), contentSecurityPolicy(), gitHubPagesFiles()],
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
