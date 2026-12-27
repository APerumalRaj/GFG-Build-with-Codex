import { test, expect, type Page } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { WARNING } from '../src/engine'

const url = pathToFileURL(resolve(process.env.CRISISROUTE_HTML || 'dist/index.html')).href
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const shot = async (p: Page, n: string) => {
  if (process.env.PILOT_SHOTS) {
    await p.evaluate(() => document.fonts.ready.then(() => {}))
    await p.screenshot({
      path: resolve(process.env.PILOT_SHOTS, n + '.png'),
      fullPage: true,
      animations: 'disabled',
    })
  }
}
const errors: string[] = []
const http: string[] = []
test.beforeEach(async ({ page: p }) => {
  errors.length = http.length = 0
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) http.push(r.url())
  })
  await p.goto(url+'#velachery')
  await expect(p.locator('main')).toContainText(WARNING)
  await expect(p.getByTestId('gap')).toHaveText('340')
})
test.afterEach(({}, info) => {
  expect(errors).toEqual([])
  if (!info.title.includes('weather')) expect(http).toEqual([])
})
const gap = async (p: Page, n: string) => expect(p.getByTestId('gap')).toHaveText(n)
const rain = (p: Page) => p.getByLabel('Rainfall source')
const fill = async (p: Page, name: string, s: string) => {
  const x = p.getByLabel(name, { exact: true })
  await x.fill(s)
  await x.press('Enter')
}
test('real map, baseline, hourly scrub and playback', async ({ page: p }) => {
  await p.context().setOffline(true)
  await expect(p.getByTestId('rain')).toContainText('208.4')
  await expect(p.getByTestId('blocked')).toHaveText('487')
  await expect(p.getByTestId('exposure')).toHaveText('2,435')
  await expect(p.getByTestId('served')).toHaveText('660')
  await expect(p.locator('.metrics')).toContainText('18 with residential tags')
  await shot(p, 'overview')
  const slider = p.getByRole('slider')
  await slider.press('Home')
  await gap(p, '10')
  await expect(p.getByTestId('exposure')).toHaveText('0')
  for (let i = 0; i < 12; i++) await slider.press('ArrowRight')
  await gap(p, '210')
  await expect(p.getByTestId('exposure')).toHaveText('472')
  await btn(p, 'Play replay').click()
  await expect(slider).toHaveValue('13')
  await btn(p, 'Pause replay').click()
  await btn(p, 'Reset exercise').click()
  await gap(p, '340')
})
test('historical disagreement, reports and access stress test', async ({ page: p }) => {
  await rain(p).selectOption('dec15')
  await expect(p.getByTestId('rain')).toContainText('57.9')
  await expect(p.getByTestId('blocked')).toHaveText('0')
  await expect(p.getByText(/misses a known event/)).toBeVisible()
  await btn(p, '2015 reports').click()
  await shot(p, 'history')
  await btn(p, 'Test reported streets').click()
  await btn(p, 'Routes').click()
  await expect(p.getByTestId('blocked')).not.toHaveText('0')
  await expect(p.getByTestId('gap')).not.toHaveText('10')
  await btn(p, 'Remove stress test').click()
  await gap(p, '10')
})
test('manual intensity, assumptions and bad input', async ({ page: p }) => {
  await rain(p).selectOption('manual')
  await expect(p.getByRole('dialog')).toContainText(WARNING)
  await expect(p.getByTestId('exposure')).toHaveText('4,151')
  await fill(p, 'Duration', '24')
  await expect(p.getByTestId('exposure')).not.toHaveText('4,151')
  await p.getByLabel('Total rain', { exact: true }).fill('-1')
  await expect(p.getByRole('alert')).toContainText('0–1000')
  await fill(p, 'Total rain', '0')
  await fill(p, 'Drain allowance', '0')
  await fill(p, 'Seats', '10')
  await fill(p, 'Litres', '4')
  await p.getByLabel('Traffic time').selectOption('2')
  await fill(p, 'Time limit', '1')
  await btn(p, 'Done').click()
  await expect(p.getByTestId('rain')).toContainText('0 mm')
  await expect(p.locator('.pActions')).toContainText('4,000 L')
  await expect(p.locator('.pActions')).toContainText('10 seats')
  await expect(p.getByTestId('gap')).not.toHaveText('10')
})
test('area with no access, capacity, closures and undo', async ({ page: p }) => {
  await btn(p, 'Inspect Vijaynagar').click()
  await expect(p.locator('.desk')).toContainText('210 unassigned · No modelled access')
  await fill(p, 'Vijaynagar requests', '50')
  await gap(p, '180')
  await btn(p, 'Inspect pickup cell').click()
  await expect(p.locator('.desk')).toContainText('Critical exposure')
  await btn(p, 'Reset exercise').click()
  await btn(p, 'Centres').click()
  await expect(p.locator('.desk')).toContainText('Try one change')
  await btn(p, 'Inspect Centre A').click()
  await fill(p, 'Centre A capacity', '0')
  await gap(p, '450')
  await btn(p, 'Undo last change').click()
  await gap(p, '340')
  await btn(p, 'Inspect Centre A').click()
  await btn(p, 'Close centre').click()
  await gap(p, '450')
  await btn(p, 'Reopen centre').click()
  await gap(p, '340')
})
test('road pressure, manual delay and closure, list and search', async ({ page: p }) => {
  await btn(p, 'Roads').click()
  await shot(p, 'routes')
  const first = p.locator('.desk .listRow').first()
  const id = (await first.locator('small').innerText()).split(' ')[0]
  await first.click()
  await btn(p, 'Add 2× delay').click()
  await btn(p, 'Close road group').click()
  await expect(p.getByTestId('blocked')).not.toHaveText('487')
  await btn(p, 'All roads').click()
  await p.getByLabel('Street filter').selectOption('Manual')
  await p.getByLabel('Search streets').fill(id)
  await expect(p.locator('.desk .listRow')).toHaveCount(1)
  await first.click()
  await btn(p, 'Remove road closure').click()
  await btn(p, 'Remove delay').click()
  await expect(p.getByTestId('blocked')).toHaveText('487')
})
test('coordinate search, cell exclusion, manual site relocation, map controls', async ({ page: p }) => {
  await btn(p, 'Find a location').click()
  await fill(p, 'Area or coordinates', '13, 81')
  await expect(p.getByRole('alert')).toBeVisible()
  await fill(p, 'Area or coordinates', '12.978, 80.221')
  await expect(p.locator('.desk')).toContainText('12.97800, 80.22100')
  await btn(p, 'Exclude cell from routes').click()
  await btn(p, 'Remove cell exclusion').click()
  await btn(p, 'Move here').click()
  await expect(p.locator('.desk')).toContainText('Practice point')
  await btn(p, 'Zoom in').click()
  await btn(p, 'Zoom out').click()
  await btn(p, 'Show complete study area').click()
  await p.locator('canvas').click({ position: { x: 390, y: 210 } })
  await expect(p.locator('.desk')).toContainText('Map inspection')
})
test('briefing, warning, offline JSON round trip and invalid upload', async ({ page: p }) => {
  const grab = async (label: string) => {
    const pending = p.waitForEvent('download')
    await btn(p, label).click()
    const saved = await pending
    const raw = await readFile(await saved.path(), 'utf8')
    if (process.env.PILOT_SHOTS)
      await writeFile(resolve(process.env.PILOT_SHOTS, '..', saved.suggestedFilename()), raw)
    return raw
  }
  await btn(p, 'Briefing').click()
  const txt = await grab('Briefing TXT'),
    json = await grab('Exercise JSON')
  for (const x of [txt, json]) expect(x).toContain(WARNING)
  expect(txt).toContain('UNSENT ADVISORY')
  expect(txt).toContain('31 loaded')
  await btn(p, 'Done').click()
  await rain(p).selectOption('dec15')
  const load = async (raw: string) =>
    p
      .locator('input[type=file]')
      .setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(raw) })
  await load('{}')
  await expect(p.getByRole('status')).toContainText('Invalid')
  await gap(p, '10')
  await load(json)
  await gap(p, '340')
  await btn(p, 'Data & limits').click()
  await expect(p.getByRole('dialog')).toContainText(WARNING)
  await p.keyboard.press('Escape')
  await p.getByRole('link', { name: 'Original drill' }).click()
  await expect(p.getByTestId('nearest')).toHaveText('100')
  await p
    .getByRole('link', { name: /Back to Velachery/ })
    .first()
    .click()
  await gap(p, '340')
})
test('weather uses an explicit request, rejects stale data and keeps last good model (mock)', async ({
  page: p,
}) => {
  let ok = true
  const now = Date.parse('2026-12-26T14:15:00+05:30')
  await p.clock.setFixedTime(now)
  const time = Array.from({ length: 24 }, (_, i) =>
    new Date(Date.parse('2026-12-25T15:00Z') + i * 3600000).toISOString().slice(0, 16),
  )
  await p.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({
      json: {
        latitude: 12.98,
        longitude: 80.22,
        utc_offset_seconds: 19800,
        hourly_units: { precipitation: 'mm' },
        hourly: { time: ok ? time : [], precipitation: time.map(() => 2) },
      },
    }),
  )
  expect(http).toEqual([])
  await rain(p).selectOption('load')
  await expect(p.getByRole('status')).toContainText('Loaded 24')
  await expect(p.getByTestId('rain')).toContainText('48 mm')
  ok = false
  await btn(p, 'Fetch recent model rain').click()
  await expect(p.getByRole('status')).toContainText('Previous exercise kept')
  await expect(p.getByTestId('rain')).toContainText('48 mm')
  expect(http).toHaveLength(2)
})
test('narrow display, map selection, keyboard and input dialog', async ({ page: p }) => {
  for (const width of [1024, 820, 320, 390]) {
    await p.setViewportSize({ width, height: 844 })
    await expect
      .poll(() => p.evaluate(() => document.documentElement.scrollWidth - innerWidth))
      .toBeLessThanOrEqual(0)
  }
  await shot(p, 'mobile')
  await btn(p, 'Inspect Gangai Nagar').focus()
  await p.keyboard.press('Enter')
  await expect(p.getByLabel('Gangai Nagar requests')).toBeVisible()
  await btn(p, 'Inputs').click()
  await expect(p.getByRole('dialog')).toContainText(WARNING)
  await expect(
    p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).resolves.toBeLessThanOrEqual(0)
})

