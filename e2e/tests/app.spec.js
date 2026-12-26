/** The main journeys through the real app. All people, records and documents are invented. */
import { devices, expect, test } from '@playwright/test'

const PASSWORD = 'Synthetic-pass-2026'
const HEALTH_PAGES = [
  '/dashboard', '/health-records/incidents', '/health-records/reports', '/health-timeline',
  '/health-trends', '/assistant', '/assistant/history', '/doctors', '/consultations', '/reminders',
  '/profile', '/settings', '/more',
]
const ADMIN_PAGES = ['', '/requests', '/doctors', '/specialties', '/documents', '/users', '/database']

// Later tests use the accounts that the first one creates.
test.describe.configure({ mode: 'serial' })

// The server allows ten logins a minute, so a session is used again where the test allows it.
const sessions = {}

/** Opens the app in English for a separate visitor. */
async function visitor(browser, options = {}) {
  const context = await browser.newContext(options)
  await context.addInitScript(() => localStorage.setItem('language', 'en'))
  return context.newPage()
}

async function logIn(page, email, role = 'User') {
  await page.goto('/login')
  await page.getByText(role, { exact: true }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).not.toHaveURL(/login/)
  sessions[email] = await page.context().storageState()
}

/** A visitor who is already logged in. */
const signedIn = (browser, email, options = {}) =>
  visitor(browser, { ...options, storageState: sessions[email] })

async function register(page, email) {
  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Confirm password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Waiting for approval' })).toBeVisible()
}

async function ask(page, message) {
  await page.getByLabel('Your message').fill(message)
  await page.getByRole('button', { name: 'Send' }).click()
}

async function addIncident(page, text) {
  await page.goto('/health-records/incidents')
  await page.getByRole('button', { name: 'Add incident' }).click()
  await page.getByLabel('What happened').fill(text)
  await page.getByLabel('Date', { exact: true }).fill('2026-01-10')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: text })).toBeVisible()
}

/** Collects script errors and failed requests of a page, and counts unanswered API requests. */
function watch(page) {
  const problems = Object.assign([], { waiting: 0 })
  const isApi = (request) => request.url().includes('/api/')
  page.on('request', (request) => isApi(request) && (problems.waiting += 1))
  for (const event of ['requestfinished', 'requestfailed']) {
    page.on(event, (request) => isApi(request) && (problems.waiting -= 1))
  }
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
  })
  return problems
}

async function checkPages(page, paths) {
  const problems = watch(page)
  await page.goto('/')
  for (const path of paths) {
    // Changes the page like a link does. A reload each time would exceed the server's limits.
    await page.evaluate((to) => {
      history.pushState({}, '', to)
      dispatchEvent(new PopStateEvent('popstate'))
    }, path)
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible()
    await expect(page.getByText('Loading…')).toHaveCount(0)
    await expect.poll(() => problems.waiting, { message: `${path} finishes loading` }).toBe(0)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0)
  }
  expect([...problems]).toEqual([])
}

