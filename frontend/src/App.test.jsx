import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from './App.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import { fakeApi } from './test/fake-api.js'

const user = { id: '1', email: 'synthetic.user@example.com' }
const session = { access: 'token', user }
const emptyPage = { count: 0, next: null, results: [] }
const dashboard = {
  '/health/timeline/': () => [200, emptyPage],
  '/reminders/': () => [200, emptyPage],
}
const signedOut = { '/auth/refresh/': () => [401, {}] }

function open(path, routes) {
  const calls = fakeApi({ ...dashboard, ...routes })
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return calls
}

async function fillLogin() {
  await userEvent.type(await screen.findByLabelText('Email'), user.email)
  await userEvent.type(screen.getByLabelText('Password'), 'a-password')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

test('sends signed-out visitors to the login page', async () => {
  open('/dashboard', signedOut)
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
})

test('restores a session after a reload', async () => {
  open('/dashboard', { '/auth/refresh/': () => [200, session] })
  expect(await screen.findByText(`Signed in as ${user.email}`)).toBeVisible()
})

test('logs in and out', async () => {
  open('/login', {
    ...signedOut,
    '/auth/login/': () => [200, session],
    '/auth/logout/': () => [204],
  })
  await fillLogin()
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
})

test('does not claim to log out when the server is unreachable', async () => {
  open('/dashboard', { '/auth/refresh/': () => [200, session], '/auth/logout/': () => null })
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))
  expect(await screen.findByText(/You are still signed in/)).toBeVisible()
})

test.each([
  [[401, { detail: 'Email or password is incorrect.' }], 'Email or password is incorrect.'],
  [[429, {}], /Too many attempts/],
  [null, /could not reach the server/],
])('explains a failed login (%j)', async (result, message) => {
  open('/login', { ...signedOut, '/auth/login/': () => result })
  await fillLogin()
  expect(await screen.findByText(message)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
})

test('checks that passwords match before registering, then shows server errors', async () => {
  const calls = open('/register', {
    ...signedOut,
    '/auth/register/': () => [400, { email: ['An account with this email already exists.'] }],
  })
  await userEvent.type(await screen.findByLabelText('Email'), user.email)
  await userEvent.type(screen.getByLabelText('Password'), 'a-password')
  await userEvent.type(screen.getByLabelText('Confirm password'), 'a-passwor')
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(await screen.findByText('The passwords do not match.')).toBeVisible()
  expect(calls.some((call) => call.url === '/auth/register/')).toBe(false)

  await userEvent.type(screen.getByLabelText('Confirm password'), 'd')
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(await screen.findByText('An account with this email already exists.')).toBeVisible()
})

test('tells a new user to wait for approval instead of signing in', async () => {
  open('/register', { ...signedOut, '/auth/register/': () => [201, { email: user.email }] })
  await userEvent.type(await screen.findByLabelText('Email'), user.email)
  await userEvent.type(screen.getByLabelText('Password'), 'a-password')
  await userEvent.type(screen.getByLabelText('Confirm password'), 'a-password')
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(await screen.findByRole('heading', { name: 'Waiting for approval' })).toBeVisible()
  await userEvent.click(screen.getByRole('link', { name: 'Back to log in' }))
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
})

test('offers a retry when the server is down at startup', async () => {
  let up = false
  open('/dashboard', { '/auth/refresh/': () => (up ? [200, session] : null) })
  const retry = await screen.findByRole('button', { name: 'Try again' })
  up = true
  await userEvent.click(retry)
  expect(await screen.findByText(`Signed in as ${user.email}`)).toBeVisible()
})

test('logs in as the chosen role and opens its home page', async () => {
  const admin = { ...user, is_staff: true }
  const calls = open('/dashboard', {
    ...signedOut,
    '/auth/login/': () => [200, { access: 'token', user: admin }],
    '/admin/overview/': () => null,
  })
  expect(await screen.findByRole('radio', { name: 'User' })).toBeChecked()
  await userEvent.click(screen.getByRole('radio', { name: 'Administrator' }))
  expect(screen.queryByRole('link', { name: 'Create an account' })).not.toBeInTheDocument()
  await fillLogin()
  expect(await screen.findByRole('navigation', { name: 'Admin pages' })).toBeVisible()
  expect(calls.find((call) => call.url === '/auth/login/').body.role).toBe('admin')
})

test('says when the account does not fit the chosen role', async () => {
  const detail = 'This is not an administrator account. Choose User to log in.'
  open('/login?role=admin', { ...signedOut, '/auth/login/': () => [400, { detail: [detail] }] })
  await fillLogin()
  expect(await screen.findByText(detail)).toBeVisible()
})

test.each([
  ['/admin-dashboard/users', 'Administrator'],
  ['/doctor-dashboard', 'Doctor'],
  ['/reminders', 'User'],
])('preselects the role for %s', async (path, name) => {
  open(path, signedOut)
  expect(await screen.findByRole('radio', { name })).toBeChecked()
})

test('a doctor logs in and answers a request', async () => {
  const request = {
    id: 'c1',
    user_email: 'synthetic.a@example.com',
    doctor_name: 'Sample',
    specialty_name: 'Cardiology',
    facility: 'Sample Hospital',
    message: 'Synthetic message',
    preferred_date: null,
    request_status: 'requested',
    created_at: '2026-12-26T09:00:00Z',
  }
  const calls = open('/login', {
    ...signedOut,
    '/auth/login/': () => [200, { access: 'token', user: { ...user, doctor_name: 'Sample' } }],
    '/doctor/consultations/': () => [200, { count: 1, next: null, results: [request] }],
    '/doctor/consultations/c1/answer/': () => [200, request],
  })
  await userEvent.click(await screen.findByRole('radio', { name: 'Doctor' }))
  await fillLogin()
  await userEvent.click(await screen.findByRole('button', { name: /^Confirm: synthetic/ }))
  expect(await screen.findByText('Request from synthetic.a@example.com confirmed.')).toBeVisible()
  expect(calls.find((call) => call.url === '/auth/login/').body.role).toBe('doctor')
  expect(calls.find((call) => call.url.endsWith('/answer/')).body.request_status).toBe('confirmed')
})

test('keeps ordinary accounts out of the doctor dashboard', async () => {
  open('/doctor-dashboard', { '/auth/refresh/': () => [200, session] })
  expect(await screen.findByText(`Signed in as ${user.email}`)).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Patient requests' })).not.toBeInTheDocument()
})
