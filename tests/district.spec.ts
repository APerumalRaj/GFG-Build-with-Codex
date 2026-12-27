import { test, expect, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { WARNING } from '../src/engine'
const localDay = (t: number) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date(t))
const link = pathToFileURL(resolve(process.env.CRISISROUTE_HTML || 'dist/index.html')).href
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function go(p: Page) {
  await p.goto(link+'#district')
  await expect(p.locator('h1')).toHaveText('Sholinganallur')
  await expect(p.getByText(WARNING, { exact: true }).first()).toBeVisible()
  await p.evaluate(() => document.fonts.ready.then(() => {}))
}
async function shot(p: Page, name: string) {
  if (process.env.V3_SHOTS)
    await p.screenshot({
      path: resolve(process.env.V3_SHOTS, name + '.png'),
      animations: 'disabled',
      fullPage: true,
    })
}
const mock = (g: number, e: number) => {
  const midnight = Date.parse(localDay(Date.now() - 86400000) + 'T00:00Z')
  const time = Array.from({ length: 96 }, (_, i) =>
    new Date(midnight + i * 3600000).toISOString().slice(0, 16),
  )
  return {
    latitude: 12.92,
    longitude: 80.231,
    utc_offset_seconds: 19800,
    hourly_units: { precipitation_gfs_global: 'mm', precipitation_ecmwf_ifs025: 'mm' },
    hourly: {
      time,
      precipitation_gfs_global: Array(96).fill(g),
      precipitation_ecmwf_ifs025: Array(96).fill(e),
    },
  }
}
test('desktop, area overrides and capacity changes reach both exports', async ({ page: p }) => {
  await go(p)
  await shot(p, 'overview')
  await p.getByLabel('Rainfall (mm)').fill('211')
  await btn(p, 'Inspect OMR north').click()
  await p.getByLabel('Potential transfers').fill('2948')
  await btn(p, 'Inspect centre A').click()
  await p.getByLabel('Exercise capacity').fill('0')
  await expect(p.locator('.dContent')).toContainText('Closed')
  await btn(p, 'Inputs').click()
  await p.getByLabel('Supply days').fill('4')
  const scenario = p.waitForEvent('download')
  await btn(p, 'Save scenario').click()
  const path = await (await scenario).path()
  await btn(p, 'Done').click()
  await btn(p, 'Reset exercise').click()
  await btn(p, 'Inputs').click()
  await p.locator('input[aria-label="Scenario JSON"]').setInputFiles(path!)
  await expect(p.locator('.dNotice').first()).toContainText('Imported exercise')
  await btn(p, 'Briefing').click()
  const file = p.waitForEvent('download')
  await btn(p, 'Download draft').click()
  const text = await readFile(await (await file).path(), 'utf-8')
  expect(text).toContain('2,948 (override)')
  expect(text).toContain('4 days')
  expect(text).toContain(WARNING)
})
test('road controls, strict access, policy comparison and undo', async ({ page: p }) => {
  await go(p)
  await p.getByLabel('Rainfall (mm)').fill('158')
  await btn(p, 'Roads').click()
  await p.locator('button.dItem').first().click()
  await btn(p, 'Add delay').click()
  await btn(p, 'Close road').click()
  await expect(p.locator('.dNotice')).toContainText('1 closures')
  await btn(p, 'Undo change').click()
  await expect(btn(p, 'Close road')).toBeVisible()
  await btn(p, 'Compare travel').click()
  await btn(p, 'Remote work').click()
  await expect(p.locator('.dPolicy')).toContainText('Remote work')
  await btn(p, 'Try 150%').click()
  await expect(p.locator('.dStats')).toContainText('237 mm')
  await shot(p, 'travel')
  await btn(p, 'Inputs').click()
  await p.getByRole('checkbox').check()
  await btn(p, 'Done').click()
  await btn(p, 'Operations').click()
  await expect(p.locator('.dPolicy')).toContainText('Strict')
  await btn(p, 'Validation').click()
  await expect(p.locator('table')).toContainText('16%')
  await shot(p, 'validation')
})
test('handset search, field reports and supplies', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 })
  await go(p)
  await p.getByLabel('Rainfall (mm)').fill('102')
  await p.getByLabel('Exercise hour').press('ArrowRight')
  await btn(p, 'Checks').click()
  await btn(p, 'Find coordinates').click()
  await p.getByLabel('Area or coordinates').fill('12.901,80.224')
  await btn(p, 'Locate').click()
  await btn(p, 'Mark flood report').click()
  await expect(btn(p, 'Clear report')).toBeVisible()
  await btn(p, 'Fit map').click()
  await btn(p, 'Supplies').click()
  await p.getByLabel('Vehicles', { exact: true }).fill('0')
  await expect(p.locator('.dContent')).toContainText('No vehicles available')
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await shot(p, 'mobile')
})
test('forecast success then malformed network and invalid local scenario keep last inputs', async ({
  page: p,
}) => {
  let first = true
  await p.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: first ? mock(7, 2) : {} }))
  await go(p)
  await btn(p, 'Tomorrow’s rain').click()
  await expect(p.locator('.dStats')).toContainText('108 mm')
  await p.getByLabel('Forecast model').selectOption('gfs')
  first = false
  await btn(p, 'Tomorrow’s rain').click()
  await expect(p.getByText(/Could not verify/)).toBeVisible()
  await expect(p.locator('.dStats')).toContainText('168 mm')
  await btn(p, 'Inputs').click()
  await p
    .locator('input[aria-label="Scenario JSON"]')
    .setInputFiles({
      name: 'invalid-scenario.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{bad'),
    })
  await expect(p.locator('dialog')).toContainText('Invalid exercise')
  await btn(p, 'Done').click()
  await expect(p.locator('.dStats')).toContainText('168 mm')
})
test('saved weather JSON, moved centre and narrow screen', async ({ page: p }) => {
  await p.setViewportSize({ width: 340, height: 720 })
  await go(p)
  await btn(p, 'Inputs').click()
  await p.locator('input[aria-label="Weather JSON"]').setInputFiles({
    name: 'weather.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(mock(3, 4))),
  })
  await expect(p.locator('.dStats')).toContainText('84 mm')
  await expect(p.locator('.dNotice').first()).toContainText('Check date')
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(340)
  await btn(p, 'Find coordinates').click()
  await p.getByLabel('Area or coordinates').fill('12.9032,80.2301')
  await btn(p, 'Locate').click()
  await btn(p, 'Move B').click()
  await expect(p.locator('.dContent')).toContainText('Moved hub')
})
