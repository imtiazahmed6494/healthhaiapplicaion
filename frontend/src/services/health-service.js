import { apiClient } from './api-client.js'

const getData = async (request) => (await request).data

export const getProfile = () => getData(apiClient.get('/profile/'))
export const updateProfile = (changes) => getData(apiClient.patch('/profile/', changes))

/** One page of results: { count, next, previous, results }. */
export const getTimeline = (page = 1) =>
  getData(apiClient.get('/health/timeline/', { params: { page } }))

/** `type` is the API path of a list, such as health/allergies or reminders. */
export const listRecords = (type, page = 1) =>
  getData(apiClient.get(`/${type}/`, { params: { page } }))
export const createRecord = (type, record) => getData(apiClient.post(`/${type}/`, record))
export const updateRecord = (type, id, changes) =>
  getData(apiClient.patch(`/${type}/${id}/`, changes))
export const deleteRecord = (type, id) => getData(apiClient.delete(`/${type}/${id}/`))

/** Reminders that apply on `day` (YYYY-MM-DD). */
export const getRemindersOn = (day) =>
  getData(apiClient.get('/reminders/', { params: { on: day } }))
/** Counts for the twelve months ending on `day`. */
export const getTrends = (day) =>
  getData(apiClient.get('/health/trends/', { params: { until: day } }))
