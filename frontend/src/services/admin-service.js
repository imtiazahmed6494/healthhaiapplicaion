import { apiClient } from './api-client.js'

const getData = async (request) => (await request).data

/** For staff accounts only. The server refuses everyone else. */
export const getOverview = () => getData(apiClient.get('/admin/overview/'))

/** Superusers only: every table with its size and fields. */
export const listTables = () => getData(apiClient.get('/admin/database/'))
/** One row, with what deleting it would also delete. */
export const getRow = (table, id) => getData(apiClient.get(`/admin/database/${table}/${id}/`))
/** The path of a table for the functions in health-service.js. */
export const rowsPath = (table) => `admin/database/${table}`

/** Asking another service for the embeddings of a long document takes a while. */
export const PREPARE_TIMEOUT_MS = 3 * 60_000
/** Makes a medical document searchable. A failure is described in the returned document. */
export const prepareDocument = (id) =>
  getData(apiClient.post(`/admin/documents/${id}/prepare/`, null, { timeout: PREPARE_TIMEOUT_MS }))
/** `status` is "approved" or "rejected". */
export const reviewDocument = (id, status) =>
  getData(apiClient.post(`/admin/documents/${id}/review/`, { status }))
export const getPassages = (id) => getData(apiClient.get(`/admin/documents/${id}/passages/`))

/** `status` is a request status, or empty for all. */
export const listRequests = (status, page = 1) =>
  getData(apiClient.get('/admin/consultations/', { params: { status, page } }))
export const answerRequest = (id, status) =>
  getData(apiClient.post(`/admin/consultations/${id}/answer/`, { request_status: status }))

/** `filters` may hold search and status ("waiting", "active" or "inactive"). */
export const listUsers = (filters, page = 1) =>
  getData(apiClient.get('/admin/users/', { params: { ...filters, page } }))
/** Also answers a new account that waits for approval. */
export const setUserActive = (id, isActive) =>
  getData(apiClient.patch(`/admin/users/${id}/`, { is_active: isActive }))
