import { test, expect, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { WARNING } from '../src/engine'
const href = pathToFileURL(resolve(process.env.CRISISROUTE_HTML || 'dist/index.html')).href
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
async function shot(p: Page, key: string) {
  await p.evaluate(() => document.fonts.ready.then(() => {}))
  if (process.env.FLOW_SHOTS)
    await p.screenshot({
      path: resolve(process.env.FLOW_SHOTS, key + '.png'),
      animations: 'disabled',
      fullPage: true,
    })
}
test.beforeEach(async ({ page: p }) => {
  await p.goto(href)
  await expect(p.locator('h1')).toHaveText('Velachery')
  await expect(p.getByText(WARNING, { exact: true }).first()).toBeVisible()
})
test('map exclusions, intervention and exported totals agree', async ({ page: p }) => {
  await shot(p, 'overview')
  await click(p, 'Compare assumptions')
  await expect(p.getByText('Half site capacity')).toBeVisible()
  await click(p, 'Hide comparison')
  await click(p, 'Drains')
  await shot(p, 'network')
  await click(p, 'Zoom in')
  await click(p, 'Fit map')
  await p.locator('canvas').click({ position: { x: 150, y: 180 } })
  await click(p, 'Exclude road')
  await click(p, 'Mark critical')
  await click(p, 'Access')
  await click(p, 'Reset 2 map edits')
  await click(p, 'Apply in exercise')
  await expect(p.getByLabel('Pumping', { exact: true })).toHaveValue('500')
  await p.getByLabel('Rainfall mm', { exact: true }).fill('74')
  await p.getByLabel('Duration h', { exact: true }).fill('8')
  await p.getByLabel('Hour', { exact: true }).fill('9')
  await click(p, 'Test reduced travel')
  const n = await p.locator('.fHead b').first().innerText()
  const d = p.waitForEvent('download')
  await click(p, 'Briefing')
  const text = await readFile(await (await d).path(), 'utf8')
  expect(text).toContain(WARNING)
  expect(text).toContain('H+9')
  expect(text).toContain(n + ' projected')
  expect(text).toContain('"officeCut": 70')
})
test('phone inputs, field assignments and held-out replay', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 })
  await click(p, 'Inputs')
  await p.getByLabel('Centre A', { exact: true }).fill('0')
  await p.getByLabel('Available vehicles', { exact: true }).fill('0')
  await p.getByLabel('Vijaynagar', { exact: true }).check()
  await p.getByLabel('Count Vijaynagar').fill('750')
  await click(p, 'View changes')
  await expect(p.getByText('Excluded', { exact: true }).first()).toBeVisible()
  await shot(p, 'phone')
  for (const name of ['Simulation', 'Forecast log', 'Validation']) {
    await click(p, name)
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await click(p, 'Reveal reading')
  await expect(p.getByText('0.010', { exact: true })).toBeVisible()
  await click(p, 'Next window')
  await expect(p.getByText('2 of 58', { exact: false })).toBeVisible()
  await p.setViewportSize({ width: 1350, height: 940 })
  await shot(p, 'validation')
})
test('tomorrow, reload, proxy, verification and next lock on a simulated clock', async ({ page: p }) => {
  let count = 0
  await p.clock.setFixedTime(new Date('2026-08-21T11:00:00Z'))
  await p.route('https://api.open-meteo.com/**', async (route) => {
    const proxy = route.request().url().includes('best_match')
    const start = Date.parse(proxy ? '2026-08-21' : ++count === 1 ? '2026-08-20' : '2026-08-22')
    const time = Array.from({ length: 96 }, (_, i) => new Date(start + 3600000 * i).toISOString().slice(0, 16))
    await route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        latitude: 12.98,
        longitude: 80.22,
        utc_offset_seconds: 19800,
        hourly_units: {
          precipitation_gfs_global: 'mm',
          precipitation_ecmwf_ifs025: 'mm',
          precipitation: 'mm',
        },
        hourly: {
          time,
          precipitation_gfs_global: time.map(() => 1.1),
          precipitation_ecmwf_ifs025: time.map(() => 1.6),
          precipitation: time.map(() => 0.5),
        },
      },
    })
  })
  await click(p, 'Load tomorrow')
  await expect(p.getByText('2026-08-22 IST', { exact: true })).toBeVisible()
  await p.reload()
  await click(p, 'Forecast log')
  await expect(p.getByText(/This date is still open/)).toBeVisible()
  await p.clock.setFixedTime(new Date('2026-08-23T12:00:00Z'))
  await p.reload()
  await click(p, 'Forecast log')
  await p.getByLabel('Field outcome').selectOption('1')
  await p.getByLabel('Evidence ID').fill('SYNTH-UI-01')
  await p.getByRole('checkbox').check()
  await click(p, 'Save verified outcome')
  await expect(p.getByText('Recorded · locked')).toBeVisible()
  await expect(p.getByText('field · SYNTH-UI-01')).toBeVisible()
  await p.clock.setFixedTime(new Date('2026-08-23T12:02:00Z'))
  await click(p, 'Save tomorrow')
  await expect(p.getByRole('status')).toContainText('2026-08-24')
  await expect(p.getByText(/1 field check at issue/)).toBeVisible()
  await p.getByLabel('Saved day').selectOption('2026-08-22')
  await expect(p.getByText('12 mm', { exact: true })).toBeVisible()
  await expect(p.getByText(/0 field checks at issue/)).toBeVisible()
  await p.clock.setFixedTime(new Date('2026-08-23T12:04:00Z'))
  await click(p, 'Amend outcome')
  await p.getByLabel('Field outcome').selectOption('0')
  await p.getByLabel('Evidence ID').fill('SYNTH-UI-02')
  await p.getByRole('checkbox', { name: /I checked the source/ }).check()
  await click(p, 'Save correction')
  await expect(p.getByText('Recorded · amended')).toBeVisible()
  await expect(p.getByText('field · SYNTH-UI-02')).toBeVisible()
  await p.clock.setFixedTime(new Date('2026-08-23T12:05:00Z'))
  await click(p, 'Amend outcome')
  await p.getByLabel('Correction reason').selectOption('insufficient-evidence')
  await p.getByLabel('Withdraw as unknown').check()
  await p.getByLabel('Evidence ID').fill('SYNTH-UI-03')
  await p.getByRole('checkbox', { name: /I checked the source/ }).check()
  await click(p, 'Save correction')
  await expect(p.getByText('Withdrawn · unknown')).toBeVisible()
  const saved = JSON.parse((await p.evaluate(() => localStorage.getItem('velachery-forecast-book-v1')))!)
  expect(saved.labels).toHaveLength(1)
  expect(saved.labels[0].value).toBe(1)
  expect(saved.amendments.map((a: any) => a.value)).toEqual([0, null])
  expect(saved.issues[1].counts).toEqual([0, 1])
  await p.reload()
  await click(p, 'Forecast log')
  await p.getByLabel('Saved day').selectOption('2026-08-22')
  await expect(p.getByText('Withdrawn · unknown')).toBeVisible()
})
test('invalid feed keeps the running exercise and does not make a record', async ({ page: p }) => {
  await p.route('https://api.open-meteo.com/**', (r) =>
    r.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { hourly: null },
    }),
  )
  await click(p, 'Load tomorrow')
  await expect(p.getByRole('status')).toContainText('Scenario unchanged')
  await click(p, 'Forecast log')
  await expect(p.getByText('No forecast saved here yet')).toBeVisible()
  await p.getByRole('link', { name: 'Sholinganallur', exact: true }).click()
  await expect(p.locator('h1')).toHaveText('Sholinganallur')
})

test('corrupt local book stays untouched while the independent simulation remains usable', async ({ page: p }) => {
  const corrupt = '{"issues":[],"labels":[{"day":"2026-08-01","area":100,"stamp":1,"value":1}],"proxies":[]}'
  await p.evaluate((v) => localStorage.setItem('velachery-forecast-book-v1', v), corrupt)
  await p.reload()
  await click(p, 'Forecast log')
  await expect(p.getByText('Forecast availability unknown')).toBeVisible()
  await click(p, 'Save tomorrow')
  await expect(p.getByRole('status')).toContainText('integrity checks')
  expect(await p.evaluate(() => localStorage.getItem('velachery-forecast-book-v1'))).toEqual(corrupt)
  await click(p, 'Simulation')
  await expect(p.locator('h1')).toHaveText('Velachery')
  await expect(p.locator('.fHead b').first()).toHaveText('44,956')
})