test('the core scenario of the project plan', async ({ browser }) => {
  const user = await visitor(browser)
  const other = await visitor(browser)
  const admin = await visitor(browser)

  await test.step('new accounts wait for an administrator', async () => {
    await register(user, 'user@example.com')
    await register(other, 'other@example.com')
    await logIn(admin, 'admin@example.com', 'Administrator')
    await admin.goto('/admin-dashboard/users')
    for (const email of ['user@example.com', 'other@example.com']) {
      await admin.getByRole('button', { name: `Approve: ${email}` }).click()
      await expect(admin.getByRole('status').filter({ hasText: `${email} approved.` })).toBeVisible()
    }
    await logIn(user, 'user@example.com')
    await logIn(other, 'other@example.com')
  })

  await test.step('the administrator approves a medical document', async () => {
    await admin.goto('/admin-dashboard/documents')
    await admin.getByRole('button', { name: 'Add medical document' }).click()
    await admin.getByLabel('Title', { exact: true }).fill('Synthetic headache page')
    await admin.getByLabel('Source name').fill('Synthetic source')
    await admin.getByLabel('Web address').fill('https://example.org/headache')
    await admin
      .getByLabel('Text of the document')
      .fill('Synthetic text. A headache can have many causes, such as fever or thirst. '.repeat(3))
    await admin.getByRole('button', { name: 'Save' }).click()
    await admin.getByRole('button', { name: 'Approve: Synthetic headache page' }).click()
    await admin.getByRole('button', { name: 'Approve', exact: true }).click()
    await expect(admin.getByText('“Synthetic headache page” approved.')).toBeVisible()
  })

  await test.step('records and consent', async () => {
    await addIncident(user, 'Headache after travel')
    await addIncident(other, 'Headache of another user')
    await user.goto('/settings')
    await user.getByRole('button', { name: 'I agree, turn on' }).click()
    await expect(user.getByText('On. The assistant may read your health records.')).toBeVisible()
  })

  await test.step('one answer uses the record, the source and the save card', async () => {
    await user.goto('/assistant')
    await ask(user, 'I have a headache again. Please record it.')
    await expect(user.getByText('Your records show: Headache after travel.')).toBeVisible()
    await expect(user.getByText('another user')).toHaveCount(0)
    await user.getByText('Your records it read (1)').click()
    await expect(user.getByRole('link', { name: 'Synthetic headache page' })).toBeVisible()
    await user.getByRole('button', { name: 'Save to my records' }).click()
    await expect(user.getByText('Saved in your')).toBeVisible()
    await user.goto('/health-timeline')
    await expect(user.getByText('Headache since this morning')).toBeVisible()
  })

  await test.step('without consent the assistant sees no records', async () => {
    await other.goto('/assistant')
    await ask(other, 'Did I have a headache before?')
    await expect(other.getByText('I cannot see your records.')).toBeVisible()
    await expect(other.getByText('Your health records were not used.')).toBeVisible()
  })

  await test.step('warning signs, a dose and a busy AI service', async () => {
    await other.goto('/assistant')
    await ask(other, 'I have chest pain')
    await expect(other.getByRole('link', { name: 'Call 999' })).toBeVisible()
    await ask(other, 'What dose should I take?')
    await expect(other.getByText('I could not give a suitable answer')).toBeVisible()
    await expect(other.getByText('500 mg')).toHaveCount(0)
    await ask(other, 'Are you busy?')
    await expect(other.getByRole('alert')).toContainText('too busy')
    await expect(other.getByLabel('Your message')).toHaveValue('Are you busy?')
  })
})

test('a consultation request reaches the doctor and comes back answered', async ({ browser }) => {
  const user = await signedIn(browser, 'user@example.com')
  const doctor = await visitor(browser)
  await user.goto('/doctors')
  await user.getByRole('link', { name: /Sample Physician 1/ }).click()
  await user.getByLabel('Message', { exact: true }).fill('Synthetic request')
  await user.getByRole('checkbox').check()
  await user.getByRole('button', { name: 'Send request' }).click()
  await expect(user.getByText('Request sent.')).toBeVisible()

  await logIn(doctor, 'doctor@example.com', 'Doctor')
  await expect(doctor).toHaveURL(/doctor-dashboard/)
  await doctor.getByRole('button', { name: /^Confirm: user@example.com/ }).click()
  await expect(doctor.getByText('Request from user@example.com confirmed.')).toBeVisible()
  await user.goto('/consultations')
  await expect(user.getByText('Confirmed', { exact: true })).toBeVisible()
})

test('a report can be uploaded and opened only by its owner', async ({ browser }) => {
  const user = await signedIn(browser, 'user@example.com')
  await user.goto('/health-records/reports')
  await user.getByRole('button', { name: 'Add report' }).click()
  await user.getByLabel('Title').fill('Synthetic blood test')
  const pixel =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  await user.getByLabel('File').setInputFiles({
    name: 'report.png', mimeType: 'image/png', buffer: Buffer.from(pixel, 'base64'),
  })
  await user.getByRole('button', { name: 'Save' }).click()
  await expect(user.getByRole('heading', { name: 'Synthetic blood test' })).toBeVisible()
  const file = user.waitForResponse(/reports\/.*\/file\//)
  await user.getByRole('button', { name: /^Open/ }).click()
  expect((await file).status()).toBe(200)

  const other = await signedIn(browser, 'other@example.com')
  await other.goto('/health-records/reports')
  await expect(other.getByText('No reports uploaded.')).toBeVisible()
})

test('every page works on a computer and on a phone', async ({ browser }) => {
  test.setTimeout(120_000)
  await Promise.all(
    [{}, devices['Pixel 7']].map(async (options) => {
      const page = await signedIn(browser, 'admin@example.com', options)
      await checkPages(page, [
        ...HEALTH_PAGES,
        ...ADMIN_PAGES.map((path) => `/admin-dashboard${path}`),
      ])
    }),
  )
})

test('the session survives a reload and ends with a logout', async ({ browser }) => {
  const page = await visitor(browser)
  await logIn(page, 'user@example.com')
  await page.reload()
  await expect(page.getByText('Signed in as user@example.com')).toBeVisible()
  await page.goto('/admin-dashboard')
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/login/)
  await page.goto('/health-timeline')
  await expect(page).toHaveURL(/login/)
})

test('the app starts in Bangla and can switch to English', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'লগ ইন' })).toBeVisible()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible()
})
