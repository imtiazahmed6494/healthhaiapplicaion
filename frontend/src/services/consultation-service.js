import { apiClient } from './api-client.js'

const getData = async (request) => (await request).data

export const listConsultations = (page = 1) =>
  getData(apiClient.get('/consultations/', { params: { page } }))
export const getConsentText = async () =>
  (await getData(apiClient.get('/consultations/consent/'))).text
export const requestConsultation = (request) => getData(apiClient.post('/consultations/', request))
export const cancelConsultation = (id) => getData(apiClient.post(`/consultations/${id}/cancel/`))
