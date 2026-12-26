import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from '../../App.jsx'
import { AuthProvider } from '../../context/AuthProvider.jsx'
import { fakeApi } from '../../test/fake-api.js'

const field = (name, type, more = {}) => ({
  name,
  type,
  read_only: false,
  required: true,
  nullable: false,
  max_length: null,
  ...more,
})
const allergies = {
  name: 'health_records_allergy',
  model: 'allergy',
  count: 1,
  can_add: true,
  columns: ['user', 'allergen', 'severity'],
  fields: [
    field('id', 'text', { read_only: true, required: false }),
    field('user', 'reference', { table: 'accounts_user' }),
    field('allergen', 'text', { max_length: 200 }),
    field('severity', 'choice', {
      required: false,
      choices: [{ value: 'mild', label: 'Mild' }],
    }),
    field('noted_on', 'date', { required: false, nullable: true }),
    field('metadata', 'json', { required: false }),
    field('is_checked', 'boolean', { required: false }),
  ],
}
const row = {
  id: 'a1',
  label: 'Synthetic pollen',
  values: {
    id: 'a1',
    user: 'u1',
    allergen: 'Synthetic pollen',
    severity: 'mild',
    noted_on: null,
    metadata: {},
    is_checked: true,
  },
  labels: { user: 'synthetic.a@example.com' },
}
const person = { id: 'u2', label: 'synthetic.b@example.com', values: {}, labels: {} }
const pageOf = (results) => [200, { count: results.length, next: null, results }]
const TABLE = '/admin/database/health_records_allergy/'

function open(path, routes = {}, isSuperuser = true) {
  const user = { id: '1', email: 'admin@example.com', is_staff: true, is_superuser: isSuperuser }
  const calls = fakeApi({
    '/auth/refresh/': () => [200, { access: 'token', user }],
    '/admin/database/': () => [200, [allergies]],
    '/admin/database/accounts_user/': () => pageOf([person]),
    [`GET ${TABLE}`]: () => pageOf([row]),
    ...routes,
  })
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  return (method, url) => calls.filter((call) => call.method === method && call.url === url)
}

const click = async (name) => userEvent.click(await screen.findByRole('button', { name }))

test('is closed to staff without full database access', async () => {
  const sent = open(
    '/admin-dashboard/database',
    { '/admin/overview/': () => [500, {}] },
    false,
  )
  expect(await screen.findByText('The overview could not be loaded.')).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Database' })).not.toBeInTheDocument()
  expect(sent('GET', '/admin/database/')).toHaveLength(0)
})

test('lists the tables and opens one', async () => {
  open('/admin-dashboard/database')
  await userEvent.click(await screen.findByRole('link', { name: /Allergies.*1 rows/ }))
  expect(await screen.findByRole('cell', { name: 'synthetic.a@example.com' })).toBeVisible()
  expect(screen.getByRole('cell', { name: 'Mild' })).toBeVisible()
})

test('adds a row that refers to another table', async () => {
  const sent = open(`/admin-dashboard/database/${allergies.name}`, {
    [`POST ${TABLE}`]: () => [201, row],
  })
  await click('Add row')
  await screen.findByRole('option', { name: person.label })
  await userEvent.selectOptions(screen.getByLabelText('User'), 'u2')
  await userEvent.type(screen.getByLabelText('Allergen'), 'Synthetic dust')
  const json = screen.getByLabelText('Technical details (JSON)')
  await userEvent.clear(json)
  await click('Save')
  expect(await screen.findByText('This is not valid JSON.')).toBeVisible()
  await userEvent.type(json, '[[]')
  await click('Save')
  expect(await screen.findByText('Saved.')).toBeVisible()
  expect(sent('POST', TABLE)[0].body).toEqual({
    user: 'u2',
    allergen: 'Synthetic dust',
    severity: '',
    noted_on: null,
    metadata: [],
    is_checked: false,
  })
})

test('edits a row and shows what the server refuses', async () => {
  let refused = true
  const sent = open(`/admin-dashboard/database/${allergies.name}`, {
    [`${TABLE}a1/`]: () => (refused ? [400, { allergen: ['Too long.'] }] : [200, row]),
  })
  await click('Edit Synthetic pollen')
  await click('Save')
  expect(await screen.findByText('Too long.')).toBeVisible()
  refused = false
  await click('Save')
  expect(await screen.findByText('Saved.')).toBeVisible()
  expect(sent('PATCH', `${TABLE}a1/`)[1].body).toMatchObject({ user: 'u1', is_checked: true })
})

test('says what else a delete removes before deleting', async () => {
  const deletes = [{ table: 'x', model: 'message', count: 3 }]
  const sent = open(`/admin-dashboard/database/${allergies.name}`, {
    [`GET ${TABLE}a1/`]: () => [200, { ...row, deletes, protected: false }],
    [`DELETE ${TABLE}a1/`]: () => [204],
  })
  await click('Delete Synthetic pollen')
  expect(await screen.findByText('Also deletes: Chat messages (3)')).toBeVisible()
  expect(sent('DELETE', `${TABLE}a1/`)).toHaveLength(0)
  await click('Delete')
  expect(await screen.findByText('Deleted.')).toBeVisible()
  expect(sent('DELETE', `${TABLE}a1/`)).toHaveLength(1)
})
