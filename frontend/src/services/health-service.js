import { apiClient } from './api-client.js'

const getData = async (request) => (await request).data

export const getProfile = () => getData(apiClient.get('/profile/'))
export const updateProfile = (changes) => getData(apiClient.patch('/profile/', changes))

/** One page of results: { count, next, previous, results }. */
export const getTimeline = (page = 1) =>
  getData(apiClient.get('/health/timeline/', { params: { page } }))

/** `type` is history, allergies, medications or incidents. */
export const listRecords = (type, page = 1) =>
  getData(apiClient.get(`/health/${type}/`, { params: { page } }))
export const createRecord = (type, record) => getData(apiClient.post(`/health/${type}/`, record))
export const updateRecord = (type, id, changes) =>
  getData(apiClient.patch(`/health/${type}/${id}/`, changes))
export const deleteRecord = (type, id) => getData(apiClient.delete(`/health/${type}/${id}/`))
