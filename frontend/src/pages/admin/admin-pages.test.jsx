import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from '../../App.jsx'
import { AuthProvider } from '../../context/AuthProvider.jsx'
import { fakeApi } from '../../test/fake-api.js'

const pageOf = (results) => [200, { count: results.length, next: null, results }]
const signedIn = (isStaff) => ({
  '/auth/refresh/': () => [
    200,
    { access: 'token', user: { id: '1', email: 'admin@example.com', is_staff: isStaff } },
  ],
})
const overview = {
  users: { total: 12, inactive: 1, awaiting_approval: 2, new_this_week: 3 },
  doctors: { sample: 24, unverified: 1, verified: 2 },
  consultations: { requested: 4, confirmed: 2, declined: 0, completed: 5, cancelled: 1 },
  sign_ups: [{ month: '2026-12-01', count: 12 }],
  activity: [
    {
      id: 1,
      time: '2026-12-25T08:00:00Z',
      admin: 'admin@example.com',
      action: 'changed',
      type: 'consultation',
      name: '',
      detail: 'Confirmed',
    },
  ],
}

function open(path, routes, isStaff = true) {
  const calls = fakeApi({ ...signedIn(isStaff), ...routes })
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return (url, method) => calls.filter((call) => call.url === url && call.method === method)
}

const click = async (name) => userEvent.click(await screen.findByRole('button', { name }))
const fill = async (label, text) => userEvent.type(await screen.findByLabelText(label), text)

test('keeps ordinary users out and does not show them the link', async () => {
  const sent = open(
    '/admin-dashboard',
    { '/health/timeline/': () => pageOf([]), '/reminders/': () => pageOf([]) },
    false,
  )
  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  expect(sent('/admin/overview/', 'GET')).toHaveLength(0)
})

test('shows totals and recent activity', async () => {
  open('/admin-dashboard', { '/admin/overview/': () => [200, overview] })
  expect(await screen.findByRole('link', { name: /Requests to answer 4/ })).toBeVisible()
  expect(screen.getByRole('link', { name: /Doctors 27/ })).toBeVisible()
  expect(screen.getByRole('link', { name: /Accounts to approve 2/ })).toHaveAttribute(
    'href',
    '/admin-dashboard/users?status=waiting',
  )
  const requests = screen.getByRole('table', { name: 'Consultation requests' })
  expect(within(requests).getByRole('row', { name: 'Completed 5' })).toBeVisible()
  expect(screen.getByText('Changed a consultation request: Confirmed')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
})

const request = {
  id: 'c1',
  user_email: 'synthetic.a@example.com',
  doctor_name: 'Sample Cardiologist 1',
  specialty_name: 'Cardiology',
  facility: 'Sample Hospital',
  message: 'Synthetic message',
  preferred_date: null,
  request_status: 'requested',
  created_at: '2026-12-25T08:00:00Z',
}

test('answers a request, asking first before declining', async () => {
  let refused = true
  const sent = open('/admin-dashboard/requests', {
    '/admin/consultations/': () => pageOf([request]),
    '/admin/consultations/c1/answer/': () =>
      refused ? [400, { detail: 'This request has changed.' }] : [200, request],
  })
  await click(/^Decline/)
  expect(sent('/admin/consultations/c1/answer/', 'POST')).toHaveLength(0)
  await click('Go back')
  await click(/^Confirm/)
  expect(await screen.findByText('This request has changed.')).toBeVisible()
  refused = false
  await click(/^Decline/)
  await click('Decline')
  expect(await screen.findByText('Request from synthetic.a@example.com declined.')).toBeVisible()
  const answers = sent('/admin/consultations/c1/answer/', 'POST').map((call) => call.body)
  expect(answers).toEqual([{ request_status: 'confirmed' }, { request_status: 'declined' }])
  expect(sent('/admin/consultations/', 'GET')[0].params).toEqual({ status: 'requested', page: 1 })
})

test('adds a doctor and searches the directory', async () => {
  const sent = open('/admin-dashboard/doctors', {
    '/specialties/': () => [200, [{ slug: 'cardiology', name: 'Cardiology' }]],
    '/admin/doctors/': () => pageOf([]),
  })
  await click('Add doctor')
  await fill('Name', 'Test Alpha')
  await userEvent.selectOptions(screen.getByLabelText('Specialty'), 'cardiology')
  await fill('Hospital or clinic', 'North Hospital')
  await fill('City', 'Dhaka')
  await click('Save')
  await screen.findByText('No doctors found.')
  expect(sent('/admin/doctors/', 'POST')[0].body).toEqual({
    name: 'Test Alpha',
    account_email: '',
    specialty: 'cardiology',
    facility: 'North Hospital',
    city: 'Dhaka',
    address: '',
    contact_information: '',
    verification_status: 'unverified',
  })
  await fill('Name or hospital', 'north')
  await click('Search')
  await screen.findByText('No doctors found.')
  expect(sent('/admin/doctors/', 'GET').at(-1).params).toEqual({ search: 'north', page: 1 })
})

test('deactivates ordinary accounts but not administrators', async () => {
  const account = { date_joined: '2026-12-25T08:00:00Z', is_active: true }
  const sent = open('/admin-dashboard/users', {
    '/admin/users/': () =>
      pageOf([
        { ...account, id: 'u1', email: 'admin@example.com', is_staff: true },
        { ...account, id: 'u2', email: 'synthetic.a@example.com', is_staff: false },
      ]),
    '/admin/users/u2/': () => [200, {}],
  })
  expect(await screen.findAllByRole('button', { name: /^Deactivate/ })).toHaveLength(1)
  await click(/^Deactivate/)
  await click('Deactivate')
  expect(await screen.findByText('synthetic.a@example.com deactivated.')).toBeVisible()
  expect(sent('/admin/users/u2/', 'PATCH')[0].body).toEqual({ is_active: false })
})

test('approves and rejects new accounts', async () => {
  const account = {
    id: 'u3',
    email: 'new@example.com',
    date_joined: '2026-12-25T08:00:00Z',
    is_active: false,
    awaiting_approval: true,
    is_staff: false,
  }
  const sent = open('/admin-dashboard/users?status=waiting', {
    '/admin/users/': () => pageOf([account]),
    '/admin/users/u3/': () => [200, {}],
  })
  await click('Approve: new@example.com')
  expect(await screen.findByText('new@example.com approved.')).toBeVisible()
  await click('Reject: new@example.com')
  await click('Reject')
  expect(await screen.findByText('new@example.com rejected.')).toBeVisible()
  const answers = sent('/admin/users/u3/', 'PATCH').map((call) => call.body)
  expect(answers).toEqual([{ is_active: true }, { is_active: false }])
  expect(sent('/admin/users/', 'GET')[0].params).toEqual({ status: 'waiting', page: 1 })
})
