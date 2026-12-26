import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../App.jsx'
import { fakeApi } from '../test/fake-api.js'
import { setRefreshToken } from '../services/refresh-token.js'
import { AuthProvider } from './AuthProvider.jsx'

vi.mock('../services/server.js', () => ({
  API_BASE_URL: 'https://api.example.com/api',
  SERVER_CAN_SLEEP: true,
}))

afterEach(() => {
  vi.useRealTimers()
  setRefreshToken(null)
})

function open(routes) {
  vi.useFakeTimers()
  const calls = fakeApi(routes)
  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return calls
}

test('shows the login page at once to visitors without a session, and wakes the server', async () => {
  const calls = open({ '/status/': () => null })
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeVisible()
  await act(() => vi.advanceTimersByTimeAsync(1_000))
  expect(calls.map((call) => call.url)).toEqual(['/status/'])
})

test('waits for a sleeping server to restore a session', async () => {
  setRefreshToken('token')
  const answers = [null, [503, {}], [401, {}]]
  const calls = open({ '/auth/refresh/': () => answers.shift() })
  await act(() => vi.advanceTimersByTimeAsync(1_000))
  expect(screen.getByText(/can take about a minute/)).toBeVisible()
  await act(() => vi.advanceTimersByTimeAsync(6_000))
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeVisible()
  expect(calls).toHaveLength(3)
})

test('gives up after two minutes', async () => {
  setRefreshToken('token')
  open({ '/auth/refresh/': () => null })
  await act(() => vi.advanceTimersByTimeAsync(130_000))
  expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
})
