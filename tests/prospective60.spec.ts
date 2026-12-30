import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'
import { execFileSync } from 'node:child_process'
import type { example60 as makeExample } from '../src/flow/prospective60'
// Bundle the synthetic fixture in Node, including the same JSON data as the app.
function example60(): ReturnType<typeof makeExample> {
  const input = buildSync({
    stdin: {
      contents:
        "import { example60 } from './src/flow/prospective60'; process.stdout.write(JSON.stringify(example60()))",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    write: false,
  }).outputFiles[0].contents
  return JSON.parse(execFileSync(process.execPath, ['--input-type=commonjs'], { input, encoding: 'utf8' }))
}
import { WARNING } from '../src/engine'
const href = pathToFileURL(resolve(process.env.CRISISROUTE_HTML || 'dist/index.html')).href
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const file = (name: string, text: string) => ({
  name,
  buffer: Buffer.from(text),
  mimeType: name.endsWith('.json') ? 'application/json' : 'text/csv',
})
async function save(p: Page, name: string) {
  const [d] = await Promise.all([p.waitForEvent('download'), btn(p, name).click()])
  return readFile(await d.path(), 'utf8')
}
async function open(p: Page) {
  await p.goto(href)
  await btn(p, 'Validation').click()
  await expect(p.getByRole('heading', { name: 'Did learning help across storms?' })).toBeVisible()
}
const storage = (p: Page) => p.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
test('V6 synthetic review stays isolated, exports only aggregates and fits a phone', async ({ page: p }) => {
  const requests: string[] = []
  p.on('request', (req) => {
    if (/^https?:/.test(req.url())) requests.push(req.url())
  })
  await open(p)
  const initial = await storage(p)
  await btn(p, 'Run synthetic example').click()
  const panel = p.locator('.pr60')
  await expect(panel.getByText('15 unknown')).toBeVisible()
  await expect(panel.getByText('Research hold')).toBeVisible()
  const summary = JSON.parse(await save(p, 'Save aggregate review'))
  expect(summary).toMatchObject({
    mode: expect.stringMatching(/Synthetic/),
    planned: 32,
    matched: 17,
    unknown: 15,
    withheld: 1,
  })
  expect(JSON.stringify(summary)).not.toMatch(/EVENT_A|SITE_A|BOOK_0|REF_0|2026-01-02/)
  await panel.locator('summary').click()
  await expect(panel.getByRole('table', { name: 'Loss by checkpoint' }).locator('tbody tr')).toHaveCount(8)
  for (const width of [1280, 390, 320]) {
    await p.setViewportSize({ width, height: 820 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(
      await panel
        .locator('.fScroll, .fScroll td, .fScroll th')
        .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth)),
    ).toBe(true)
    if (process.env.FLOW_SHOTS && width !== 320)
      await panel.screenshot({ path: resolve(process.env.FLOW_SHOTS, 'demo' + width + '.png') })
  }
  await btn(p, 'Clear review').click()
  expect(await storage(p)).toBe(initial)
  expect(requests).toEqual([])
})
test('V6 file review needs attestation, checks calendar gaps and discards stale results', async ({
  page: p,
}) => {
  await open(p)
  const initial = await storage(p),
    e = example60()
  await btn(p, 'Review my forecasts').click()
  await btn(p, 'Use exported log').click()
  const json = p.getByLabel('Forecast log JSON')
  await json.setInputFiles(file('bad.json', '{}'))
  await expect(p.locator('.pr60 [role=alert]')).toBeVisible()
  await json.setInputFiles(file('private.json', JSON.stringify({ warning: WARNING, log: e.book })))
  expect((await save(p, 'Download calendar')).trim().split('\r\n')).toHaveLength(4)
  expect(await save(p, 'Download blank report')).toContain(String(e.book.issues[2].f.stamp))
  const dates = p.getByLabel('Episode calendar CSV'),
    reports = p.getByLabel('Daily report CSVs')
  await dates.setInputFiles(file('period.csv', e.calendar))
  await reports.setInputFiles(e.sheets.map((s, i) => file('sensitive' + i + '.csv', s)))
  const compare = btn(p, 'Compare saved forecasts'),
    check = p.locator('.prConsent input')
  await expect(compare).toBeDisabled()
  await check.check()
  await compare.click()
  await expect(p.locator('.pr60').getByText('15 unknown')).toBeVisible()
  const result = await save(p, 'Save aggregate review')
  expect(result).not.toMatch(/private.json|sensitive|REF_|BOOK_|SITE_A|EVENT_/i)
  expect(JSON.parse(result)).toMatchObject({ planned: 32, matched: 17, primary: { groups: 2 } })
  await check.uncheck()
  await expect(btn(p, 'Save aggregate review')).toHaveCount(0)
  await dates.setInputFiles(file('broken.csv', e.calendar.replace('01-02', '01-01')))
  await check.check()
  await compare.click()
  await expect(p.locator('.pr60 [role=alert]')).toContainText('consecutive')
  await reports.setInputFiles([])
  await expect(check).not.toBeChecked()
  await expect(compare).toBeDisabled()
  await btn(p, 'Clear review').click()
  expect(await storage(p)).toBe(initial)
})
test('V6 clearing a running comparison cancels its export', async ({ page: p }) => {
  await open(p)
  await p.evaluate(() => {
    const button = (s: string) =>
      Array.from(document.querySelectorAll<HTMLButtonElement>('.pr60 button')).find((b) => b.innerText === s)!
    button('Run synthetic example').click()
    queueMicrotask(() => button('Clear review')?.click())
  })
  await expect(btn(p, 'Review my forecasts')).toBeVisible()
  await expect(btn(p, 'Save aggregate review')).toHaveCount(0)
})

test('V6.1 ambiguous outcomes remain visible for correction without silently rewriting history', async ({page:p}) => {
  const {book} = example60()
  book.labels[1].evidence!.ref = 'book_0_0'
  delete book.labels[2].evidence
  const storageName = 'velachery-forecast-book-v1'
  await p.goto(href)
  await p.evaluate(({storageName,book}) => localStorage.setItem(storageName, JSON.stringify(book)), {storageName,book})
  await p.reload()
  await btn(p, 'Forecast log').click()
  await expect(p.getByText(/3 held outside scoring/)).toBeVisible()
  await p.getByLabel('Saved day').selectOption(book.issues[0].f.day)
  await p.getByLabel('Observation target').selectOption('0')
  await expect(p.getByText('Held · unknown')).toBeVisible()
  await btn(p,'Amend outcome').click()
  await p.getByLabel('Field outcome').selectOption('1')
  await p.getByLabel('Evidence ID').fill('book_1_2')
  await p.getByRole('checkbox',{name:/I checked the source/}).check()
  await expect(p.getByText(/Use a new evidence ID/)).toBeVisible()
  await expect(btn(p,'Save correction')).toBeDisabled()
  expect(await p.evaluate(k => localStorage.getItem(k), storageName)).toBe(JSON.stringify(book))
  await p.getByLabel('Evidence ID').fill('New-61')
  await p.getByRole('checkbox',{name:/I checked the source/}).check()
  await btn(p,'Save correction').click()
  await expect(p.getByText(/2 held outside scoring/)).toBeVisible()
  const saved = JSON.parse((await p.evaluate(k => localStorage.getItem(k), storageName))!)
  expect(saved.labels).toEqual(book.labels)
  expect(saved.issues).toEqual(book.issues)
  expect(saved.amendments).toHaveLength(1)
})
