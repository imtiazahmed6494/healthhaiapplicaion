import { apiClient } from './api-client.js'

/** Files can take minutes on a slow connection. */
const FILE_TIMEOUT_MS = 5 * 60_000

const getData = async (request) => (await request).data

export const getProfile = () => getData(apiClient.get('/profile/'))
export const updateProfile = (changes) => getData(apiClient.patch('/profile/', changes))

/** One page of results: { count, next, previous, results }. */
export const getTimeline = (page = 1) =>
  getData(apiClient.get('/health/timeline/', { params: { page } }))

/**
 * `type` is the API path of a list, such as health/allergies or reminders.
 * `filters` holds further query parameters.
 */
export const listRecords = (type, page = 1, filters = {}) =>
  getData(apiClient.get(`/${type}/`, { params: { ...filters, page } }))
/** `timeout` in milliseconds replaces the usual one, for a server that needs longer. */
export function createRecord(type, record, timeout) {
  const hasFile = Object.values(record).some((value) => value instanceof File)
  if (!hasFile) return getData(apiClient.post(`/${type}/`, record, timeout && { timeout }))
  const form = new FormData()
  for (const [name, value] of Object.entries(record)) {
    if (value !== null) form.append(name, value)
  }
  return getData(apiClient.post(`/${type}/`, form, { timeout: FILE_TIMEOUT_MS }))
}
export const updateRecord = (type, id, changes, timeout) =>
  getData(apiClient.patch(`/${type}/${id}/`, changes, timeout && { timeout }))
export const deleteRecord = (type, id) => getData(apiClient.delete(`/${type}/${id}/`))

/** Reminders that apply on `day` (YYYY-MM-DD). */
export const getRemindersOn = (day) =>
  getData(apiClient.get('/reminders/', { params: { on: day } }))
/** Counts for the twelve months ending on `day`. */
export const getTrends = (day) =>
  getData(apiClient.get('/health/trends/', { params: { until: day } }))

/** Downloads a report's file as a Blob. */
export const getReportFile = (id) =>
  getData(
    apiClient.get(`/health/reports/${id}/file/`, {
      responseType: 'blob',
      timeout: FILE_TIMEOUT_MS,
    }),
  )
