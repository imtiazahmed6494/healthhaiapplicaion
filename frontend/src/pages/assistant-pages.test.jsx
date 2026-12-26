import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthProvider.jsx'
import { fakeApi } from '../test/fake-api.js'

const user = { id: '1', email: 'synthetic.user@example.com' }
const answer = {
  id: 'm2',
  role: 'assistant',
  content: 'Synthetic answer.',
  feedback: '',
  urgency: 'none_matched',
  tools_used: [],
  incident_proposal: null,
  incident_saved: false,
  personal_context_used: false,
  personal_context: [],
  sources: [],
}

function open(path, routes) {
  const calls = fakeApi({ '/auth/refresh/': () => [200, { access: 'token', user }], ...routes })
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return calls
}

const replyWith = (reply) => () => [200, { conversation_id: 'c1', reply: { ...answer, ...reply } }]
const send = async (text) =>
  userEvent.type(await screen.findByRole('textbox', { name: 'Your message' }), `${text}{Enter}`)
const click = (name) => userEvent.click(screen.getByRole('button', { name }))

test('continues the same chat and says what the answer is based on', async () => {
  const calls = open('/assistant', { '/ai/chat/': replyWith({}) })
  await send('First')
  expect(await screen.findByText('Synthetic answer.')).toBeVisible()
  expect(screen.getByText(/No medical source was checked/)).toBeVisible()
  await send('Second')
  const sent = calls.filter(({ url }) => url === '/ai/chat/').map(({ body }) => body)
  expect(sent).toEqual([
    { message: 'First', conversation_id: null, language: 'en', use_personal_memory: true },
    { message: 'Second', conversation_id: 'c1', language: 'en', use_personal_memory: true },
  ])
  // The new address must not load the chat again.
  expect(calls.some(({ url }) => url.startsWith('/ai/conversations'))).toBe(false)
})

test('shows emergency guidance with a call link and no AI label', async () => {
  open('/assistant', {
    '/ai/chat/': replyWith({ urgency: 'emergency', content: 'Synthetic guidance.' }),
  })
  await send('chest pain')
  const alert = within(await screen.findByRole('region', { name: 'Get help now' }))
  expect(alert.getByText('Synthetic guidance.')).toBeVisible()
  expect(alert.getByRole('link', { name: 'Call 999' })).toHaveAttribute('href', 'tel:999')
  expect(screen.queryByText(/Written by AI/)).not.toBeInTheDocument()
})

test('gives the message back when the AI is not set up', async () => {
  const detail = 'The AI assistant is not set up on this server.'
  open('/assistant', { '/ai/chat/': () => [503, { code: 'not_configured', detail }] })
  await send('Hello')
  expect(await screen.findByText(detail)).toBeVisible()
  expect(screen.getByRole('textbox', { name: 'Your message' })).toHaveValue('Hello')
  expect(within(screen.getByRole('log')).queryByText('Hello')).not.toBeInTheDocument()
})

test('saves a prepared incident only after the button is pressed', async () => {
  const incident_proposal = {
    description: 'Synthetic headache',
    incident_date: '2026-01-10',
    duration: '',
    user_reported_severity: 'mild',
    symptoms: ['headache'],
  }
  const calls = open('/assistant', {
    '/ai/chat/': replyWith({ incident_proposal }),
    '/ai/messages/m2/save-incident/': () => [201, { incident_id: 'i1' }],
  })
  const saves = () => calls.filter(({ url }) => url.includes('save-incident'))
  await send('Record it')
  expect(await screen.findByText('Not saved yet. Check it first.')).toBeVisible()
  expect(saves()).toHaveLength(0)
  await click('Save to my records')
  expect(await screen.findByText(/Saved in your/)).toBeVisible()
  expect(saves()[0].body).toEqual({ incident_date: '2026-01-10' })
})

