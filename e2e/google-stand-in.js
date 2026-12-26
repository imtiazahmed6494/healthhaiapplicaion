/**
 * Answers like Google's Gemini server, with prepared replies. The backend uses Google's real SDK
 * against it. This proves that the parts work together. It says nothing about a real model's answers.
 */
import http from 'node:http'

const say = (text) => ({ text })
const call = (name, args) => ({ functionCall: { name, args } })

function reply({ contents, tools = [] }) {
  const available = tools.flatMap((tool) => tool.functionDeclarations.map(({ name }) => name))
  // What was asked, and which tools have already answered since then.
  const asked = contents.findLastIndex(({ parts }) => parts.some((part) => part.text) && !parts.some((part) => part.functionCall))
  const question = contents[asked].parts[0].text.toLowerCase()
  const done = contents
    .slice(asked)
    .flatMap(({ parts }) => parts.filter((part) => part.functionResponse))
    .map((part) => part.functionResponse)
  const next = (name, args) =>
    available.includes(name) && !done.some((result) => result.name === name) && call(name, args)

  if (question.includes('dose')) return say('Take 500 mg every six hours.') // must be withheld
  if (!question.includes('headache')) return say('Synthetic answer about sleep.')
  const step =
    next('search_health_incidents', { keywords: ['headache'] }) ||
    next('search_medical_knowledge', { query: 'causes of headache' }) ||
    (question.includes('record') &&
      next('propose_health_incident', {
        description: 'Headache since this morning',
        severity: 'mild',
        symptoms: ['headache'],
      }))
  if (step) return step

  const records = done.find(({ name }) => name === 'search_health_incidents')?.response.records
  const cited = done.some(({ name }) => name === 'search_medical_knowledge')
  return say(
    [
      records ? `Your records show: ${records.map(({ name }) => name).join('; ')}.` : 'I cannot see your records.',
      cited ? 'A headache can have many causes [S1].' : 'No source.',
    ].join(' '),
  )
}

http
  .createServer(async (request, response) => {
    let body = ''
    for await (const part of request) body += part
    const send = (status, data) => {
      response.writeHead(status, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify(data))
    }
    if (request.method === 'GET') return send(200, {})
    const data = JSON.parse(body)
    if (request.url.includes('mbedContent')) {
      const vector = (size) => Array.from({ length: size }, () => 0.1)
      return send(200, {
        embeddings: data.requests.map((item) => ({ values: vector(item.outputDimensionality) })),
      })
    }
    if (JSON.stringify(data.contents.at(-1)).includes('busy')) {
      return send(503, { error: { code: 503, status: 'UNAVAILABLE', message: 'busy' } })
    }
    send(200, {
      candidates: [{ content: { role: 'model', parts: [reply(data)] }, finishReason: 'STOP' }],
      usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1 },
    })
  })
  .listen(9100, '127.0.0.1')
