import { apiClient, publicClient, setAccessToken } from './api-client.js'

export async function login(credentials) {
  const { data } = await publicClient.post('/auth/login/', credentials)
  setAccessToken(data.access)
  return data.user
}

/** Does not sign in. An administrator must approve the account first. */
export const register = (credentials) => publicClient.post('/auth/register/', credentials)

export async function logout() {
  await publicClient.post('/auth/logout/')
  setAccessToken(null)
}

export const requestPasswordReset = (email) =>
  publicClient.post('/auth/password-reset/', { email })

/** `link` holds the uid and token from the emailed link. */
export const confirmPasswordReset = (link, newPassword) =>
  publicClient.post('/auth/password-reset/confirm/', { ...link, new_password: newPassword })

/** Ends every other session. This one continues with new tokens. */
export async function changePassword(passwords) {
  const { data } = await apiClient.post('/auth/change-password/', passwords)
  setAccessToken(data.access)
}

export async function deleteAccount(confirmation) {
  await apiClient.post('/auth/delete-account/', confirmation)
  setAccessToken(null)
}
