import path from 'node:path'
import process from 'node:process'
import { defineConfig } from '@playwright/test'

const backend = path.resolve(import.meta.dirname, '../backend')
const windows = process.platform === 'win32'
const python = process.env.E2E_PYTHON ?? (windows ? '.venv\\Scripts\\python.exe' : '.venv/bin/python')
const fixture = path.resolve(import.meta.dirname, 'accounts.json')

/**
 * Starts the real frontend and backend, with a stand-in for Google.
 * These values win over backend/.env, so the tests never touch the real database, files or AI key.
 * `testserver` creates a separate, empty database next to the one named here.
 */
const environment = {
  DATABASE_URL:
    process.env.E2E_DATABASE_URL ??
    'postgresql://swasthobondhu:swasthobondhu_dev@127.0.0.1:5432/swasthobondhu',
  DEBUG: 'True',
  SECRET_KEY: 'only-for-browser-tests-and-never-for-a-real-server',
  FRONTEND_ORIGINS: 'http://localhost:5173',
  FRONTEND_URL: 'http://localhost:5173',
  EMAIL_URL: 'consolemail://',
  PRIVATE_FILES_DIR: path.resolve(import.meta.dirname, 'test-results/files'),
  SUPABASE_S3_ENDPOINT: '',
  GOOGLE_GEMINI_BASE_URL: 'http://127.0.0.1:9100',
  LLM_PROVIDER: 'gemini',
  LLM_API_KEY: 'not-a-real-key',
  LLM_MODEL: 'stand-in',
  LLM_FALLBACK_MODEL: '',
  EMBEDDING_PROVIDER: 'gemini',
  EMBEDDING_API_KEY: '',
  EMBEDDING_MODEL: 'stand-in-embedding',
  PYTHONUNBUFFERED: '1',
}

export default defineConfig({
  testDir: 'tests',
  workers: 1, // the tests share one database
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'en-GB',
    viewport: { width: 1280, height: 900 },
    screenshot: 'only-on-failure',
  },
  // An app that already runs on these ports is never reused: it may use the real database.
  webServer: [
    { command: 'node google-stand-in.js', url: 'http://127.0.0.1:9100' },
    {
      command: `${python} manage.py testserver --noinput --addrport 127.0.0.1:8000 "${fixture}"`,
      cwd: backend,
      env: environment,
      url: 'http://127.0.0.1:8000/api/status/',
      timeout: 120_000,
    },
    {
      command: 'npm run dev',
      cwd: path.resolve(import.meta.dirname, '../frontend'),
      env: { VITE_API_URL: '' },
      url: 'http://localhost:5173',
    },
  ],
})
