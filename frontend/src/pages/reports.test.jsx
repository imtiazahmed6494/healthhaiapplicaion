import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthProvider.jsx'
import { apiClient } from '../services/api-client.js'
import { fakeApi } from '../test/fake-api.js'

const report = {
  id: 'r1',
  title: 'Synthetic blood test',
  report_date: null,
  notes: '',
  file_name: 'blood.pdf',
  file_size: 2_500_000,
  source_type: 'user',
  verification_status: 'unverified',
}
const user = { id: '1', email: 'synthetic.user@example.com' }
let reports

beforeEach(() => {
  reports = []
})

function open(routes) {
  fakeApi({
    '/auth/refresh/': () => [200, { access: 'token', user }],
    'GET /health/reports/': () => [200, { count: reports.length, next: null, results: reports }],
    ...routes,
  })
  render(
    <MemoryRouter initialEntries={['/health-records/reports']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

// jsdom does not see simulated files when it checks required fields, so skip that check.
const save = () => fireEvent.submit(screen.getByRole('form', { name: 'Add report' }))
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }))

test('uploads a file as form data without empty fields', async () => {
  open({})
  let sent
  const post = vi.spyOn(apiClient, 'post').mockImplementation(async (url, form) => {
    sent = form
    reports = [report]
    return { data: report }
  })
  await click('Add report')
  await userEvent.type(screen.getByLabelText('Title'), report.title)
  await userEvent.upload(screen.getByLabelText('File'), new File(['%PDF-'], 'blood.pdf'))
  save()
  expect(await screen.findByText('blood.pdf, 2.4 MB')).toBeVisible()
  expect(post).toHaveBeenCalledOnce()
  expect(sent.get('title')).toBe(report.title)
  expect(sent.get('file').name).toBe('blood.pdf')
  expect(sent.has('report_date')).toBe(false)
})

test('refuses a file over the limit before sending it', async () => {
  open({})
  const post = vi.spyOn(apiClient, 'post')
  await click('Add report')
  await userEvent.type(screen.getByLabelText('Title'), 'Large')
  const large = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large.pdf')
  await userEvent.upload(screen.getByLabelText('File'), large)
  save()
  expect(await screen.findByText('The file is larger than 10 MB.')).toBeVisible()
  expect(post).not.toHaveBeenCalled()
})

test('edits the details without asking for the file again', async () => {
  reports = [report]
  open({ 'PATCH /health/reports/r1/': (_, body) => [200, { ...report, ...body }] })
  await click('Edit Synthetic blood test')
  expect(screen.getByLabelText('Title')).toHaveValue(report.title)
  expect(screen.queryByLabelText('File')).not.toBeInTheDocument()
})

test('opens a file in a new tab, and closes the tab if that fails', async () => {
  reports = [report]
  let available = false
  open({ '/health/reports/r1/file/': () => (available ? [200, new Blob(['%PDF-'])] : null) })
  const tab = { close: vi.fn(), location: { replace: vi.fn() } }
  vi.spyOn(window, 'open').mockReturnValue(tab)
  URL.createObjectURL = vi.fn(() => 'blob:synthetic')

  await click('Open Synthetic blood test')
  expect(await screen.findByText('The file could not be opened.')).toBeVisible()
  expect(tab.close).toHaveBeenCalledOnce()

  available = true
  await click('Open Synthetic blood test')
  await vi.waitFor(() => expect(tab.location.replace).toHaveBeenCalledWith('blob:synthetic'))
})
