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
  const key = 'velachery-forecast-book-v1'
  const before = await p.evaluate((k) => localStorage.getItem(k), key)
  await expect(p.getByLabel('Drain model', { exact: true })).toHaveValue('legacy')
  await p.getByLabel('Drain model', { exact: true }).selectOption('survey')
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBe(before)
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
  const afterCorrection = await p.evaluate((k) => localStorage.getItem(k), key)
  await click(p, 'Accuracy lab')
  await click(p, 'Field evidence')
  await expect(p.locator('.acOverview').getByText('1', { exact: true })).toHaveCount(3)
  await expect(p.locator('.acRow').first()).toContainText('0 missed')
  await expect(p.locator('.acRow').first()).toContainText('0 caught')
  const exportEvent = p.waitForEvent('download')
  await click(p, 'Export all results')
  const aggregate = await readFile(await (await exportEvent).path(), 'utf8')
  expect(aggregate).toContain('Adaptive rule | n 1')
  expect(aggregate).not.toContain('SYNTH-UI')
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBe(afterCorrection)
  await click(p, 'Forecast log')
  await p.getByLabel('Saved day').selectOption('2026-08-22')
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
  expect(saved.issues[0]).toEqual(JSON.parse(before!).issues[0])
  await click(p, 'Accuracy lab')
  await click(p, 'Field evidence')
  await expect(p.locator('.acNote')).toContainText('No eligible checkpoint pairs')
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
  await expect(p.locator('.fHead b').first()).toHaveText('42,646')
  await p.getByLabel('Drain model', { exact: true }).selectOption('legacy')
  await expect(p.locator('.fHead b').first()).toHaveText('44,956')
})

