import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('desktop demo records a receipt without sending writes to the API', async ({ page }) => {
  const writes = []
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Every box leaves a trace.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Scan sample box' })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  page.on('request', request => {
    if (request.method() !== 'GET' && !request.url().includes('/api/v1/auth/')) writes.push(request.url())
  })

  await page.locator('.launch-branches').getByText('Ate', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Ate' })).toBeChecked()
  await expect(page.getByText('Sealed canned goods', { exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: /CJ-0247/ })).toBeVisible()
  await page.getByRole('button', { name: 'Scan sample box' }).click()
  await page.getByRole('button', { name: 'Confirm receipt' }).click()

  const history = page.locator('.launch-history')
  await history.getByText('Receipt recorded').click()
  await expect(history.getByText('CJ-0247', { exact: true })).toBeVisible()
  await expect(history.getByText('Ate', { exact: true })).toBeVisible()
  await expect(history.getByText('Received', { exact: true })).toBeVisible()
  await expect(page.locator('.launch-totals')).toContainText('Registered00Received01')
  await page.getByRole('button', { name: 'Reset demo' }).click()
  await expect(history.getByText('Confirmed receipts appear here.')).toBeVisible()
  expect(writes).toEqual([])
})

test('mobile and reduced motion support keyboard lookup, error recovery and receipt details', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeInViewport()
  const input = page.getByRole('textbox', { name: 'Or enter internal ID' })
  await input.focus()
  await page.keyboard.type('CJ-INVALID')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('No match at Callao')
  await expect(page.getByText('Temperature sensors · Packing tape')).toBeVisible()
  await input.fill(' cj-0168 ')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveCount(0)
  const confirmation = page.getByRole('button', { name: 'Confirm receipt' })
  await confirmation.focus()
  await page.keyboard.press('Enter')
  const receipt = page.locator('.launch-history summary')
  await receipt.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.launch-history dd').first()).toHaveText('CJ-0168')
  await expect(page.locator('.launch-history details')).toHaveAttribute('open', '')
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.getByRole('link', { name: 'Sign in' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})
