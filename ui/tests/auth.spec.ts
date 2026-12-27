import { test, expect } from '@playwright/test'
import { mockDashboardStats } from '../src/api/mocks'

test.beforeEach(async ({ page }) => {
  await page.route('**/auth-config.json', (route) =>
    route.fulfill({ json: { mode: 'session' } }),
  )
})

test('sign-in protects deep links, reports errors, and logout removes workspace access', async ({
  page,
}) => {
  let signedIn = false
  const workspaceRequests: string[] = []
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace('/api/v1', '')
    if (path === '/auth/session') {
      if (request.method() === 'DELETE') {
        signedIn = false
        return route.fulfill({ status: 204 })
      }
      if (request.method() === 'POST') {
        const credentials = request.postDataJSON()
        signedIn =
          credentials.username === 'operator' &&
          credentials.password === 'correct-password'
      }
      return route.fulfill({
        status: signedIn ? 200 : 401,
        json: signedIn ? { username: 'operator' } : { error: 'unauthorized' },
      })
    }
    workspaceRequests.push(path)
    return route.fulfill({
      json: path === '/dashboard/stats' ? mockDashboardStats : [],
    })
  })
  await page.goto('/help')
  await expect(
    page.getByRole('heading', { name: 'Вход в IncidentGPT' }),
  ).toBeVisible()
  expect(workspaceRequests).toEqual([])
  await page.getByLabel('Логин', { exact: true }).fill('operator')
  await page.getByLabel('Пароль', { exact: true }).fill('incorrect-password')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText(
    'Неверный логин или пароль',
  )
  await page.getByRole('button', { name: 'Показать пароль' }).click()
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveAttribute(
    'type',
    'text',
  )
  await page.getByLabel('Пароль', { exact: true }).fill('correct-password')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Выйти', exact: true }),
  ).toBeVisible()
  await expect(page).toHaveURL('/help')
  await page.getByRole('button', { name: 'Выйти', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Вход в IncidentGPT' }),
  ).toBeVisible()
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveValue('')
  await expect(
    page.getByRole('button', { name: 'Выйти', exact: true }),
  ).toHaveCount(0)
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Вход в IncidentGPT' }),
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('an expired API session returns to sign-in', async ({ page }) => {
  let expired = false
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '')
    if (path === '/operations/status') return route.fulfill({ status: 404, body: 'disabled' })
    // Expire only the resource refreshed by this test. Unrelated in-flight
    // operations/prediction requests must not sign out before the click.
    if (expired && path === '/dashboard/stats') return route.fulfill({ status: 401, body: 'session expired' })
    return route.fulfill({
      json:
        path === '/auth/session'
          ? { username: 'operator' }
          : path === '/dashboard/stats'
            ? mockDashboardStats
            : [],
    })
  })
  await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/dashboard/stats' && response.status() === 200),
    page.goto('/'),
  ])
  await expect(
    page.getByRole('button', { name: 'Обновить', exact: true }),
  ).toBeVisible()
  expired = true
  await page.getByRole('button', { name: 'Обновить', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Вход в IncidentGPT' }),
  ).toBeVisible()
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveValue('')
})

test('basic mode keeps the existing workspace without session login', async ({
  page,
}) => {
  let sessionRequests = 0
  await page.route('**/auth-config.json', (route) =>
    route.fulfill({ json: { mode: 'basic' } }),
  )
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/auth/session')) sessionRequests++
    return route.fulfill({
      json: path.endsWith('/dashboard/stats') ? mockDashboardStats : [],
    })
  })
  await page.goto('/')
  await expect(
    page.getByRole('button', { name: 'Обновить', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Выйти', exact: true }),
  ).toHaveCount(0)
  expect(sessionRequests).toBe(0)
})

test('sign-in keeps credentials, errors and language across the session boundary', async ({ page }) => {
  const requests: string[] = []
  let signedIn = false
  await page.route('**/api/v1/**', async route => {
    const req = route.request()
    if (!req.url().endsWith('/auth/session')) {
      return route.fulfill({ json: req.url().endsWith('/dashboard/stats') ? mockDashboardStats : [] })
    }
    requests.push(req.method())
    if (req.method() === 'POST') signedIn = req.postDataJSON().password === 'preview-password'
    return route.fulfill({ status: signedIn ? 200 : 401, json: signedIn ? { username: 'operator' } : {} })
  })
  await page.goto('/help')
  await page.getByLabel('Логин', { exact: true }).fill('operator')
  await page.getByLabel('Пароль', { exact: true }).fill('wrong')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Неверный логин')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page).toHaveTitle('Sign in to IncidentGPT')
  await expect(page.getByRole('alert')).toContainText('Incorrect username or password')
  await expect(page.getByLabel('Username', { exact: true })).toHaveValue('operator')
  const password = page.getByLabel('Password', { exact: true })
  await expect(password).toHaveValue('wrong')
  await expect(page.getByRole('link', { name: 'Documentation' })).toHaveAttribute('href', /#\/en$/)
  expect(requests).toEqual(['GET', 'POST'])
  await password.fill('preview-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'On-call guide' })).toBeVisible()
  await expect(page).toHaveTitle('Guide · IncidentGPT')
  await expect(page.getByRole('link', { name: 'Administrator guide' })).toHaveAttribute('href', /#\/en\/quickstart$/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'EN', pressed: true })).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/[а-яё]/i)
  await page.getByRole('button', { name: 'RU', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Руководство дежурного' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
})

for (const [locale, expected] of [
  ['ru', 'ru'],
  ['ru-KZ', 'ru'],
  ['en-US', 'en'],
  ['fr-FR', 'en'],
] as const) {
  test.describe(`browser locale ${locale}`, () => {
    test.use({ locale })

    test('uses the browser default until the user chooses a language', async ({ page }) => {
      await page.route('**/api/v1/auth/session', route => route.fulfill({ status: 401, json: {} }))
      await page.goto('/')
      const heading = page.getByRole('heading')
      await expect(heading).toHaveText(expected === 'ru' ? 'Вход в IncidentGPT' : 'Sign in to IncidentGPT')
      await expect(page.locator('html')).toHaveAttribute('lang', expected)
      expect(await page.evaluate(() => localStorage.getItem('incidentgpt-language'))).toBeNull()

      const chosen = expected === 'ru' ? 'en' : 'ru'
      await page.getByRole('button', { name: chosen.toUpperCase(), exact: true }).click()
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', chosen)
      await expect(heading).toHaveText(chosen === 'ru' ? 'Вход в IncidentGPT' : 'Sign in to IncidentGPT')
    })
  })
}

test.describe('blocked storage', () => {
  test.use({ locale: 'de-DE' })

  test('falls back to the browser language and allows a temporary override', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage disabled', 'SecurityError') },
      })
    })
    await page.route('**/api/v1/auth/session', route => route.fulfill({ status: 401, json: {} }))
    await page.goto('/')
    const heading = page.getByRole('heading')
    await expect(heading).toHaveText('Sign in to IncidentGPT')
    await page.getByRole('button', { name: 'RU', exact: true }).click()
    await expect(heading).toHaveText('Вход в IncidentGPT')
    await page.reload()
    await expect(heading).toHaveText('Sign in to IncidentGPT')
  })
})
