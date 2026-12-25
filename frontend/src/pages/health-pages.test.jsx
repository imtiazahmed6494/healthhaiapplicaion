import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthProvider.jsx'
import { fakeApi } from '../test/fake-api.js'

const provenance = { source_type: 'user', verification_status: 'unverified' }
const pageOf = (results, extra) => [200, { count: results.length, next: null, results, ...extra }]

function open(path, routes) {
  const user = { id: '1', email: 'synthetic.user@example.com' }
  const calls = fakeApi({ '/auth/refresh/': () => [200, { access: 'token', user }], ...routes })
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return { calls, sent: (method) => calls.filter((call) => call.method === method) }
}

const click = async (name) => userEvent.click(await screen.findByRole('button', { name }))

test('adds, edits and deletes a record', async () => {
  let records = []
  const { sent } = open('/health-records/conditions', {
    'GET /health/history/': () => pageOf(records),
    'POST /health/history/': (_, body) => {
      records = [{ id: 'r1', ...provenance, ...body }]
      return [201, records[0]]
    },
    'PATCH /health/history/r1/': (_, body) => {
      records = [{ ...records[0], ...body }]
      return [200, records[0]]
    },
    'DELETE /health/history/r1/': () => {
      records = []
      return [204]
    },
  })
  expect(await screen.findByText('No conditions recorded.')).toBeVisible()

  await click('Add condition')
  expect(screen.getByLabelText('Condition')).toHaveFocus()
  await userEvent.type(screen.getByLabelText('Condition'), 'Synthetic condition')
  await click('Save')
  expect(await screen.findByRole('heading', { name: 'Synthetic condition' })).toBeVisible()
  expect(screen.getByText('Added by you, not verified by a clinician')).toBeVisible()
  expect(sent('POST').at(-1).body).toEqual({
    condition_name: 'Synthetic condition',
    diagnosed_date: null,
    description: '',
  })

  await click('Edit Synthetic condition')
  await userEvent.type(screen.getByLabelText('Notes'), 'A note')
  await click('Save')
  expect(await screen.findByText('A note', { selector: 'p' })).toBeVisible()

  await click('Delete Synthetic condition')
  expect(sent('DELETE')).toHaveLength(0)
  await click('Delete')
  expect(await screen.findByText('No conditions recorded.')).toBeVisible()
})

test('sends incident symptoms and keeps the form open when the server rejects them', async () => {
  // Missing when the app is opened over plain http from another device.
  vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
    throw new TypeError('crypto.randomUUID is not a function')
  })
  const { sent } = open('/health-records/incidents', {
    'GET /health/incidents/': () => pageOf([]),
    'POST /health/incidents/': () => [
      400,
      { symptoms: [{ symptom_name: ['This field may not be blank.'] }, {}] },
    ],
  })
  await click('Add incident')
  await userEvent.type(screen.getByLabelText('What happened'), 'Synthetic incident')
  await userEvent.type(screen.getByLabelText('Date'), '2026-01-05')
  await click('Add a symptom')
  await click('Add a symptom')
  const [first, second] = screen.getAllByRole('group', { name: /^Symptom \d/ })
  await userEvent.type(within(first).getByLabelText('Symptom'), 'Removed')
  await userEvent.type(within(second).getByLabelText('Symptom'), 'Dizziness')
  await click('Remove symptom 1')
  await click('Save')
  expect(await screen.findByText('This field may not be blank.')).toBeVisible()
  expect(screen.getByLabelText('Symptom')).toHaveValue('Dizziness')
  expect(sent('POST').at(-1).body).toMatchObject({
    incident_date: '2026-01-05',
    symptoms: [{ symptom_name: 'Dizziness', onset_description: '', user_reported_severity: '' }],
  })
})

test('loads further pages, and can retry a failed one', async () => {
  let failing = true
  const allergy = (id) => ({ id, allergen: `Synthetic ${id}`, severity: '', ...provenance })
  open('/health-records/allergies', {
    '/health/allergies/': ({ params }) => {
      if (params.page === 1) return pageOf([allergy('a')], { count: 2, next: 'page 2' })
      return failing ? null : pageOf([allergy('b')], { count: 2 })
    },
  })
  await click('Show more')
  expect(await screen.findByText('This list could not be loaded.')).toBeVisible()
  failing = false
  await click('Try again')
  expect(await screen.findByText('Synthetic b')).toBeVisible()
  expect(screen.getByText('Synthetic a')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument()
})

test('shows the timeline with sources and symptoms', async () => {
  open('/health-timeline', {
    '/health/timeline/': () =>
      pageOf([
        {
          kind: 'incident',
          record_id: '1',
          date: '2026-01-05',
          title: 'Synthetic incident',
          symptoms: ['Headache', 'Dizziness'],
          source: 'user',
          verification: 'unverified',
        },
      ]),
  })
  expect(await screen.findByText('5 January 2026')).toBeVisible()
  expect(screen.getByText('Symptoms: Headache, Dizziness')).toBeVisible()
})

test('saves the profile and sends an empty date as null', async () => {
  const profile = {
    display_name: '',
    date_of_birth: null,
    blood_group: '',
    preferred_language: 'en',
  }
  const { sent } = open('/profile', {
    'GET /profile/': () => [200, profile],
    'PATCH /profile/': (_, body) => [200, body],
  })
  await userEvent.type(await screen.findByLabelText('Name'), 'Synthetic A')
  await userEvent.selectOptions(screen.getByLabelText('Preferred language'), 'bn')
  await click('Save')
  // The whole app changes to the chosen language.
  expect(await screen.findByLabelText('পছন্দের ভাষা')).toHaveValue('bn')
  expect(sent('PATCH')[0].body).toEqual({
    ...profile,
    display_name: 'Synthetic A',
    preferred_language: 'bn',
  })
})
