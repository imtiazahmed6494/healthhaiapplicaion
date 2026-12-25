import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthProvider.jsx'
import { fakeApi } from '../test/fake-api.js'
import { today } from '../utils/dates.js'

const user = { id: '1', email: 'synthetic.user@example.com' }
const signedIn = { '/auth/refresh/': () => [200, { access: 'token', user }] }
const signedOut = { '/auth/refresh/': () => [401, {}] }
const pageOf = (results) => [200, { count: results.length, next: null, results }]
const doctor = {
  id: 'd1',
  name: 'Sample Cardiologist 1',
  specialty: { slug: 'cardiology', name: 'Cardiology', description: '' },
  facility: 'Sample Hospital',
  city: 'Dhaka',
  verification_status: 'sample',
}

function open(path, routes) {
  const calls = fakeApi(routes)
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return (url) => calls.filter((call) => call.url === url)
}

const click = async (name) => userEvent.click(await screen.findByRole('button', { name }))
const fill = async (label, text) => userEvent.type(await screen.findByLabelText(label), text)

test('asks for a reset link without saying whether the account exists', async () => {
  const sent = open('/login', { ...signedOut, '/auth/password-reset/': () => [204] })
  await userEvent.click(await screen.findByRole('link', { name: 'Forgot your password?' }))
  await fill('Email', user.email)
  await click('Send link')
  expect(await screen.findByText(/^If synthetic.user@example.com has an account/)).toBeVisible()
  expect(sent('/auth/password-reset/')[0].body).toEqual({ email: user.email })
})

test('sets a new password from an emailed link, even while signed in', async () => {
  let expired = true
  const sent = open('/reset-password#uid=abc&token=t-1', {
    ...signedIn,
    '/auth/password-reset/confirm/': () =>
      expired ? [400, { detail: ['This link is not valid or has expired.'] }] : [204],
  })
  await fill('New password', 'new-password')
  await fill('Confirm new password', 'new-password')
  await click('Change password')
  expect(await screen.findByText('This link is not valid or has expired.')).toBeVisible()
  expired = false
  await click('Change password')
  await userEvent.click(await screen.findByRole('link', { name: 'Log in with your new password' }))
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
  expect(sent('/auth/password-reset/confirm/')[1].body).toEqual({
    uid: 'abc',
    token: 't-1',
    new_password: 'new-password',
  })
})

test('explains an incomplete reset link', async () => {
  open('/reset-password', signedOut)
  expect(await screen.findByText(/This link is incomplete/)).toBeVisible()
})

test('sends a consultation request only with consent', async () => {
  const sent = open('/doctors/d1', {
    ...signedIn,
    '/doctors/d1/': () => [200, doctor],
    '/consultations/consent/': () => [200, { text: 'Synthetic consent text.' }],
    '/consultations/': () => [201, {}],
  })
  expect(await screen.findByText(/no real consultation will follow/)).toBeVisible()
  const consent = await screen.findByLabelText('Synthetic consent text.')
  await click('Send request')
  expect(sent('/consultations/')).toHaveLength(0)
  await userEvent.click(consent)
  await click('Send request')
  expect(await screen.findByText(/Request sent/)).toBeVisible()
  expect(sent('/consultations/')[0].body).toEqual({
    doctor_id: 'd1',
    message: '',
    preferred_date: null,
    consent: true,
  })
})

test('lists and cancels consultation requests', async () => {
  let status = 'requested'
  open('/consultations', {
    ...signedIn,
    '/consultations/': () =>
      pageOf([{ id: 'c1', doctor, message: '', preferred_date: null, request_status: status }]),
    '/consultations/c1/cancel/': () => {
      status = 'cancelled'
      return [200, {}]
    },
  })
  expect(await screen.findByText('Waiting for an answer')).toBeVisible()
  await click('Cancel request for Sample Cardiologist 1')
  expect(await screen.findByText('Cancelled by you')).toBeVisible()
  expect(screen.queryByRole('button', { name: /Cancel request/ })).not.toBeInTheDocument()
})

test('adds a reminder that starts today', async () => {
  const sent = open('/reminders', { ...signedIn, '/reminders/': () => pageOf([]) })
  await click('Add reminder')
  await fill('Remind me to', 'Drink water')
  await fill('Time', '08:30')
  await click('Save')
  await screen.findByText('No reminders yet.')
  expect(sent('/reminders/').find((call) => call.method === 'POST').body).toEqual({
    title: 'Drink water',
    time_of_day: '08:30',
    start_date: today(),
    end_date: null,
  })
})

test('shows today’s reminders on the dashboard', async () => {
  const sent = open('/dashboard', {
    ...signedIn,
    '/health/timeline/': () => pageOf([]),
    '/reminders/': () => pageOf([{ id: 'r1', title: 'Drink water', time_of_day: '08:30' }]),
  })
  expect(await screen.findByText('Drink water')).toBeVisible()
  expect(sent('/reminders/')[0].params).toEqual({ on: today() })
})

test('shows trends as a readable table, or says there is nothing to count', async () => {
  open('/health-trends', {
    ...signedIn,
    '/health/trends/': () => [
      200,
      {
        months: [
          { month: '2025-12-01', count: 0 },
          { month: '2026-01-01', count: 3 },
        ],
        symptoms: [{ name: 'headache', count: 2 }],
      },
    ],
  })
  const table = await screen.findByRole('table', { name: 'Incidents each month' })
  expect(within(table).getByRole('row', { name: 'Jan 2026 3' })).toBeVisible()
  expect(within(table).getByRole('row', { name: 'Dec 2025 0' })).toBeVisible()
  expect(screen.getByRole('row', { name: 'Headache 2' })).toBeVisible()
})