test('marks a stored answer as helpful, and undoes the mark if that fails', async () => {
  let works = true
  open('/assistant/c1', {
    '/ai/conversations/c1/': () => [200, { id: 'c1', messages: [answer] }],
    '/ai/feedback/': () => (works ? [200, {}] : null),
  })
  await screen.findByText('Synthetic answer.')
  await click('Helpful')
  expect(screen.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'true')
  works = false
  await click('Not helpful')
  expect(await screen.findByText('Not saved.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'true')
})

test('deletes a past chat after a second press', async () => {
  let results = [{ id: 'c1', title: 'Old chat', updated_at: '2026-01-10T10:00:00Z' }]
  open('/assistant/history', {
    '/ai/conversations/': () => [200, { count: results.length, next: null, results }],
    'DELETE /ai/conversations/c1/': () => {
      results = []
      return [204]
    },
  })
  expect(await screen.findByRole('link', { name: 'Old chat' })).toBeVisible()
  await click('Delete Old chat')
  await click('Delete chat')
  expect(await screen.findByText(/You have no chats yet/)).toBeVisible()
})

const memory = (enabled) => ({
  enabled,
  text: 'Synthetic consent text.',
  policy_version: 'v1',
  records: { conditions: 0, allergies: 2, medications: 0, incidents: 1 },
})

test('shows which records were read and lets the user keep them out', async () => {
  const record = {
    kind: 'allergy',
    id: 'a1',
    title: 'Synthetic pollen',
    date: null,
    source_type: 'user',
    verification_status: 'unverified',
  }
  const calls = open('/assistant', {
    '/consents/ai-memory/': () => [200, memory(true)],
    '/ai/chat/': replyWith({ personal_context_used: true, personal_context: [record] }),
  })
  const toggle = await screen.findByRole('button', { name: 'My health records: on' })
  await send('Which allergies do I have?')
  await userEvent.click(await screen.findByText('Your records it read (1)'))
  expect(screen.getByText('Synthetic pollen')).toBeVisible()
  expect(screen.getByText(/not verified by a clinician/)).toBeVisible()
  expect(screen.queryByText(/Your health records were not used/)).not.toBeInTheDocument()

  await userEvent.click(toggle)
  await send('Second')
  const sent = calls.filter(({ url }) => url === '/ai/chat/')
  expect(sent.map(({ body }) => body.use_personal_memory)).toEqual([true, false])
})

test('without consent, offers the setting instead of the switch', async () => {
  open('/assistant', { '/consents/ai-memory/': () => [200, memory(false)] })
  expect(await screen.findByRole('link', { name: 'allow it' })).toHaveAttribute('href', '/settings')
  expect(screen.queryByRole('button', { name: /My health records/ })).not.toBeInTheDocument()
})

test('turns the permission on with the text that was shown, and off again', async () => {
  const calls = open('/settings', {
    'GET /consents/ai-memory/': () => [200, memory(false)],
    'PUT /consents/ai-memory/': (_, { enabled }) => [200, memory(enabled)],
  })
  expect(await screen.findByText('Synthetic consent text.')).toBeVisible()
  await click('I agree, turn on')
  expect(await screen.findByText(/^On\./)).toBeVisible()
  await click('Turn off')
  expect(await screen.findByText(/^Off\./)).toBeVisible()
  const sent = calls.filter(({ method }) => method === 'PUT').map(({ body }) => body)
  expect(sent[0]).toEqual({ enabled: true, policy_version: 'v1' })
  expect(sent[1].enabled).toBe(false)
})

test('lists the cited medical sources with their link and passage', async () => {
  const source = {
    number: 1,
    title: 'Synthetic page',
    source_name: 'Synthetic source',
    url: 'https://example.org/page',
    page: 3,
    section: '',
    publication_date: null,
    excerpt: 'Synthetic passage.',
  }
  open('/assistant', {
    '/ai/chat/': replyWith({ sources: [source], tools_used: ['search_medical_knowledge'] }),
  })
  await send('First')
  const sources = within(await screen.findByRole('region', { name: 'Medical sources' }))
  expect(sources.getByRole('link', { name: 'Synthetic page' })).toHaveAttribute('href', source.url)
  expect(sources.getByText('Synthetic source · page 3')).toBeVisible()
  expect(sources.getByText('Synthetic passage.')).toBeInTheDocument()
  expect(screen.queryByText(/No medical source was checked|cited none/)).not.toBeInTheDocument()
})

test('says when a search in the medical documents led to no citation', async () => {
  open('/assistant', { '/ai/chat/': replyWith({ tools_used: ['search_medical_knowledge'] }) })
  await send('First')
  expect(await screen.findByText(/searched the approved medical documents/)).toBeVisible()
})
