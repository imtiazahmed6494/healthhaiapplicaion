import { apiClient, publicClient, setAccessToken } from './api-client.js'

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

/** Ends every other session. This one continues with new tokens. */
export async function changePassword(passwords) {
  const { data } = await apiClient.post('/auth/change-password/', passwords)
  setAccessToken(data.access)
}

export async function deleteAccount(confirmation) {
  await apiClient.post('/auth/delete-account/', confirmation)
  setAccessToken(null)
}
