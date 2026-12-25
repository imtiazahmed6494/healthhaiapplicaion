import { publicClient, setAccessToken } from './api-client.js'

async function startSession(path, credentials) {
  const { data } = await publicClient.post(path, credentials)
  setAccessToken(data.access)
  return data.user
}

export const login = (credentials) => startSession('/auth/login/', credentials)

export const register = (credentials) => startSession('/auth/register/', credentials)

export async function logout() {
  await publicClient.post('/auth/logout/')
  setAccessToken(null)
}
