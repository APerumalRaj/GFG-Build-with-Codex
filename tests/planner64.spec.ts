import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
const url = pathToFileURL(resolve(process.env.CRISISROUTE_PLANNER_HTML || 'dist/planner64.html')).href
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
async function fit(page: Page) {
  for (const width of [320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 840 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
}
test('offline practice uses two locked cases, checks correct keys and excludes the receipt', async ({
  page,
}) => {
  test.setTimeout(45000)
  const network: string[] = [],
    errors: string[] = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) network.push(r.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await fit(page)
  await click(page, 'Start practice')
  await expect(page.getByText('Worksheet', { exact: true })).toBeVisible()
  await expect(page.getByTestId('insight')).toHaveCount(0)
  await fit(page)
  for (const [i, a] of [true, false].entries()) {
    if (i) {
      await expect(page.getByTestId('score')).toHaveCount(0)
      await click(page, 'Start round 2')
      await expect(page.getByTestId('insight')).toContainText('6,961')
      await expect(page.getByTestId('insight')).toContainText('−159')
      await fit(page)
    }
    await page.getByLabel('Current unmatched requests').fill(a ? '2846' : '6961')
    await page.getByLabel('Signed change').fill(a ? '-474' : '-159')
    await page.getByLabel('Meal portions').fill(a ? '38370' : '74568')
    if (a) await page.getByLabel('Baby Nagar', { exact: true }).check()
    await page.getByLabel('AGS Colony', { exact: true }).check()
    await page.getByLabel('Road access decision').selectOption('verify')
    await page.getByLabel('Staffed, accessible places').selectOption('unknown')
    await click(page, 'Lock round ' + (i + 1))
  }
  await expect(page.getByTestId('score')).toHaveText(['6 / 6', '6 / 6'])
  await fit(page)
  const pending = page.waitForEvent('download')
  await click(page, 'Save private record')
  const file = await pending,
    buf = await readFile(await file.path())
  expect(JSON.parse(buf.toString()).role).toBe('practice')
  expect(JSON.parse(buf.toString()).consent).toBe(false)
  await click(page, 'Clear session')
  await click(page, 'Review records')
  await page.locator('input[type=file]').setInputFiles([
    { name: 'practice.json', mimeType: 'application/json', buffer: buf },
    { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{') },
  ])
  await expect(page.getByTestId('audit')).toContainText('Practice 1')
  await expect(page.getByTestId('audit')).toContainText('Invalid 1')
  await expect(page.getByTestId('audit')).toContainText('Eligible 0')
  await fit(page)
  await click(page, 'Clear review')
  await expect(page.getByTestId('audit')).toHaveCount(0)
  expect(network).toEqual([])
  expect(errors).toEqual([])
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})
test('volunteer requires consent and independence, can withdraw and clear all responses', async ({ page }) => {
  await page.goto(url)
  await page.getByLabel('Role').selectOption('proxy')
  const start = page.getByRole('button', { name: 'Start trial' })
  await expect(start).toBeDisabled()
  await page.getByLabel(/voluntarily/).check()
  await expect(start).toBeDisabled()
  await page.getByLabel(/independent of/).check()
  await page.getByLabel('Sequence').selectOption('1')
  await start.click()
  await expect(page.getByTestId('insight')).toContainText('6,961')
  await page.getByLabel('Signed change').fill('-26')
  await click(page, 'Withdraw and clear')
  await expect(page.getByLabel('Role')).toHaveValue('practice')
  await expect(page.getByRole('button', { name: 'Save private record' })).toHaveCount(0)
  await click(page, 'Start practice')
  await expect(page.getByLabel('Signed change')).toHaveValue('')
})
test('blank answers stay missing, selecting none records missed areas, interrupted rounds stay flagged', async ({
  page,
}) => {
  await page.goto(url)
  await click(page, 'Start practice')
  await page.getByLabel('No areas', { exact: true }).check()
  await page.getByLabel(/interruption/).check()
  await click(page, 'Lock round 1')
  await click(page, 'Start round 2')
  await click(page, 'Lock round 2')
  await expect(page.getByText(/2 missed/)).toBeVisible()
  await expect(page.getByText(/6 unanswered/)).toBeVisible()
  await expect(page.getByText(/Timing flagged/)).toBeVisible()
})
test('malformed change is blocked before the user can lock it', async ({ page }) => {
  await page.goto(url)
  await click(page, 'Start practice')
  const input = page.getByLabel('Signed change')
  for (const value of ['1.2', '1e3', '4-2', '-', 'NaN']) {
    await input.fill(value)
    expect(await input.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(false)
  }
  await input.fill('−159')
  await expect(input).toHaveValue('-159')
  await click(page, 'Lock round 1')
  await expect(page.getByText('Round 1 locked')).toBeVisible()
})