test('V5 compares identical storms, keeps inferred links explicit and identifies the briefing', async ({
  page: p,
}) => {
  const band = p.getByRole('region', { name: 'Drainage scenarios' })
  await expect(band).toContainText('3 of 188')
  await click(p, 'Compare drainage')
  await expect(band.locator('article b')).toHaveText(['2,846', '2,792', '3,056'])
  await expect(band).toContainText('4,203 unmatched')
  await expect(band).toContainText('24 segments change status')
  await expect(band).toContainText('Velachery Bypass Road (5)')
  await shot(p, 'compare-drains')
  await click(p, 'Test inferred links')
  await expect(band).toContainText('6 of 255')
  await expect(band).toContainText('67 hypothetical')
  const d = p.waitForEvent('download')
  await click(p, 'Briefing')
  const briefing = await readFile(await (await d).path(), 'utf8')
  expect(briefing).toContain('V5 · With inferred links')
  expect(briefing).toContain('Inferred connections are hypothetical')
  expect(briefing).toContain('2,792 gap')
  expect(briefing).toContain(WARNING)
  await click(p, 'Use as drawn')
  await click(p, 'Set background to zero')
  await expect(band).toContainText('0 m³ assumed background loss')
  await expect(band.locator('article b').first()).toHaveText('4,203')
})
test('V5 follows a named path, inspects returns and marks the inferred map on a phone', async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 })
  await click(p, 'Drains')
  const panel = p.locator('.fInspect')
  await expect(panel).toContainText('W177_F11')
  await click(p, 'Locate highest return')
  await expect(panel).toContainText('367 m³')
  await p.getByLabel('Drain reach').selectOption({ label: 'W178_F5 → W178_F2' })
  await click(p, 'Follow to W178_F1')
  await expect(panel.getByText('Ends at a marked outlet')).toBeVisible()
  await p.getByLabel('Drain model', { exact: true }).selectOption('extended')
  await expect(p.getByText(/Dashed lines are inferred/)).toBeVisible()
  await click(p, 'Fit map')
  await p.locator('canvas').click({ position: { x: 97, y: 75 } })
  await shot(p, 'drain-phone')
  await click(p, 'Compare drainage')
  for (const width of [320, 360, 390, 540, 768, 820, 1024, 1440]) {
    await p.setViewportSize({ width, height: 840 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
test('V5 inlet settings and zero rain leave no phantom release or field priority', async ({ page: p }) => {
  await click(p, 'Inputs')
  await p.getByLabel('V5 inlet limit mm/h').fill('0')
  await click(p, 'View changes')
  await expect(p.locator('.fDrainInfo')).toContainText('0 m³ through outlets')
  await click(p, 'Drains')
  await expect(p.getByRole('button', { name: 'Locate highest return' })).toHaveCount(0)
  await click(p, 'Reset drill')
  await p.getByLabel('Rainfall mm', { exact: true }).fill('0')
  await expect(p.locator('.fHead b').first()).toHaveText('0')
  await expect(p.locator('.fDrainInfo')).toContainText('0 m³ through outlets')
})

test('V5.1 keeps later evidence separate from independent choices and exports both', async ({ page: p }) => {
  await click(p, 'Decision review')
  await expect(p.locator('.rvSummary')).toContainText('0/12 flagged AGS Colony')
  await expect(p.locator('.rvLesson')).toContainText('Withhold the traffic result')
  await expect(p.locator('.rvBest')).toHaveCount(0)
  await expect(p.locator('.rvWarning')).toContainText('9 more overloaded segments')
  const d = p.waitForEvent('download')
  await click(p, 'Export case')
  const note = await readFile(await (await d).path(), 'utf8')
  for (const line of [
    WARNING,
    '21 Oct 2026',
    '0/12 flagged AGS Colony',
    'No qualifying option',
    '3 days',
    'No demonstrated causal benefit',
  ])
    expect(note).toContain(line)
  await shot(p, 'v51-conflict')
  await click(p, '23 Oct 2026')
  await expect(p.locator('.rvSummary')).toContainText('Consistent with the exercise rule')
  await expect(p.locator('.rvSummary')).toContainText('Missing reports leave street conditions unknown')
  await click(p, '2 Nov 2026')
  await expect(p.locator('.rvSummary')).toContainText('Review an alternative')
  await expect(p.locator('.rvLesson')).toContainText('including wind')
  await expect(p.locator('.rvSummary')).toContainText('2/12 flagged AGS Colony')
  await expect(p.locator('.rvSummary')).toContainText('no background removal')
  await expect(p.locator('.rvSummary')).toContainText('remain unknown')
  await shot(p, 'v51-unknown')
  await p.getByLabel('Contact date').fill('2015-12-01')
  await expect(p.locator('.rvAudit [role=status]')).toHaveText('Falls short by 3 calendar days.')
  await p.getByLabel('Contact date').fill('')
  await expect(p.locator('.rvAudit [role=status]')).toHaveText('Date unknown. No conclusion.')
  await p.getByLabel('Contact date').fill('2015-11-28')
  await expect(p.locator('.rvAudit [role=status]')).toHaveText('Meets the notice benchmark.')
})
test('V5.1 opens the selected archived run at H+19 and leaves the book untouched', async ({ page: p }) => {
  const saved = await p.evaluate(() => localStorage.getItem('velachery-forecast-book-v1'))
  await click(p, 'Decision review')
  await p.getByLabel('Replay variant').selectOption('6')
  await p.getByLabel('Travel plan').selectOption('1')
  await click(p, 'Open on map')
  await expect(p.locator('.fScenario')).toContainText('Archived ECMWF')
  await expect(p.getByRole('status').first()).toContainText('missed reported waterlogging')
  await expect(p.getByLabel('Drain model', { exact: true })).toHaveValue('extended')
  await expect(p.getByLabel('Rainfall mm', { exact: true })).toHaveCount(0)
  const d = p.waitForEvent('download')
  await click(p, 'Briefing')
  const note = await readFile(await (await d).path(), 'utf8')
  expect(note).toContain('missed reported waterlogging')
  for (const key of ['H+19', 'Archived ECMWF', '2026-10-20 12:30 IST', '"schoolCut": 90', WARNING])
    expect(note).toContain(key)
  await click(p, 'Inputs')
  await expect(p.getByLabel('Burst strength')).toHaveCount(0)
  await click(p, 'View changes')
  await click(p, 'Use manual')
  await expect(p.getByLabel('Rainfall mm', { exact: true })).toHaveValue('120')
  expect(await p.evaluate(() => localStorage.getItem('velachery-forecast-book-v1'))).toBe(saved)
})
test('V5.1 shows unresolved stress, opens a matched scenario and fits phone widths', async ({ page: p }) => {
  await click(p, 'Decision review')
  await click(p, '100 mm stress test')
  await expect(p.locator('.rvChoices')).toContainText('466–525')
  await expect(p.locator('.rv')).toContainText('No qualifying option')
  await p.getByLabel('Travel plan').selectOption('2')
  await expect(p.locator('.rv')).toContainText('466 trips without a route')
  for (const width of [1440, 1024, 900, 820, 768, 540, 390, 360, 320, 375]) {
    await p.setViewportSize({ width, height: 844 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'width ' + width).toBe(true)
  }
  await shot(p, 'v51-stress-phone')
  await click(p, 'Open on map')
  await expect(p.locator('.fScenario')).toContainText('Hypothetical 100 mm stress test')
  await expect(p.locator('.fScenario')).toContainText('100 mm through H+19')
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const d = p.waitForEvent('download')
  await click(p, 'Briefing')
  const note = await readFile(await (await d).path(), 'utf8')
  expect(note).toContain('7,294 gap')
  expect(note).toContain('Hypothetical storm.')
  expect(note).toContain('"officeCut": 70')
})
test('V5.1 shows failed correction and transfer trade-offs with a traceable error', async ({ page: p }) => {
  await click(p, 'Decision review')
  await click(p, 'Learning results')
  await expect(p.locator('.rvBand').first()).toContainText('5 → 0 of 44')
  const history = p.getByLabel('Feedback window')
  await expect(history.locator('option')).toHaveCount(219)
  await history.selectOption('0')
  await expect(p.locator('.rvLight')).toContainText('No rain code')
  await click(p, 'Kochi airport')
  await expect(p.locator('.rvBand').first()).toContainText('24 → 41 of 71')
  await expect(p.locator('.rvBand').first()).toContainText('14 → 54')
  await expect(p.locator('.rvSensors article')).toHaveCount(4)
  await shot(p, 'v51-learning')
  await click(p, 'Changes only')
  await expect(p.locator('.rvSensors article').first()).toContainText('27 pairs')
  for (const width of [1350, 980, 768, 540, 390, 320]) {
    await p.setViewportSize({ width, height: 795 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'width ' + width).toBe(true)
  }
})

test('V5.2 compares equal airport cohorts and exports both cutoffs privately', async ({ page: p }) => {
  const calls: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) calls.push(r.url())
  })
  await click(p, 'Accuracy lab')
  const v = p.locator('.acOverview')
  await expect(v).toContainText('65 of 101')
  await expect(v).toContainText('87')
  await shot(p, 'v52-airport')
  await click(p, '50% cutoff')
  await expect(v).toContainText('31 of 101')
  await click(p, 'Jun–Sep 2025')
  await expect(v).toContainText('5 of 38')
  await click(p, '20% cutoff')
  await expect(v).toContainText('18 of 38')
  await click(p, 'Oct–30 Dec 2025')
  await expect(v).toContainText('47 of 63')
  const d = p.waitForEvent('download')
  await click(p, 'Export all results')
  const file = await d
  expect(file.suggestedFilename()).toBe('CrisisRoute-accuracy-V5.2.txt')
  const txt = await readFile(await file.path(), 'utf8')
  for (const s of [
    WARNING,
    'hits 65 | misses 36 | false alarms 87',
    'hits 31 | misses 70 | false alarms 17',
    'hits 18 | misses 96',
    '1419/1898',
    'No eligible checkpoint pairs',
  ])
    expect(txt).toContain(s)
  expect(calls).toEqual([])
})
test('V5.2 separates gauge from flood and exposes severe misses and bins', async ({ page: p }) => {
  await click(p, 'Accuracy lab')
  await click(p, 'Tharamani gauge')
  await expect(p.locator('.acOverview')).toContainText('18 of 114')
  await expect(p.locator('.acNote')).toContainText('19 of 24')
  await expect(p.locator('.acNote')).toContainText('95.4%')
  await p.locator('.acLab summary').click()
  await expect(p.locator('.acLab details')).toContainText('2019')
  await shot(p, 'v52-gauge')
  await click(p, '2011–2014')
  await expect(p.locator('.acOverview')).toContainText('12 of 72')
  await click(p, '2016, 2018–19')
  await expect(p.locator('.acOverview')).toContainText('6 of 42')
  await expect(p.locator('.acNote')).toContainText('7 of 10')
})
test('V5.2 compares spatial coverage, marks misses and keeps tolerances visible', async ({ page: p }) => {
  await click(p, 'Accuracy lab')
  await click(p, 'Street checks')
  const v = p.locator('.acPair')
  await expect(v).toContainText('0 of 3')
  await expect(v).toContainText('379 of 1,898')
  await shot(p, 'v52-exact')
  await click(p, 'One-cell margin')
  await expect(v).toContainText('2 of 3')
  await expect(v).toContainText('1,419 of 1,898')
  await p.locator('.acPoint').nth(1).focus()
  await p.keyboard.press('Enter')
  await expect(p.getByText(/Cell 688/)).toContainText('Within the margin only')
  await shot(p, 'v52-streets')
  await p.locator('.acPoint').last().click()
  expect(
    await p.locator('.acMap').evaluate((svg) => {
      const world = (svg as SVGSVGElement).viewBox.baseVal
      return Array.from(svg.querySelectorAll('circle')).every(
        (circle) =>
          circle.cx.baseVal.value - circle.r.baseVal.value >= world.x &&
          circle.cx.baseVal.value + circle.r.baseVal.value <= world.x + world.width,
      )
    }),
  ).toBe(true)
  await click(p, 'Lowest terrain')
  await expect(v).toContainText('1 of 3')
  await expect(v).toContainText('602 of 1,898')
  await click(p, 'No background removal')
  await expect(v).toContainText('1,411 of 1,898')
})
test('V5.2 keeps unknown evidence separate from an empty book and does not write', async ({ page: p }) => {
  const key = 'velachery-forecast-book-v1'
  await click(p, 'Accuracy lab')
  await click(p, 'Field evidence')
  await expect(p.locator('.acNote')).toContainText('No eligible checkpoint pairs')
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBeNull()
  await p.evaluate((k) => localStorage.setItem(k, 'bad-book'), key)
  await p.reload()
  await click(p, 'Accuracy lab')
  await click(p, 'Field evidence')
  await expect(p.locator('.acNote')).toContainText('Coverage unknown')
  await expect(p.locator('.acOverview')).toHaveCount(0)
  await click(p, 'Street checks')
  await expect(p.locator('.acPair')).toContainText('0 of 3')
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBe('bad-book')
})
test('V5.2 inspection pages and expanded calibration fit phone and desktop', async ({ page: p }) => {
  await click(p, 'Accuracy lab')
  for (const width of [320, 390, 600, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 850 })
    for (const t of ['Airport rain', 'Tharamani gauge', 'Street checks', 'Field evidence']) {
      await click(p, t)
      if (await p.locator('.acLab summary').count()) await p.locator('.acLab summary').click()
      if (width === 390 && t === 'Street checks') await shot(p, 'v52-phone')
      const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      expect(over, t + ' at ' + width).toBe(false)
    }
  }
})

test('V5.3 explores errors, dates and heavy rain without a network connection', async ({ page: p }) => {
  const calls: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) calls.push(r.url())
  })
  await click(p, 'Field checks')
  await expect(p.locator('.stStats')).toContainText('491')
  await expect(p.locator('.stStats')).toContainText('618')
  await expect(p.locator('.stPlot .acNote')).toContainText('14.9% lower')
  await expect(p.locator('.stBar').last()).toContainText('0.00977')
  await expect(p.locator('.stRain')).toContainText('Adding weather increased error')
  await shot(p, 'v53-sensors')
  await p.getByLabel('Compare sensor cases').selectOption('rain')
  await expect(p.getByRole('status')).toContainText('5 of 54 pairs')
  await expect(p.locator('.stBar').last()).toContainText('0.01352')
  await click(p, '3–23 Nov 2025')
  await p.locator('.stSites button').filter({ hasText: 'Ambattur' }).click()
  await expect(p.locator('.stPlot .acNote')).toContainText('29.6% higher')
  await p.locator('.stLab details summary').click()
  await expect(p.getByText('Incomplete three-day margins')).toHaveCount(2)
  const exportEvent = p.waitForEvent('download')
  await click(p, 'Export study')
  const data = await readFile(await (await exportEvent).path(), 'utf8')
  for (const label of [WARNING, 'Ganesapuram', '0.00977', '2025-11-03', '2026-02-17'])
    expect(data).toContain(label)
  expect(calls).toHaveLength(0)
})
test('V5.3 contrasts outlet restrictions at fixed demand and retains the current drill', async ({ page: p }) => {
  await click(p, 'Field checks')
  await click(p, 'Drain stress test')
  const cards = p.locator('.stCases>div')
  await expect(cards).toHaveCount(3)
  await expect(cards.first().locator('strong')).toHaveText('2,846')
  await expect(cards.nth(1)).toContainText('20% outlets')
  await expect(cards.last()).toContainText('0% blockage')
  await p.getByLabel('Outlet availability cap').focus()
  await p.keyboard.press('ArrowLeft')
  await expect(cards.nth(1)).toContainText('15% outlets')
  await click(p, 'Map clearing')
  await expect(p.getByRole('heading', { name: 'Also clear local blockage' })).toBeVisible()
  await p.locator('.stLab .stDetails summary').click()
  await expect(p.getByLabel('Local reach')).toBeVisible()
  await expect(p.getByText(/water balance residual/)).toHaveCount(3)
  // Path order is unverified, both, removed, added. Compare actual path styles with the legend.
  const paths = p.locator('.stMap path')
  for (const [i, position] of [3, 2, 1].entries()) {
    const legend = await p
      .locator('.stLegend b')
      .nth(i)
      .evaluate((el) => getComputedStyle(el, '::before').borderTopColor)
    await expect(paths.nth(position)).toHaveCSS('stroke', legend)
  }
  await expect(paths.nth(2)).toHaveAttribute('stroke-dasharray', '24 12')
  await shot(p, 'v53-drains')
  const d = p.waitForEvent('download')
  await click(p, 'Export comparison')
  const data = await readFile(await (await d).path(), 'utf8')
  expect(data).toContain('15%')
  expect(data).toContain(WARNING)
  for (const value of await cards.locator('strong').allInnerTexts())
    expect(data).toContain('unmatched ' + value.replaceAll(',', ''))
  await click(p, 'Simulation')
  await expect(p.locator('.fHead')).toContainText('2,846')
})
test('V5.3 holds unsupported dry or unpaired street evidence and erases stale previews', async ({ page: p }) => {
  await click(p, 'Field checks')
  await click(p, 'Street reports')
  await p.getByLabel('Reading time').fill('10:30')
  await p.getByLabel('Evidence source').selectOption('field')
  await p.getByLabel('Marker ID').fill('Test-9')
  await p.getByLabel('Evidence ID').fill('SYNTH-9')
  await p.getByLabel('Coverage', { exact: true }).selectOption('spot')
  await p.getByLabel('Water status').selectOption('dry')
  await p.getByLabel('Road status').selectOption('open')
  await p.getByLabel('Water above road').fill('0')
  await p.getByRole('checkbox').check()
  await click(p, 'Check report')
  await expect(p.locator('.stAudit')).toContainText('Dry requires full-day evidence')
  await p.getByLabel('Coverage', { exact: true }).selectOption('day')
  await expect(p.getByRole('checkbox')).not.toBeChecked()
  await expect(p.locator('.stAudit')).toHaveCount(0)
  await p.getByRole('checkbox').check()
  await click(p, 'Check report')
  await expect(p.locator('.stAudit')).toContainText('No matching issued forecast')
  await click(p, 'Clear preview')
  await expect(p.getByLabel('Marker ID')).toHaveValue('')
  await p.locator('.stLab .stDetails summary').first().click()
  await shot(p, 'v53-street')
  await p
    .getByLabel('Review CSV')
    .setInputFiles({ name: 'invalid.csv', mimeType: 'text/csv', buffer: Buffer.from('wrong,column\na,b') })
  await expect(p.getByRole('alert')).toContainText('unmodified CSV header')
  expect(await p.evaluate(() => localStorage.getItem('velachery-forecast-book-v1'))).toBeNull()
})
test('V5.3 links a private CSV to a frozen simulated issue and exports no evidence identifiers', async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date('2026-08-21T11:00:00Z'))
  const time = Array.from({ length: 96 }, (_, i) =>
    new Date(Date.parse('2026-08-20') + i * 3600000).toISOString().slice(0, 16),
  )
  await p.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        latitude: 12.98,
        longitude: 80.22,
        utc_offset_seconds: 19800,
        hourly_units: { precipitation_gfs_global: 'mm', precipitation_ecmwf_ifs025: 'mm' },
        hourly: {
          time,
          precipitation_gfs_global: time.map(() => 1),
          precipitation_ecmwf_ifs025: time.map(() => 2),
        },
      },
    }),
  )
  await click(p, 'Load tomorrow')
  await expect(p.getByText('2026-08-22 IST', { exact: true })).toBeVisible()
  await p.clock.setFixedTime(new Date('2026-08-23T03:00:00Z'))
  await p.reload()
  const before = await p.evaluate(() => localStorage.getItem('velachery-forecast-book-v1'))
  expect(before).toBeTruthy()
  await click(p, 'Field checks')
  await click(p, 'Street reports')
  const d = p.waitForEvent('download')
  await click(p, 'Empty field sheet')
  const csv = (await readFile(await (await d).path(), 'utf8')).trim().split(/\r?\n/)
  expect(csv).toHaveLength(9)
  const columns = csv[0].split(','),
    input = csv[1].split(',')
  for (const [key, v] of Object.entries({
    status: 'wet',
    verified: 'yes',
    ref: 'SYNTH-TEMP',
    marker: 'TEST666',
    source: 'official',
    time_ist: '10:20',
    coverage: 'spot',
    depth_cm: '42.12',
    road: 'closed',
    blocked_pct: '50',
    stage_cm: '12',
    datum: 'DatumX',
  }))
    input[columns.indexOf(key)] = v
  const upload = () =>
    p.getByLabel('Review CSV').setInputFiles({
      name: 'trial.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from([csv[0], input.join(',')].join('\n')),
    })
  await upload()
  await expect(p.getByRole('status')).toContainText('1 of 1 eligible')
  await expect(p.locator('.stAudit')).toContainText('Matched · wet')
  const e = p.waitForEvent('download')
  await click(p, 'Export totals')
  const text = await readFile(await (await e).path(), 'utf8')
  for (const a of [WARNING, 'eligible 1', 'Adaptive', 'drain 1', 'stage 1']) expect(text).toContain(a)
  for (const s of ['SYNTH-TEMP', '2026-08-22', '42.12', 'TEST666', 'DatumX']) expect(text).not.toContain(s)
  input[columns.indexOf('issue_ms')] = '123'
  await upload()
  await expect(p.locator('.stAudit')).toContainText('No matching issued forecast')
  expect(await p.evaluate(() => localStorage.getItem('velachery-forecast-book-v1'))).toBe(before)
})
test('V5.3 holds mobile layouts across evidence, drains and data entry', async ({ page: p }) => {
  test.setTimeout(45000)
  await click(p, 'Field checks')
  for (const width of [320, 375, 550, 768, 960, 1220, 1280]) {
    await p.setViewportSize({ width, height: 900 })
    for (const name of ['Sensor study', 'Drain stress test', 'Street reports']) {
      await click(p, name)
      for (const button of await p.locator('.stLab details>summary').all()) await button.click()
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        name + ' at ' + width,
      ).toBe(true)
      if (width === 375 && name === 'Sensor study') await shot(p, 'v53-phone')
    }
  }
})