test('hourly review locates an actionable change and rechecks it on map', async ({ page: p }) => {
  await btn(p, 'Access by hour').click()
  const d = p.getByRole('dialog')
  await expect(d).toContainText('Hour 8 · 790 assigned')
  await d.getByRole('button', { name: /Hour 14 · 670 assigned/ }).click()
  await expect(d).toContainText('Add 50 places at Centre B → +50 assignments')
  await expect(d).toContainText('VGP Selva Nagar · 120 unassigned')
  if (process.env.PILOT_SHOTS) await d.screenshot({ path: resolve(process.env.PILOT_SHOTS, 'hours.png') })
  await btn(p, 'View hour 14 on map').click()
  await gap(p, '330')
  await btn(p, 'Inspect Centre B').click()
  await fill(p, 'Centre B capacity', '310')
  await gap(p, '280')
  await p.getByLabel('Replay hour').press('End')
  await gap(p, '340')
})
test('neighbourhood names stay apart across phone and laptop widths', async ({ page: p }) => {
  for (const width of [320, 360, 390, 600, 840, 860, 1024, 1366]) {
    await p.setViewportSize({ width, height: 880 })
    await p.evaluate(async () => {
      await document.fonts.ready
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
    })
    if (width === 320) await shot(p, 'phone-after')
    await expect
      .poll(
        async () =>
          p.evaluate(() => {
            const buttons = [...document.querySelectorAll<HTMLElement>('.areaPin span,.sitePin')]
            return buttons.flatMap((a, i) => {
              const r = a.getBoundingClientRect()
              return buttons
                .slice(i + 1)
                .filter((b) => {
                  const q = b.getBoundingClientRect()
                  return (
                    Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 &&
                    Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2
                  )
                })
                .map((b) => a.innerText + ' / ' + b.innerText + ' ' + innerWidth)
            })
          }),
        { timeout: 1000 },
      )
      .toEqual([])
  }
})
