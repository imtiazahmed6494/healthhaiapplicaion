import { AxiosError } from 'axios'
import { apiClient, publicClient, setAccessToken } from '../services/api-client.js'

/**
 * Replaces the network under both clients.
 * `routes` maps a path to a function returning [status, body], or null for no connection.
 */
export function fakeApi(routes) {
  const calls = []
  const adapter = async (config) => {
    calls.push({ url: config.url, authorization: config.headers.Authorization })
    const result = await routes[config.url](config)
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
