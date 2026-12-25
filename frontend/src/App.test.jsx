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

test('offers a retry when the server is down at startup', async () => {
  let up = false
  open('/dashboard', { '/auth/refresh/': () => (up ? [200, session] : null) })
  const retry = await screen.findByRole('button', { name: 'Try again' })
  up = true
  await userEvent.click(retry)
  expect(await screen.findByText(`Signed in as ${user.email}`)).toBeVisible()
})
