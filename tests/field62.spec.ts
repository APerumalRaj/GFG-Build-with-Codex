import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { buildSync } from 'esbuild'
import { execFileSync } from 'node:child_process'
import type { example60 } from '../src/flow/prospective60'
import { WARNING } from '../src/engine'

const url = pathToFileURL(resolve(process.env.CRISISROUTE_FIELD_HTML || 'dist/field62.html')).href
async function download(page: Page, name: string) {
  const step = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  return readFile(await (await step).path(), 'utf8')
}
const file = (name: string, data: string) => ({
  name,
  mimeType: name.endsWith('.csv') ? 'text/csv' : 'application/json',
  buffer: Buffer.from(data),
})
function fixture(): ReturnType<typeof example60> {
  const js = buildSync({
    stdin: {
      contents:
        "import {example60} from './src/flow/prospective60';process.stdout.write(JSON.stringify(example60()))",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    write: false,
  }).outputFiles[0].contents
  return JSON.parse(
    execFileSync(process.execPath, ['--input-type=commonjs'], { input: js, encoding: 'utf8' }),
  )
}
test('private reader goes from issue to receipt to comparison and clears stale evidence', async ({
  page,
}) => {
  test.setTimeout(45000)
  const data = fixture(),
    issue = data.book.issues[0],
    log = { ...data.book, issues: [issue], labels: [] }
  const book = (log: unknown) => file('owner.json', JSON.stringify({ warning: WARNING, log }))
  const first = page.locator('input[type=file]').first(),
    events: string[] = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) events.push(r.url())
  })
  page.on('pageerror', (e) => events.push(e.name))
  await page.clock.setFixedTime(issue.f.stamp + 500)
  await page.goto(url)
  await expect(first).toBeHidden({timeout: 1000})
  await first.setInputFiles(book(log))
  const fields = page.locator('input[type=text]')
  await expect(fields).toHaveCount(8)
  for (let n = 0; n < 8; n++) await fields.nth(n).fill('SITE_A' + n)
  await page.getByRole('checkbox').check()
  await page.getByText('Prepare receipt').click()
  const saved = await download(page, 'Save receipt')
  expect(JSON.parse(saved)).toMatchObject({
    day: issue.f.day,
    issued: issue.f.stamp,
    captured: issue.f.stamp + 500,
  })
  const csv = await download(page, 'Save marker sheet')
  expect(csv.split('SITE_A').length).toBe(9)
  await page.clock.setFixedTime(data.now)
  await first.setInputFiles(book(data.book))
  await page.getByRole('button', { name: /2 Jan 2026/ }).click()
  await expect(page.getByText('Prepare receipt')).toHaveCount(0)
  await page.getByLabel('Private receipt').setInputFiles(file('receipt.json', saved))
  const sheet = page.getByLabel('Independent sheet')
  await sheet.setInputFiles(file('independent.csv', data.sheets[0]))
  const compare = page.getByRole('button', { name: 'Check evidence' })
  await expect(compare).toBeDisabled()
  await page.getByRole('checkbox').check()
  await compare.click()
  await expect(page.getByText('8 of 8 corroborated')).toBeVisible()
  expect(await download(page, 'Save summary')).not.toMatch(/SITE_A|BOOK_|2026-|REF_|owner.json/)
  await page.getByRole('checkbox').uncheck()
  await expect(page.locator('.result')).toHaveCount(0)
  await sheet.setInputFiles(file('wrong.csv', data.sheets[1]))
  await page.getByRole('checkbox').check()
  await compare.click()
  await expect(page.getByRole('alert')).toContainText('Review held')
  await first.setInputFiles(file('bad.json', '{}'))
  await expect(page.getByRole('alert')).toContainText('Unable to validate')
  await expect(page.locator('aside')).toHaveCount(0)
  expect(events).toEqual([])
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})
for (const width of [320, 390, 768, 1280]) {
  test('example keeps missing days visible at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 920 })
    await page.goto(url)
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await fits()
    await page.getByRole('button', { name: 'Try example' }).click()
    await page.getByRole('button', { name: 'Compare example' }).click()
    await expect(page.getByText('1 of 8 corroborated')).toBeVisible()
    await fits()
    const out = await download(page, 'Save summary')
    expect(out).toContain('Synthetic example')
    expect(out).toContain('Unknown 7')
    await page.getByRole('button', { name: /5 Jan 2026/ }).click()
    await expect(page.getByText('No saved forecast.', { exact: false })).toBeVisible()
    await expect(page.locator('.result')).toHaveCount(0)
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(page.locator('aside')).toHaveCount(0)
  })
}
