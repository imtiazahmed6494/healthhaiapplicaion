import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router'
import { expect, test, vi } from 'vitest'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthProvider.jsx'
import { fakeApi } from '../test/fake-api.js'

const user = { id: '1', email: 'synthetic.user@example.com' }
const emptyPage = { count: 0, next: null, results: [] }

/** Stands in for the phone's own back button. */
function PhoneBack() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>Phone back</button>
}

function open(path) {
  fakeApi({
    '/auth/refresh/': () => [200, { access: 'token', user }],
    '/health/history/': () => [200, emptyPage],
    '/health/timeline/': () => [200, emptyPage],
    '/reminders/': () => [200, emptyPage],
  })
  render(
    <MemoryRouter initialEntries={[path]}>
      <PhoneBack />
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

const tabs = async () => within(await screen.findByRole('navigation', { name: 'Tabs' }))
const click = (role, name) => userEvent.click(screen.getByRole(role, { name }))

test('marks the tab of the current screen and returns to it with Back', async () => {
  open('/dashboard')
  await userEvent.click((await tabs()).getByRole('link', { name: 'More' }))
  expect(screen.getByRole('heading', { name: 'More' })).toBeVisible()

  const main = within(screen.getByRole('main'))
  expect(main.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  await userEvent.click(main.getByRole('link', { name: 'Settings' }))
  expect(screen.getByRole('heading', { name: 'Settings' })).toBeVisible()
  expect((await tabs()).getByRole('link', { name: 'More' })).toHaveAttribute('aria-current', 'page')

  await click('button', 'Back')
  expect(screen.getByRole('heading', { name: 'More' })).toBeVisible()
})

test("the phone's back button closes a form and stays on the page", async () => {
  open('/health-records/conditions')
  await userEvent.click(await screen.findByRole('button', { name: 'Add condition' }))
  expect(screen.getByRole('dialog', { name: 'Add condition' })).toBeVisible()

  await userEvent.click(screen.getByText('Phone back'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Conditions' })).toHaveFocus()

  await click('button', 'Add condition')
  await click('button', 'Close')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Conditions' })).toBeVisible()
})

test('offers installation only when the browser allows it', async () => {
  await import('../features/install/install-prompt.js')
  open('/more')
  await screen.findByRole('heading', { name: 'More' })
  expect(screen.queryByRole('button', { name: 'Install app' })).not.toBeInTheDocument()

  const event = Object.assign(new Event('beforeinstallprompt'), { prompt: vi.fn() })
  act(() => window.dispatchEvent(event))
  await click('button', 'Install app')
  expect(event.prompt).toHaveBeenCalledOnce()
  expect(screen.queryByRole('button', { name: 'Install app' })).not.toBeInTheDocument()
})
