import { apiClient } from './api-client.js'

const URL = '/consents/ai-memory/'
const getData = async (request) => (await request).data

/** Resolves to { enabled, text, policy_version, records }. */
export const getAiMemory = () => getData(apiClient.get(URL))
/** `policyVersion` says which text the user read. It is needed to turn the setting on. */
export const setAiMemory = (enabled, policyVersion) =>
  getData(apiClient.put(URL, { enabled, policy_version: policyVersion }))