test('V5.4 shows both comparisons and labels site-period coverage', async ({ page: p }) => {
  await click(p, 'Field checks')
  await click(p, 'Next-day accuracy')
  await expect(p.locator('.nxTotals')).toContainText('419')
  await expect(p.locator('.nxTotals')).toContainText('5 lower')
  await expect(p.locator('.nxTotals')).toContainText('5 tied')
  await expect(p.locator('.nxTotals')).toContainText('1 higher')
  await expect(p.locator('.nxPanel')).toContainText('MGR Canal')
  await expect(p.locator('.nxBars')).toContainText('0.06848')
  await expect(p.locator('.nxBars')).toContainText('0.55748')
  await expect(p.locator('.nxDelta')).toContainText('28.9% lower')
  await shot(p, 'v54-overview')
  await click(p, '15 May – 25 Jun 2026')
  await expect(p.locator('.nxDelta')).toContainText('33.6% lower')
  await p.getByLabel('Cases to compare').selectOption('wet')
  await expect(p.locator('.nxBars')).toContainText('0.11500')
  await expect(p.locator('.nxScope')).toContainText('2 of 42')
  await p.getByRole('button', { name: /Korattur Lake/ }).click()
  await expect(p.locator('.nxPanel')).toContainText('No matching cases')
  await expect(p.locator('.nxBars')).toHaveCount(0)
  await p.getByLabel('Cases to compare').selectOption('all')
  await expect(p.locator('.nxPanel')).toContainText('includes zero')
  await p.getByRole('button', { name: /Padi Kuppam Canal/ }).click()
  await expect(p.locator('.nxDelta')).toContainText('4.0% higher')
  await click(p, '3 Jul – 17 Aug 2026')
  await p.getByRole('button', { name: /Ambattur Lake/ }).click()
  await expect(p.locator('.nxPanel')).toContainText('No paired days')
  await expect(p.locator('.nxDelta')).toHaveCount(0)
})

