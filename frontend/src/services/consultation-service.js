import { apiClient } from './api-client.js'

const getData = async (request) => (await request).data

export const listConsultations = (page = 1) =>
  getData(apiClient.get('/consultations/', { params: { page } }))
export const getConsentText = async () =>
  (await getData(apiClient.get('/consultations/consent/'))).text
export const requestConsultation = (request) => getData(apiClient.post('/consultations/', request))
export const cancelConsultation = (id) => getData(apiClient.post(`/consultations/${id}/cancel/`))

/** For doctors with a connected account only. `status` is a request status, or empty for all. */
export const listDoctorRequests = (status, page = 1) =>
  getData(apiClient.get('/doctor/consultations/', { params: { status, page } }))
export const answerDoctorRequest = (id, status) =>
  getData(apiClient.post(`/doctor/consultations/${id}/answer/`, { request_status: status }))
