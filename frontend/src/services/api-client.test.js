import { expect, test, vi } from 'vitest'
import { fakeApi } from '../test/fake-api.js'
import { apiClient, setAccessToken, setSessionExpiredHandler } from './api-client.js'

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