test('V5.4 calculator uses only the selected site and clears stale estimates', async ({ page: p }) => {
  const before = await p.evaluate(() => JSON.stringify(localStorage))
  const network: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) network.push(r.url())
  })
  await click(p, 'Field checks')
  await click(p, 'Next-day accuracy')
  await click(p, 'Try a reading')
  const form = p.locator('.nxManual')
  const date = form.getByLabel('Issue date')
  await date.fill('2026-07-22')
  const fields = form.locator('input[type=text]')
  for (const [i, value] of ['4', '2', '8', '3', '6'].entries()) await fields.nth(i).fill(value)
  await click(p, 'Estimate next reading')
  await expect(form.getByRole('status')).toContainText('4.00000')
  await expect(form.getByRole('status')).toContainText('2026-07-23')
  await fields.first().fill('-99')
  await expect(form.getByRole('status')).toHaveCount(0)
  await click(p, 'Estimate next reading')
  await expect(form.getByRole('alert')).toContainText('Invalid')
  await fields.first().fill('8')
  await click(p, 'Estimate next reading')
  await expect(form.getByRole('status')).toContainText('6.00000')
  await p.getByRole('button', { name: /Korattur Lake/ }).click()
  await expect(form.getByRole('status')).toHaveCount(0)
  await expect(fields.first()).toHaveValue('')
  await date.fill('2026-07-25')
  await fields.first().fill('1')
  await fields.nth(4).fill('2')
  await click(p, 'Estimate next reading')
  await expect(form.getByRole('status')).toContainText('Fallback')
  await date.fill('2026-07-26')
  await expect(fields.first()).toHaveValue('')
  await expect(form.getByRole('status')).toHaveCount(0)
  await expect(p.evaluate(() => JSON.stringify(localStorage))).resolves.toEqual(before)
  expect(network).toHaveLength(0)
})

test('V5.4 export agrees with both periods and contains no manual input', async ({ page: p }) => {
  await click(p, 'Field checks')
  await click(p, 'Next-day accuracy')
  await click(p, 'Try a reading')
  await p.locator('.nxManual input[type=text]').first().fill('32.424211')
  const download = p.waitForEvent('download')
  await click(p, 'Export results')
  const text = await readFile(await (await download).path(), 'utf8')
  for (const s of [
    WARNING,
    '419 of 528',
    'MGR Canal',
    '0.08143',
    '0.06848',
    'Unavailable',
    'V5.3 with rain',
    'Large changes',
    '5 / 5 / 1',
  ])
    expect(text).toContain(s)
  expect(text).not.toContain('32.424211')
})
test('V5.4 keyboard access and narrow screens keep all results usable', async ({ page: p }) => {
  await click(p, 'Field checks')
  await p.getByRole('button', { name: 'Next-day accuracy' }).focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('.nxPanel summary')).toHaveCount(2)
  for (const toggle of await p.locator('.nxPanel summary').all()) await toggle.click()
  for (const width of [320, 375, 530, 740, 960, 1210, 1440]) {
    await p.setViewportSize({ width, height: 900 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), String(width)).toBe(
      true,
    )
    if (width === 375) await shot(p, 'v54-results-phone')
  }
  await click(p, 'Try a reading')
  await p.getByRole('button', { name: /Korattur Lake/ }).click()
  await p.getByLabel('Issue date').fill('2026-07-11')
  for (const width of [320, 375, 530, 740, 960, 1210, 1440]) {
    await p.setViewportSize({ width, height: 900 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), String(width)).toBe(
      true,
    )
    if (width === 375) await shot(p, 'v54-phone')
    if (width === 1210) await shot(p, 'v54-calculator')
  }
})

test('V5.4 renders all station, period and subset combinations from the same release', async ({ page: p }) => {
  test.setTimeout(60000)
  const study = JSON.parse(await readFile('data/flow/levelsTest54.json', 'utf8'))
  const names = JSON.parse(await readFile('data/flow/levelsFit53.json', 'utf8'))
  await click(p, 'Field checks')
  await click(p, 'Next-day accuracy')
  await expect(p.locator('.nxIntro')).toContainText('3 of 9')
  for (const [k, site] of Object.entries(names) as [string, { name: string }][]) {
    await p.locator('.nxSites button').filter({ hasText: site.name }).click()
    for (const [period, title] of [
      ['A', '15 May – 25 Jun 2026'],
      ['B', '3 Jul – 17 Aug 2026'],
    ]) {
      await click(p, title)
      for (const subset of ['all', 'changed', 'wet', 'nonzero', 'large']) {
        await p.getByLabel('Cases to compare').selectOption(subset)
        const cases = study.sites[k][period]
        const values = cases[subset === 'all' ? 'mae' : subset + 'Mae']
        const expected = values ? [0, 2, 3, 6].map((i) => values[i].toFixed(5)) : []
        await expect(p.locator('.nxBars b')).toHaveText(expected)
        if (!values) await expect(p.locator('.nxPanel .acNote')).toContainText(/No paired days|No matching cases/)
      }
    }
  }
})

