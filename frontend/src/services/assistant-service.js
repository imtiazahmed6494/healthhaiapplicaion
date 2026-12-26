import { apiClient } from './api-client.js'
import { describeError } from './api-errors.js'
import { getLanguage, t } from '../i18n/index.js'

// Longer than the server's own limit for an answer.
const CHAT_TIMEOUT_MS = 70_000

const getData = async (request) => (await request).data

/**
 * Resolves to { conversation_id, reply }. Leave conversationId out to start a new chat.
 * `useRecords` false keeps health records out of this answer. True only works with the consent.
 */
export const sendMessage = (message, conversationId, useRecords) =>
  getData(
    apiClient.post(
      '/ai/chat/',
      {
        message,
        conversation_id: conversationId ?? null,
        language: getLanguage(),
        use_personal_memory: useRecords,
      },
      { timeout: CHAT_TIMEOUT_MS },
    ),
  )
export const listConversations = (page = 1) =>
  getData(apiClient.get('/ai/conversations/', { params: { page } }))
export const getConversation = (id) => getData(apiClient.get(`/ai/conversations/${id}/`))
export const deleteConversation = (id) => apiClient.delete(`/ai/conversations/${id}/`)
export const sendFeedback = (messageId, feedback) =>
  getData(apiClient.post('/ai/feedback/', { message_id: messageId, feedback }))
export const saveIncident = (messageId, incidentDate) =>
  getData(
    apiClient.post(`/ai/messages/${messageId}/save-incident/`, { incident_date: incidentDate }),
  )

/** Turns a failed chat request into text. The server explains why the AI is unavailable. */
export function describeChatError(error) {
  const { response } = error
  if (response?.status === 503 && response.data?.code) return response.data.detail
  if (response?.status === 429) {
    return t('You have reached the limit of messages for now. Try again later.')
  }
  const { message, fields } = describeError(error)
  return message ?? Object.values(fields).join(' ')
}
