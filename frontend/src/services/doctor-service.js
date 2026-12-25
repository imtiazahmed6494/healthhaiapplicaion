import { apiClient } from './api-client.js'

const getData = async (request) => (await request).data

/** `filters` may hold search, search_en, specialty (a slug) and city. */
export const searchDoctors = (filters, page = 1) =>
  getData(apiClient.get('/doctors/', { params: { ...filters, page } }))
export const getDoctor = (id) => getData(apiClient.get(`/doctors/${encodeURIComponent(id)}/`))
export const getSpecialties = () => getData(apiClient.get('/specialties/'))
export const getCities = () => getData(apiClient.get('/doctors/cities/'))