async function rapid(p: Page) {
  await click(p, 'Field checks')
  await p.getByRole('button', { name: 'Rapid rises', exact: true }).focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('.rrPick')).toBeVisible()
}
test('V5.5 traces the largest storm miss in the original units', async ({ page: p }) => {
  await rapid(p)
  await expect(p.locator('.rrStats b')).toHaveText(['13 / 16', '1 / 4', '3', '5'])
  await shot(p, 'v55-storm')
  await p.getByRole('combobox', { name: 'Evaluation period' }).selectOption('3')
  await p.getByRole('combobox', { name: 'Reservoir' }).selectOption('2')
  await expect(p.locator('.rrFocus')).toContainText('2024-10-16')
  await expect(p.locator('.rrFocus')).toContainText('+281.00 MCFT')
  await expect(p.locator('.rrFocus')).toContainText('+1.57 ft')
  await expect(p.locator('.rrFocus .acTag')).toHaveText('Miss')
  await p.getByRole('combobox', { name: 'Method' }).selectOption('2')
  await p.locator('.rrTrace select').selectOption({ label: '10-16 · Hit' })
  await expect(p.locator('.rrFocus .acTag')).toHaveText('Hit')
  await p.locator('.rrDetail summary').click()
  await click(p, 'Restore trial method')
  await expect(p.locator('.rrFocus .acTag')).toHaveText('Miss')
})
test('V5.5 all site and period counts agree with research artifacts', async ({ page: p }) => {
  test.setTimeout(75000)
  const cases = (
    await Promise.all(
      ['rapidTest', 'novemberTest', 'forecastTest'].map(async (k) =>
        JSON.parse(await readFile('data/flow/' + k + '55.json', 'utf8')),
      ),
    )
  ).flat()
  await rapid(p)
  for (const [i, z] of cases.entries()) {
    await p.locator('.rrPick select').nth(0).selectOption(String(i))
    for (const [j, g] of [z.total, ...z.sites].entries()) {
      await p
        .locator('.rrPick select')
        .nth(1)
        .selectOption(String(j - 1))
      const m = g.scores.at(-1)
      const ratio = (a: number, b: number) => (b ? a + ' / ' + b : 'No cases')
      await expect(p.locator('.rrStats b')).toHaveText([
        ratio(m.hits, m.hits + m.miss),
        ratio(m.onset[0], m.onset[1]),
        String(m.miss),
        String(m.false),
      ])
      await expect(p.locator('.rrRate')).toContainText(m.n + ' of ' + g.possible)
      await expect(p.locator('.rrCompare button')).toHaveCount(g.scores.length)
    }
  }
})
async function fillSurvey(p: Page) {
  const form = p.locator('.rrSurvey')
  await form.locator('input[type=datetime-local]').fill('2026-01-02T10:30')
  await form.locator('summary').click()
  for (const [i, v] of ['121', '135', '16', '1', '42.37161', '10', '70', '80', '8', '20'].entries())
    await form.locator('input[type=text]').nth(i).fill(v)
  return form
}
test('V5.5 checks survey evidence, resets stale results and stays private', async ({ page: p }) => {
  const before = await p.evaluate(() => JSON.stringify(localStorage))
  const network: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) network.push(r.url())
  })
  await rapid(p)
  await click(p, 'Street measurement')
  const form = await fillSurvey(p)
  await click(p, 'Compare measurements')
  await expect(form.getByRole('alert')).toContainText('Confirm survey')
  await form.getByRole('checkbox').check()
  await click(p, 'Compare measurements')
  await expect(form.getByRole('status')).toContainText('12.0–16.0 cm')
  await expect(form.getByRole('status')).toContainText('Above crown')
  await expect(form.getByRole('status')).toContainText('40.0%')
  await shot(p, 'v55-survey')
  const file = p.waitForEvent('download')
  await click(p, 'Export study results')
  const text = await readFile(await (await file).path(), 'utf8')
  for (const v of [WARNING, 'first 1/4', 'Puzhal', '26 Nov–20 Dec 2026']) expect(text).toContain(v)
  expect(text).not.toContain('42.37161')
  await form.getByLabel('Measured road depth').fill('30')
  await expect(form.getByRole('status')).toHaveCount(0)
  await click(p, 'Compare measurements')
  await expect(form.getByRole('status')).toContainText('Disagreement')
  await click(p, 'Clear readings')
  await expect(form.getByRole('status')).toHaveCount(0)
  await expect(form.getByRole('checkbox')).not.toBeChecked()
  await expect(form.locator('input[type=text]').first()).toHaveValue('')
  expect(await p.evaluate(() => JSON.stringify(localStorage))).toEqual(before)
  expect(network).toHaveLength(0)
})
test('V5.5 long labels and both tabs fit small screens', async ({ page: p }) => {
  await rapid(p)
  await p.locator('.rrPick select').first().selectOption('7')
  await p.locator('.rrPick select').nth(1).selectOption('3')
  await p.locator('.rrDetail summary').click()
  for (const tab of [0, 1]) {
    if (tab) {
      await click(p, 'Street measurement')
      const form = await fillSurvey(p)
      await form.getByRole('checkbox').check()
      await click(p, 'Compare measurements')
    }
    for (const width of [320, 375, 530, 710, 820, 960, 1180, 1440]) {
      await p.setViewportSize({ width, height: 880 })
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        String(width),
      ).toBe(true)
      if (width === 375) await shot(p, tab ? 'v55-survey-phone' : 'v55-phone')
    }
  }
})

