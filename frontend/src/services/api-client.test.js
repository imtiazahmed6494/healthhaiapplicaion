import { expect, test, vi } from 'vitest'
import { fakeApi } from '../test/fake-api.js'
import { apiClient, refreshSession, setAccessToken, setSessionExpiredHandler } from './api-client.js'
import { login, logout } from './auth-service.js'

test('renews an expired token once for concurrent requests, then retries them', async () => {
  const calls = fakeApi({
    '/auth/me/': ({ headers }) => (headers.Authorization === 'Bearer new' ? [200, 'ok'] : [401, {}]),
    '/auth/refresh/': () => [200, { access: 'new', user: {} }],
  })
  setAccessToken('old')
  const responses = await Promise.all([apiClient.get('/auth/me/'), apiClient.get('/auth/me/')])
  expect(responses.map((response) => response.data)).toEqual(['ok', 'ok'])
  expect(calls.filter((call) => call.url === '/auth/refresh/')).toHaveLength(1)
})

test('reports an expired session when the refresh is refused', async () => {
  const expired = vi.fn()
  setSessionExpiredHandler(expired)
  fakeApi({ '/auth/me/': () => [401, {}], '/auth/refresh/': () => [401, {}] })
  await expect(apiClient.get('/auth/me/')).rejects.toThrow()
  expect(expired).toHaveBeenCalledOnce()
})

test('keeps the session when the refresh fails for another reason', async () => {
  const expired = vi.fn()
  setSessionExpiredHandler(expired)
  fakeApi({ '/auth/me/': () => [401, {}], '/auth/refresh/': () => null })
  await expect(apiClient.get('/auth/me/')).rejects.toThrow()
  expect(expired).not.toHaveBeenCalled()
})

test('does not retry forever', async () => {
  const calls = fakeApi({
    '/auth/me/': () => [401, {}],
    '/auth/refresh/': () => [200, { access: 'new', user: {} }],
  })
  await expect(apiClient.get('/auth/me/')).rejects.toThrow()
  expect(calls).toHaveLength(3)
})

test('keeps the refresh token of the public site for this tab, until logging out', async () => {
  const calls = fakeApi({
    '/auth/login/': () => [200, { access: 'a', refresh: 'r1', user: {} }],
    '/auth/refresh/': () => [200, { access: 'b', user: {} }],
    '/auth/logout/': () => [204],
  })
  await login({})
  expect(sessionStorage.getItem('refresh-token')).toBe('r1')
  await refreshSession()
  await logout()
  expect(calls.slice(1).map((call) => call.body)).toEqual([{ refresh: 'r1' }, { refresh: 'r1' }])
  expect(sessionStorage).toHaveLength(0)
})

test('stores nothing when the refresh token is in a cookie', async () => {
  const calls = fakeApi({
    '/auth/login/': () => [200, { access: 'a', user: {} }],
    '/auth/refresh/': () => [200, { access: 'b', user: {} }],
  })
  await login({})
  await refreshSession()
  expect(calls[1].body).toBeUndefined()
  expect(sessionStorage).toHaveLength(0)
})
