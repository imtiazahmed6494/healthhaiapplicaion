import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthProvider.jsx'
import { fakeApi } from '../test/fake-api.js'
import { formatDate } from '../utils/dates.js'
import bn from './bn.js'
import { directoryText, withEnglishSearch } from './directory.js'
import { setLanguage, t } from './index.js'
import './validation-messages.js'

const SOURCES = import.meta.glob(['../**/*.{js,jsx}', '!../**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
const SERVER_TEXTS = ['Activated', 'Approved', 'Rejected']
const marks = (text, pattern) => (text.match(pattern) ?? []).sort()

test('every text in the code has a Bangla translation, and none is left over', () => {
  const used = new Set(SERVER_TEXTS)
  for (const source of Object.values(SOURCES)) {
    for (const [, text] of source.matchAll(/\b(?:t|msg)\(\s*'([^']+)'/g)) used.add(text)
  }
  expect(used.size).toBeGreaterThan(300)
  expect([...used].filter((text) => !bn[text])).toEqual([])
  expect(Object.keys(bn).filter((text) => !used.has(text))).toEqual([])
})

test('translations keep their placeholders and links', () => {
  for (const [english, bangla] of Object.entries(bn)) {
    expect(marks(bangla, /\{\w+\}/g), english).toEqual(marks(english, /\{\w+\}/g))
    expect(marks(bangla, /\[/g), english).toEqual(marks(english, /\[/g))
  }
})

test('writes numbers, dates and directory entries in Bangla', () => {
  setLanguage('bn')
  expect(t('{count} doctors', { count: 24 })).toBe('২৪ জন ডাক্তার')
  expect(formatDate('2026-12-25')).toContain('২০২৬')
  expect(directoryText('Sample Cardiologist 2')).toBe('নমুনা হৃদরোগ বিশেষজ্ঞ ২')
  expect(directoryText('Sample Hospital Dhaka')).toBe('ঢাকা নমুনা হাসপাতাল')
  expect(directoryText('A typed name')).toBe('A typed name')
})

test('adds an English version to a Bangla search for standard entries only', () => {
  expect(withEnglishSearch('হৃদরোগ বিশেষজ্ঞ ১').search_en).toBe('Cardiologist 1')
  expect(withEnglishSearch('ঢাকা নমুনা হাসপাতাল').search_en).toBe('Dhaka Sample Hospital')
  expect(withEnglishSearch('রহমান')).toEqual({ search: 'রহমান' })
  expect(withEnglishSearch('Dhaka')).toEqual({ search: 'Dhaka' })
})

test('the switch changes the page and the language asked of the server, and is remembered', async () => {
  const languages = []
  fakeApi({
    '/auth/refresh/': () => [401, {}],
    '/auth/login/': ({ headers }) => {
      languages.push(headers['Accept-Language'])
      return [401, { detail: 'No.' }]
    },
  })
  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  await userEvent.click(await screen.findByRole('button', { name: 'বাংলা' }))
  expect(screen.getByRole('heading', { name: 'লগ ইন করুন' })).toBeInTheDocument()
  expect(document.documentElement.lang).toBe('bn')
  expect(localStorage.getItem('language')).toBe('bn')

  await userEvent.type(screen.getByLabelText('ইমেইল'), 'synthetic.user@example.com')
  await userEvent.type(screen.getByLabelText('পাসওয়ার্ড'), 'wrong')
  await userEvent.click(screen.getByRole('button', { name: 'লগ ইন করুন' }))
  await screen.findByText('No.')
  expect(languages).toEqual(['bn'])
  expect(screen.getByRole('button', { name: 'English' })).toBeInTheDocument()
})

test('explains an empty required field in the language of the app', () => {
  setLanguage('bn')
  render(<input required aria-label="field" />)
  const field = screen.getByLabelText('field')
  expect(field.checkValidity()).toBe(false)
  expect(field.validationMessage).toBe('এই ঘরটি পূরণ করুন।')
  fireEvent.input(field, { target: { value: 'x' } })
  expect(field.checkValidity()).toBe(true)
})