async function evidence56(p: Page) {
  await click(p, 'Field checks')
  await p.getByRole('button', { name: 'Local evidence', exact: true }).focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('.leRain')).toBeVisible()
}
test('V5.6 shows the clock reversal and exports only station evidence', async ({ page: p }) => {
  await evidence56(p)
  await expect(p.locator('.leStats b')).toHaveText(['23 / 64', '16 / 64', '21 / 64', '22'])
  await expect(p.locator('.leMethod3')).toContainText('7.68')
  await shot(p, 'v56-rain')
  await p.getByLabel('Reporting window').selectOption('alternate')
  await expect(p.locator('.leStats b')).toHaveText(['6 / 64', '26 / 64', '15 / 64', '22'])
  const pending = p.waitForEvent('download')
  await click(p, 'Export rain study')
  const d = await pending
  expect(d.suggestedFilename()).toBe('CrisisRoute-V5.6-local.txt')
  const text = await readFile(await d.path(), 'utf8')
  expect(text).toContain(WARNING)
  expect(text).toContain('Local 9 km | 624 | 7.6813')
  expect(text).toContain('Local 9 km | 624 | 8.0833')
  expect(text).not.toContain('issue_ms')
})
test('V5.6 shows the correct stress case and missing wet days at each gauge', async ({ page: p }) => {
  await evidence56(p)
  const trial = JSON.parse(await readFile('data/flow/local56.json', 'utf8'))
  await p.locator('.leMore summary').click()
  for (const clock of ['morning', 'alternate']) {
    await p.getByLabel('Reporting window').selectOption(clock)
    await p.getByLabel('Study dates').selectOption('2')
    for (const [j, pt] of trial.points.entries()) {
      await p.getByRole('combobox', { name: 'Gauge', exact: true }).selectOption(String(j))
      const site = trial[clock][2].sites[j]
      const hit = (k: number) => {
        const r = site.scores[k]
        return r.hits + r.miss ? r.hits + ' / ' + (r.hits + r.miss) : '—'
      }
      await expect(p.locator('.leStats b')).toHaveText([hit(3), hit(0), hit(4), String(site.dates)])
      await expect(p.locator('.leMore')).toContainText(pt.name)
      if (!site.dates) await expect(p.locator('.leRain')).toContainText('Detection rates are unavailable')
    }
  }
})
test('V5.6 distinguishes a shut outlet from an unresolved path', async ({ page: p }) => {
  await evidence56(p)
  await click(p, 'Outlet paths')
  await expect(p.locator('.leSection')).toHaveCount(2)
  await expect(p.locator('.leSection').last()).toContainText('Recheck placement')
  await shot(p, 'v56-path')
  await p.getByRole('slider', { name: 'Outlet availability' }).press('Home')
  await expect(p.locator('.leRoute strong')).toHaveText('0 L/s')
  await p.getByLabel('Starting reach').selectOption({ index: 3 })
  await expect(p.locator('.leRoute strong')).toHaveText('Unknown')
  await click(p, 'Rain comparison')
  await click(p, 'Outlet paths')
  await expect(p.getByRole('slider', { name: 'Outlet availability' })).toHaveValue('70')
})
test('V5.6 cross-checks private synthetic sheets, discards stale scores and never writes', async ({ page: p }) => {
  // Exercise the release itself so a different CSV format or forecast version fails this workflow.
  test.setTimeout(60000)
  const key = 'velachery-forecast-book-v1'
  const input: { name: string; mimeType: string; buffer: Buffer }[] = []
  let start = 0
  await p.route('https://api.open-meteo.com/**', (route) => {
    const time = Array.from({ length: 96 }, (_, i) => new Date(start + i * 3600000).toISOString().slice(0, 16))
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        latitude: 12.98,
        longitude: 80.22,
        utc_offset_seconds: 19800,
        hourly_units: { precipitation_gfs_global: 'mm', precipitation_ecmwf_ifs025: 'mm' },
        hourly: {
          time,
          precipitation_gfs_global: time.map(() => 1),
          precipitation_ecmwf_ifs025: time.map(() => 2),
        },
      },
    })
  })
  for (const k of [0, 4]) {
    start = Date.parse('2025-06-30') + k * 86400000
    const stamp = start + 86400000 + 36000000
    await p.clock.setFixedTime(new Date(stamp))
    await p.reload()
    await click(p, 'Load tomorrow')
    await expect(
      p.getByText(new Date(stamp + 86400000).toISOString().slice(0, 10) + ' IST', { exact: true }),
    ).toBeVisible()
    await p.clock.setFixedTime(new Date(stamp + 2 * 86400000))
    await p.reload()
    await click(p, 'Forecast log')
    await p.getByLabel('Field outcome').selectOption(k ? '0' : '1')
    await p.getByLabel('Evidence ID').fill('SYNTH-VERIFY' + k)
    await p.getByRole('checkbox').check()
    await click(p, 'Save verified outcome')
    await expect(p.getByText('Recorded · locked')).toBeVisible()
    await click(p, 'Field checks')
    await click(p, 'Street reports')
    const sheet = p.waitForEvent('download')
    await click(p, 'Empty field sheet')
    const rows = (await readFile(await (await sheet).path(), 'utf8')).trim().split(/\r?\n/)
    const keys = rows[0].split(','),
      values = rows[6].split(',')
    for (const [field, value] of Object.entries({
      time_ist: '12:00',
      marker: 'SYNTH',
      source: 'field',
      ref: 'OTHER' + k,
      verified: 'yes',
      status: k ? 'dry' : 'wet',
      coverage: 'day',
      depth_cm: k ? '0' : '15',
      road: 'unknown',
    }))
      values[keys.indexOf(field)] = value
    rows[6] = values.join(',')
    input.push({ name: 'fixture' + k + '.csv', mimeType: 'text/csv', buffer: Buffer.from(rows.join('\r\n')) })
  }
  const saved = await p.evaluate((k) => localStorage.getItem(k), key)
  await p.reload()
  const web: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) web.push(r.url())
  })
  await evidence56(p)
  await click(p, 'Street outcomes')
  const load = p.locator('.leStreet input[type=file]')
  await expect(load).toBeDisabled()
  await p.locator('.leStreet input[type=checkbox]').check()
  await load.setInputFiles(input)
  await expect(p.locator('.leOutcome b').first()).toHaveText('2')
  await expect(p.locator('.leStats b')).toHaveText(['2', '2', '1', '0'])
  await expect(p.locator('.leOutcome')).not.toContainText('OTHER')
  await shot(p, 'v56-synthetic')
  await load.setInputFiles([input[0], input[0]])
  await expect(p.locator('.leStreet [role=status]')).toContainText('one sheet per date')
  await expect(p.locator('.leOutcome')).toHaveCount(0)
  await load.setInputFiles({ ...input[0], buffer: Buffer.alloc(65537) })
  await expect(p.locator('.leStreet [role=status]')).toContainText('64 KB')
  await load.setInputFiles(input)
  await click(p, 'Clear review')
  await expect(load).toBeDisabled()
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBe(saved)
  expect(web).toHaveLength(0)
})
test('V5.6 all three views including expanded results fit eight viewport widths', async ({ page: p }) => {
  await evidence56(p)
  await p.locator('.leMore summary').click()
  for (const [index, name] of ['Rain comparison', 'Outlet paths', 'Street outcomes'].entries()) {
    if (index) await click(p, name)
    if (index === 2) await expect(p.locator('.leStreet')).toContainText('No saved forecasts')
    for (const width of [320, 375, 530, 710, 820, 960, 1180, 1440]) {
      await p.setViewportSize({ width, height: 880 })
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        name + ' ' + width,
      ).toBe(true)
      if (width === 375) await shot(p, 'v56-phone-' + index)
    }
  }
})

