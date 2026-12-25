import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthProvider.jsx'
import { fakeApi } from '../test/fake-api.js'

const cardiology = { slug: 'cardiology', name: 'Cardiology', description: 'Heart.' }
const doctor = {
  id: 'd1',
  name: 'Sample Cardiologist 1',
  specialty: cardiology,
  facility: 'Sample Hospital Dhaka',
  city: 'Dhaka',
  address: '',
  contact_information: '',
  verification_status: 'sample',
}

function open(path, routes) {
  const user = { id: '1', email: 'synthetic.user@example.com' }
  const calls = fakeApi({
    '/auth/refresh/': () => [200, { access: 'token', user }],
    '/specialties/': () => [200, [cardiology]],
    '/consultations/consent/': () => [200, { text: 'Synthetic consent text.' }],
    '/doctors/cities/': () => [200, ['Dhaka', 'Sylhet']],
    ...routes,
  })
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

test('searches the directory and labels sample doctors', async () => {
  const sent = open('/doctors', {
    '/doctors/': ({ params }) => {
      const results = params.city === 'Sylhet' ? [] : [doctor]
      return [200, { count: results.length, next: null, results }]
    },
  })
  expect(await screen.findByText('Sample entry, not a real doctor')).toBeVisible()
  await screen.findByRole('option', { name: 'Sylhet' })
  await fill('Name or hospital', 'sample')
  await userEvent.selectOptions(screen.getByLabelText('Specialty'), 'cardiology')
  await userEvent.selectOptions(screen.getByLabelText('City'), 'Sylhet')
  await click('Search')
  expect(await screen.findByText('No doctors match your search.')).toBeVisible()
  expect(sent('/doctors/').at(-1).params).toEqual({
    search: 'sample',
    specialty: 'cardiology',
    city: 'Sylhet',
    page: 1,
  })
  expect(screen.getByLabelText('City')).toHaveValue('Sylhet')
})

test('shows doctor details without empty rows', async () => {
  open('/doctors/d1', { '/doctors/d1/': () => [200, doctor] })
  expect(await screen.findByRole('heading', { name: doctor.name })).toBeVisible()
  expect(screen.getByText('Sample entry, not a real doctor')).toBeVisible()
  expect(screen.queryByText('Contact')).not.toBeInTheDocument()
})

test('explains that a doctor is missing', async () => {
  open('/doctors/gone', { '/doctors/gone/': () => [404, { detail: 'Not found.' }] })
  expect(await screen.findByText('This doctor is not in the directory')).toBeVisible()
})

test('changes the password', async () => {
  const sent = open('/settings', {
    '/auth/change-password/': () => [200, { access: 'new', user: {} }],
  })
  await fill('Current password', 'old-password')
  await fill('New password', 'new-password')
  await fill('Confirm new password', 'different')
  await click('Change password')
  expect(await screen.findByText('The passwords do not match.')).toBeVisible()
  expect(sent('/auth/change-password/')).toHaveLength(0)

  await userEvent.clear(screen.getByLabelText('Confirm new password'))
  await fill('Confirm new password', 'new-password')
  await click('Change password')
  expect(await screen.findByText('Password changed')).toBeVisible()
  expect(sent('/auth/change-password/')[0].body).toEqual({
    current_password: 'old-password',
    new_password: 'new-password',
  })
  expect(screen.getByLabelText('Current password')).toHaveValue('')
})

test('deletes the account only with the right password', async () => {
  open('/settings', {
    '/auth/delete-account/': (_, body) =>
      body.current_password === 'right'
        ? [204]
        : [400, { current_password: ['This password is incorrect.'] }],
  })
  await fill('Password', 'wrong')
  await click('Delete my account and records')
  expect(await screen.findByText('This password is incorrect.')).toBeVisible()
  await userEvent.clear(screen.getByLabelText('Password'))
  await fill('Password', 'right')
  await click('Delete my account and records')
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
})
