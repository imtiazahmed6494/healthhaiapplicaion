import { AxiosError } from 'axios'
import { apiClient, publicClient, setAccessToken } from '../services/api-client.js'

/**
 * Replaces the network under both clients.
 * `routes` maps a path, or "METHOD path", to a function returning [status, body], or null for no connection.
 */
export function fakeApi(routes) {
  const calls = []
  const adapter = async (config) => {
    const method = config.method.toUpperCase()
    const body = config.data ? JSON.parse(config.data) : undefined
    calls.push({ method, url: config.url, params: config.params, body })
    const route = routes[`${method} ${config.url}`] ?? routes[config.url]
    const result = await route(config, body)
    if (!result) throw new AxiosError('Network Error', 'ERR_NETWORK', config)
    const [status, data] = result
    const response = { status, data, config, headers: {} }
    if (status >= 400) throw new AxiosError('failed', undefined, config, null, response)
    return response
  }
  setAccessToken(null)
  publicClient.defaults.adapter = adapter
  apiClient.defaults.adapter = adapter
  return calls
}