async function timed57(p: Page) {
  await click(p, 'Field checks')
  await p.getByRole('button', { name: 'Timed review', exact: true }).focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('.tmWrap')).toBeVisible()
}
test('V5.7 opens with keyboard, exposes a miss, source exclusions and historical gaps', async ({ page: p }) => {
  await timed57(p)
  const v = p.locator('.tmWrap')
  await expect(v.locator('.tmBadge')).toHaveText('Miss')
  await expect(v).toContainText('2024-10-09 at 08:30')
  await expect(v.locator('.stStats b')).toHaveText(['53 / 56', '4 / 5', '1', '11'])
  await shot(p, 'v57-rain')
  await p.getByLabel('Test period').selectOption('1')
  await expect(v.locator('.stStats b')).toHaveText(['46 / 56', '8 / 10', '2', '4'])
  await p.getByLabel('Report filter').selectOption('1')
  await expect(v.locator('.stStats b')).toHaveText(['13 / 56', '—', '0', '1'])
  await expect(v.locator('.tmBadge')).toHaveText('Excluded by current filter')
  await p.getByLabel('Report date').selectOption('2024-12-01')
  await expect(v.locator('.tmBadge')).toHaveText('No eligible report')
  const pending = p.waitForEvent('download')
  await click(p, 'Export both periods')
  const d = await pending
  const text = await readFile(await d.path(), 'utf8')
  expect(d.suggestedFilename()).toBe('CrisisRoute-V5.7-morning.txt')
  expect(text).toContain(WARNING)
  expect(text).toContain('condition 3')
  expect(text.split('\n').filter((s) => s.match(/^2024-\d\d-\d\d \|/))).toHaveLength(112)
})
test('V5.7 pairs synthetic cross-midnight readings and clears stale evidence without storage or calls', async ({
  page: p,
}) => {
  await timed57(p)
  const before = await p.evaluate(() => JSON.stringify(localStorage))
  const web: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) web.push(r.url())
  })
  await click(p, 'Street & outlet')
  const v = p.locator('.tmWrap'),
    result = v.locator('[role=status]')
  for (const [name, value] of Object.entries({
    'Marker code': 'TEST01',
    'Benchmark code': 'BM44',
    'Street record code': 'R1',
    'Street time IST': '2024-03-12T23:55',
    'Road elevation (cm)': '30',
    'Water elevation at road (cm)': '42',
    'Measured road depth (cm)': '12',
    'Error per reading (± cm)': '1',
    'Outlet time IST': '2024-03-13T00:01',
    'Outlet floor (cm)': '15',
    'Outlet top (cm)': '45',
    'Downstream water (cm)': '52',
    'Observed obstruction (%)': '10',
    'Outlet record code': 'R2',
  }))
    await v.getByLabel(name, { exact: true }).fill(value)
  await v.getByLabel('I checked the marker').check()
  await v.getByLabel('Surveyed reach').selectOption({ index: 1 })
  await v.getByLabel('I independently verified').check()
  await click(p, 'Check readings')
  await expect(result).toContainText('6 min apart')
  await expect(result).toContainText('Above crown')
  await shot(p, 'v57-synthetic')
  await v.getByLabel('Outlet time IST').fill('2024-03-13T00:16')
  await expect(result).toHaveCount(0)
  await expect(v.getByLabel('I independently verified')).not.toBeChecked()
  await v.getByLabel('I independently verified').check()
  await click(p, 'Check readings')
  await expect(result).toContainText('Wet at marker · No pair')
  await expect(result).toContainText('15 minutes')
  await v.getByLabel('Marker code').fill('TEST02')
  await expect(v.getByLabel('I checked the marker')).not.toBeChecked()
  await expect(v.getByLabel('I independently verified')).not.toBeChecked()
  await click(p, 'Morning rain')
  await click(p, 'Street & outlet')
  await expect(v.getByLabel('Marker code')).toHaveValue('')
  expect(await p.evaluate(() => JSON.stringify(localStorage))).toBe(before)
  expect(web).toHaveLength(0)
})
test('V5.7 practice withholds scoring until both rounds and preserves anonymous answers', async ({ page: p }) => {
  await timed57(p)
  await click(p, 'Planning trial')
  const v = p.locator('.tmWrap')
  await expect(v.getByRole('button', { name: 'Start worksheet round' })).toBeDisabled()
  await v.getByLabel('I agree').check()
  for (const mode of ['worksheet', 'assisted']) {
    await click(p, 'Start ' + mode + ' round')
    if (mode === 'worksheet') await expect(v).not.toContainText('3056 unmatched')
    else await expect(v).toContainText('2477 unmatched')
    await v.getByLabel('Baseline unmatched requests').fill('3056')
    await v.getByLabel('Which intervention').selectOption('both')
    await v.getByLabel('Reduction from baseline').fill('579')
    await v.getByLabel('What does this difference').selectOption('requests')
    await v.getByLabel('Can this exercise').selectOption(mode === 'worksheet' ? 'safe' : 'unknown')
    await v.getByLabel('What could verify').selectOption('field')
    await click(p, 'Submit round')
    if (mode === 'worksheet') await expect(v.locator('pre')).toHaveCount(0)
  }
  await expect(v.locator('.stStats').first()).toContainText('5 / 6')
  await expect(v.locator('.stStats').last()).toContainText('6 / 6')
  await shot(p, 'v57-practice')
  const pending = p.waitForEvent('download')
  await click(p, 'Save anonymous trial')
  const txt = await readFile(await (await pending).path(), 'utf8')
  for (const s of [WARNING, 'Practice', '1 unsafe interpretation', 'Score difference 1', 'Time difference'])
    expect(txt).toContain(s)
  await click(p, 'Discard trial')
  await expect(v.locator('.tmCheck input')).not.toBeChecked()
})
test('V5.7 counterbalances order and does not score a change on incomplete practice', async ({ page: p }) => {
  await timed57(p)
  await click(p, 'Planning trial')
  const v = p.locator('.tmWrap')
  await v.getByLabel('Round order').selectOption('assisted')
  await v.getByLabel('I agree').check()
  for (const name of ['assisted', 'worksheet']) {
    await click(p, 'Start ' + name + ' round')
    await click(p, 'Finish incomplete round')
  }
  await expect(v.locator('[role=status]')).toContainText('Incomplete pair')
  await expect(v).not.toContainText('Time difference')
})
test('V5.7 all three views at eight widths including the timed questions', async ({ page: p }) => {
  await timed57(p)
  for (const [i, name] of ['Morning rain', 'Street & outlet', 'Planning trial'].entries()) {
    if (i) await click(p, name)
    if (i === 2) {
      await p.locator('.tmCheck input').check()
      await click(p, 'Start worksheet round')
    }
    for (const width of [320, 375, 530, 710, 820, 960, 1180, 1440]) {
      await p.setViewportSize({ width, height: 880 })
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        name + ' ' + width,
      ).toBe(true)
      if (width === 375) await shot(p, 'v57-phone-' + i)
    }
  }
})

