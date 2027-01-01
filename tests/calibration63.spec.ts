import { expect, test, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { WARNING } from '../src/engine'
const url = pathToFileURL(resolve(process.env.CRISISROUTE_CALIBRATION_HTML || 'dist/calibration63.html')).href
async function exported(page: Page) {
  const next = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export comparison' }).click()
  return JSON.parse(await readFile(await (await next).path(), 'utf8'))
}
test('offline assumptions, sign reversals and historical limitations match the JSON', async ({ page }) => {
  test.setTimeout(60000)
  const requests: string[] = []
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url())
  })
  await page.goto(url)
  await expect(page.getByTestId('gap')).toHaveText('2,846', { timeout: 32000 })
  await expect(page.getByText(WARNING)).toBeVisible()
  await expect(page.getByText(/69 false rises/)).toBeVisible()
  await expect(page.getByTestId('factor-4')).toContainText('−2,830')
  await expect(page.getByText(/Direction reverses/)).toBeVisible()
  await page.getByRole('button', { name: /H\+6 / }).click()
  await expect(page.getByTestId('factor-4')).toContainText('+6,568')
  await page.getByTestId('factor-6').click()
  const out = await exported(page)
  expect(out.selectedHour).toBe(6)
  expect(out.selected).toBe('Outlets shut')
  expect(out.views[1].baseline.gap).toBe(9110)
  expect(out.views[1].rows[5].result.gap).toBe(9942)
  expect(out.views[1].rows[5].local).toHaveLength(8)
  await expect(page.getByTestId('result')).toContainText('9,110 → 9,942')
  expect(out.checks).toHaveLength(8)
  expect(out.stage.primary.gate).toBe('insufficient')
  await expect(page.getByText(/always predicting zero/)).toHaveCount(2)
  expect(out.stage.noon.blocks.A.postHocZeroMae).toBeCloseTo(0.158364, 5)
  expect(out.stage.noon.blocks.B.postHocZeroMae).toBeCloseTo(0.127632, 5)
  expect(out.stage.noon.status).toBe('research hold')
  expect(out.warning).toBe(WARNING)
  await page.getByText(/Water balance and assumptions/).click()
  await expect(page.getByText(/Maximum absolute residual/)).toBeVisible()
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  expect(requests).toEqual([])
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})
test('switching storms discards stale work and never exports a partial run', async ({ page }) => {
  test.setTimeout(65000)
  await page.goto(url)
  const storms = page.getByLabel('Storm profile')
  await storms.selectOption('2')
  await storms.selectOption('4')
  await expect(page.getByRole('button', { name: 'Export comparison' })).toHaveCount(0)
  await expect(page.getByTestId('gap')).toHaveText('0', { timeout: 32000 })
  await expect(page.getByText('No change in the district gap at this hour.')).toBeVisible()
  await page.getByLabel('Hours since start').selectOption('4')
  const out = await exported(page)
  expect(out.storm).toBe('Dry control')
  expect(out.selectedHour).toBe(48)
  expect(out.views[4].leaders).toEqual([])
  expect(out.views[4].baseline.ledger.raw).toBe(0)
  expect(out.checks.every((c: { residual: number; rain: number[] }) => c.rain.every((v) => v === 0))).toBe(
    true,
  )
})