async function pilot58(p: Page) {
  await click(p, 'Field checks')
  await p.getByRole('button', { name: 'Pilot review', exact: true }).focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('.svWrap')).toBeVisible()
  return p.locator('.svWrap')
}
async function exportPilot58(p: Page, label: string) {
  const pending = p.waitForEvent('download')
  await click(p, label)
  const txt = await readFile(await (await pending).path(), 'utf8')
  expect(txt).toContain(WARNING)
  return txt
}
test('V5.8 changing cost keeps missed events and frozen decisions in the export', async ({ page: p }) => {
  const v = await pilot58(p)
  const counts = v.locator('.stStats b')
  await expect(counts).toHaveText(['196', '14', '10 / 14', '8 / 14'])
  await expect(v.locator('.svCost')).toContainText('2 fewer')
  await expect(v).toContainText('2 of 2 paired days')
  await shot(p, 'v58-rain')
  await v.getByLabel('Miss cost', { exact: true }).focus()
  await p.keyboard.press('ArrowRight')
  await expect(v.locator('.svCost')).toContainText('Equal exercise cost')
  await p.keyboard.press('ArrowRight')
  await expect(v.locator('.svCost')).toContainText('2 more')
  await expect(counts).toHaveText(['196', '14', '10 / 14', '8 / 14'])
  const txt = await exportPilot58(p, 'Export comparisons')
  for (const s of [
    'No model passed',
    'Local correction | 196 | 8 | 6 | 23 | 159 | 2/3 | 25.8% | 57.1% | 0.05597 | 47 | 59',
    'Frozen V5.7 | 196 | 10 | 4 | 33',
    'What-if miss cost 6',
    'B · Aug–Sep',
    'Airport check',
  ])
    expect(txt).toContain(s)
  await click(p, 'Reset to 4×')
  await expect(v.locator('.svCost')).toContainText('2 fewer')
})
test('V5.8 shows block failures, calibration and an empty wet sample explicitly', async ({ page: p }) => {
  const v = await pilot58(p)
  const stats = v.locator('.stStats b')
  await click(p, 'A · Jun–Jul')
  await expect(stats).toHaveText(['56', '1', '1 / 1', '0 / 1'])
  await click(p, 'B · Aug–Sep')
  await expect(stats).toHaveText(['56', '3', '0 / 3', '0 / 3'])
  await expect(v).toContainText('including two of at least 65 mm')
  await v.locator('summary').click()
  await expect(v.locator('details')).toContainText('2 weeks with qualifying reports')
  await expect(v.locator('.tmCases b')).toHaveText(['4 / 36', '33 / 36', '6 / 36'])
  await v.getByLabel('Airport sample').selectOption('3')
  await expect(v.locator('.tmCases b')).toHaveText(Array(3).fill('No cases'))
  await expect(v.getByText('Agreement unknown', { exact: true })).toHaveCount(3)
  await shot(p, 'v58-calibration')
  await click(p, 'C · Oct–Dec stress')
  await expect(stats).toHaveText(['84', '10', '9 / 10', '8 / 10'])
  await expect(v).toContainText('shares regional weather')
})
test('V5.8 hypothetical survey overlays keep the drawn denominator, union coverage and worksheet distinct', async ({
  page: p,
}) => {
  const v = await pilot58(p)
  await click(p, 'Drain survey')
  const stats = v.locator('.stStats b'),
    map = v.locator('.svMap'),
    selection = v.locator('.tmHold')
  await expect(stats).toHaveText(['3 / 188', '185', '120', '0'])
  await expect(map).toHaveAccessibleName(/W177_F101 · 5 unresolved/)
  expect((await map.boundingBox())!.width).toBeGreaterThan(380)
  const box = await map.getAttribute('viewBox')
  const save = v.getByRole('button', { name: 'Save survey worksheet' })
  await expect(save).toBeDisabled()
  await click(p, 'Select first three')
  await expect(selection).toContainText('3 selected · 13 distinct')
  await shot(p, 'v58-drain')
  await click(p, 'All assumptions')
  await expect(stats).toHaveText(['3 / 188', '185', '108', '67'])
  await expect(save).toBeDisabled()
  await click(p, 'Zoom to endpoint')
  await expect(map).not.toHaveAttribute('viewBox', box!)
  await click(p, 'Select first three')
  await expect(selection).toContainText('3 selected · 22 distinct')
  const txt = await exportPilot58(p, 'Save survey worksheet')
  for (const s of [
    'No verified connection added',
    '3 / 188',
    'chosen stops 22',
    'Approx. lat, lon 12.98297, 80.21267',
    'Site reference ____',
    'No change to the simulation',
  ])
    expect(txt).toContain(s)
  await shot(p, 'v58-trace')
  await click(p, 'Remove assumption')
  await expect(selection).toContainText('0 selected')
  await expect(save).toBeDisabled()
  await click(p, 'Drawing only')
  await click(p, 'Show full area')
  await expect(map).toHaveAttribute('viewBox', box!)
  await v.getByLabel('Unresolved endpoint').selectOption({ index: 4 })
  await click(p, 'Add endpoint')
  await expect(selection).toContainText('1 selected')
  await click(p, 'Remove endpoint')
  await expect(save).toBeDisabled()
})
test('V5.8 local pilot intake excludes practice, repeats and contradictory summaries, retaining no uploads', async ({
  page: p,
}) => {
  const before = await p.evaluate(() => JSON.stringify(localStorage)),
    web: string[] = []
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) web.push(r.url())
  })
  await timed57(p)
  await click(p, 'Planning trial')
  const form = p.locator('.tmWrap')
  await form.getByLabel('I agree').check()
  for (const mode of ['worksheet', 'assisted']) {
    await click(p, 'Start ' + mode + ' round')
    await form.getByLabel('Baseline unmatched requests').fill('3056')
    await form.getByLabel('Which intervention').selectOption('both')
    await form.getByLabel('Reduction from baseline').fill('579')
    await form.getByLabel('What does this difference').selectOption('requests')
    await form.getByLabel('Can this exercise').selectOption(mode === 'worksheet' ? 'safe' : 'unknown')
    await form.getByLabel('What could verify').selectOption('field')
    await click(p, 'Submit round')
  }
  const t = await form.locator('pre').textContent()
  expect(t).toContain(' · Practice · ')
  // Synthetic parser fixture in memory only. Never save this as a participant or outcome.
  const simulated = t!.replace(' · Practice · ', ' · Independent volunteer · ')
  await click(p, 'Pilot review')
  await click(p, 'Planner records')
  const v = p.locator('.svWrap'),
    upload = v.getByLabel('Anonymous trial files', { exact: true }),
    notice = v.locator('[role=status]')
  const choose = (...a: string[]) =>
    upload.setInputFiles(
      a.map((x, i) => ({ name: 'private-fixture-' + i + '.txt', mimeType: 'text/plain', buffer: Buffer.from(x) })),
    )
  await expect(upload).toBeDisabled()
  await v.getByLabel('I have permission').check()
  await choose(t!)
  await expect(notice).toContainText('1 file checked · 0 eligible')
  await expect(v).toContainText('Time and accuracy differences are unknown')
  await shot(p, 'v58-practice-only')
  await choose(simulated, simulated, t!, simulated.replace('Score difference', 'Contradiction'))
  await expect(notice).toContainText('4 files checked · 0 eligible')
  await expect(v.locator('.stStats b')).toHaveText(['1', '0', '2', '1'])
  await choose(simulated)
  await expect(notice).toContainText('1 file checked · 1 eligible')
  await expect(v).toContainText('Median score change 1 out of 6')
  await expect(v).not.toContainText('private-fixture')
  await choose('x'.repeat(65537))
  await expect(notice).toContainText('up to 64 KB')
  await expect(v).not.toContainText('Median score change')
  await click(p, 'Clear trial review')
  await expect(upload).toBeDisabled()
  await expect(notice).toContainText('No trial records loaded')
  expect(await p.evaluate(() => JSON.stringify(localStorage))).toBe(before)
  expect(web).toEqual([])
})
test('V5.8 three pilot views fit eight viewport widths', async ({ page: p }) => {
  const v = await pilot58(p)
  for (const [i, name] of ['Tharamani rain', 'Drain survey', 'Planner records'].entries()) {
    if (i) await click(p, name)
    else await v.locator('summary').click()
    for (const width of [320, 375, 530, 710, 820, 960, 1180, 1440]) {
      await p.setViewportSize({ width, height: 880 })
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + width).toBe(
        true,
      )
      if (i === 1) {
        const rect = (await v.locator('.svMap').boundingBox())!
        expect(rect.width).toBeGreaterThan(200)
        expect(Math.abs(rect.width - rect.height)).toBeLessThan(2)
      }
      if (width === 375) await shot(p, 'v58-phone-' + i)
    }
  }
})

test('paired stress comparison exports exact snapshot and invalidates after input changes', async ({ page: p }) => {
  await p.setViewportSize({width:390,height:844})
  await click(p, 'Run paired stress test')
  const table = p.getByRole('table', {name:'Paired intervention stress results'})
  await expect(table.getByTestId('stress59-row')).toHaveCount(12)
  await expect(table.getByText('Compound stress', {exact:true})).toHaveCount(3)
  expect(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const pending = p.waitForEvent('download')
  await click(p, 'Export stress comparison')
  const data = JSON.parse(await readFile(await (await pending).path(),'utf8'))
  expect(data.warning).toBe(WARNING)
  expect(data.hour).toBe(3)
  expect(data.cases).toHaveLength(4)
  const rows = table.getByTestId('stress59-row')
  for (const [i,c] of data.cases.entries()) for (const [j,option] of c.plans.entries()) {
    const cells = rows.nth(i*3+j).getByRole('cell')
    expect(await cells.nth(1).innerText()).toContain(Math.round(option.metrics.gap).toLocaleString('en-IN'))
    expect(await cells.nth(2).innerText()).toContain(Math.round(option.metrics.blocked).toLocaleString('en-IN'))
    expect(await cells.nth(3).innerText()).toContain(Math.round(option.metrics.stranded).toLocaleString('en-IN'))
  }
  expect(data.cases[3].setup.capacity).toEqual(data.snapshot.capacity.map((n:number)=>Math.floor(n/2)))
  await shot(p,'v59-phone')
  await p.getByLabel('Hour',{exact:true}).fill('9')
  await expect(p.getByText('Inputs changed — run again', {exact:false})).toBeVisible()
  await expect(p.getByRole('button',{name:'Export stress comparison'})).toHaveCount(0)
  await p.setViewportSize({width:1440,height:1024})
  await click(p,'Run paired stress test')
  await expect(table.getByTestId('stress59-row')).toHaveCount(12)
  await shot(p,'v59-desktop')
})

test('V6.1 field order preserves every cell without sideways scrolling on phones', async ({page:p}) => {
  const table = p.getByRole('table', {name:'Field check order'})
  await expect(table.locator('tbody tr')).toHaveCount(8)
  await p.evaluate(() => document.fonts.ready)
  const cells = table.locator('tbody td')
  const values = await cells.allTextContents()
  expect(values).toHaveLength(80)
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({width, height: 850})
    expect(await table.evaluate(t => {
      const container = t.parentElement!
      return container.scrollWidth - container.clientWidth
    }), 'overflow at '+width).toBeLessThanOrEqual(1)
    expect(await cells.allTextContents()).toEqual(values)
    expect(await cells.evaluateAll(tds => tds.every(td => td.clientWidth > 0 && td.scrollWidth <= td.clientWidth + 1))).toBe(true)
  }
  await p.setViewportSize({width:390,height:844})
  const target = table.getByRole('button', {pressed:false}).first()
  const name = await target.innerText()
  await target.focus()
  await p.keyboard.press('Enter')
  await expect(table.getByRole('button', {name,exact:true})).toHaveAttribute('aria-pressed','true')
})
