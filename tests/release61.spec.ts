import { test, expect } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { WARNING } from '../src/engine'
import type { Robustness } from '../src/flow/robust59'

const href = pathToFileURL(resolve(process.env.CRISISROUTE_HTML || 'dist/index.html')).href

test('V6.1 judge key agrees with the offline as-drawn export and both local shortfalls', async ({ page }) => {
  const network: string[] = []
  page.on('request', req => { if (/^https?:/.test(req.url())) network.push(req.url()) })
  await page.goto(href)
  await expect(page.getByText(WARNING, { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Run paired stress test', exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export stress comparison', exact: true }).click()
  const result: Robustness = JSON.parse(await readFile(await (await pending).path(), 'utf8'))
  expect(result).toMatchObject({ warning: WARNING, hour: 3, snapshot: { drainMode: 'survey', mm: 120, duration: 6 } })
  const [current, cleared, combined] = result.cases[0].plans
  const gaps = [current, cleared, combined].map(p => p.metrics.gap)
  expect(gaps).toEqual([2846, 2752, 2372])
  expect(combined.pump).toBe(500)
  const worse = combined.metrics.areas.filter(a =>
    a.gap > current.metrics.areas.find(original => original.name === a.name)!.gap)
  expect(worse.map(a => a.name).sort()).toEqual(['AGS Colony', 'Baby Nagar'])
  const compound = result.cases.find(c => c.name === 'Compound stress')!
  const change = compound.plans[1].metrics.gap - compound.plans[0].metrics.gap
  expect(change).toBe(191)
  expect(network).toEqual([])

  // Only the marked V6.1 answer line is current. Preserve the frozen V4.1 study elsewhere.
  const format = (n: number) => n.toLocaleString('en-IN')
  const answer = 'V6.1 as drawn · ' + gaps.map(format).join(' → ') +
    ' · ' + format(gaps[0] - gaps[2]) + ' fewer unmatched requests'
  for (const path of ['docs/REVIEWER-TRIAL.md', 'docs/evidence/JUDGE-GUIDE.md']) {
    const lines = (await readFile(path, 'utf8')).split(/\r?\n/).filter(line => line.startsWith('V6.1 as drawn · '))
    expect(lines, path).toEqual([answer])
  }

  const table = page.getByRole('table', { name: 'Paired intervention stress results' })
  const rows = table.getByTestId('stress59-row')
  const plans = result.cases.flatMap(c => c.plans)
  await expect(rows).toHaveCount(plans.length)
  for (const [i, option] of plans.entries()) {
    await expect(rows.nth(i).getByRole('cell').nth(1)).toContainText(format(option.metrics.gap))
  }
  const rowCount = await rows.count()
  const increase = Object.fromEntries(worse.map(a => [a.name,
    a.gap - current.metrics.areas.find(original => original.name === a.name)!.gap]))
  await page.getByRole('button', { name: 'Validation', exact: true }).click()
  await page.getByRole('button', { name: 'Run synthetic example', exact: true }).click()
  const panel = page.locator('.pr60')
  const hold = panel.getByText('Research hold', { exact: true })
  await expect(hold).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save aggregate review', exact: true }).click()
  const review = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  expect(review.mode).toContain('Synthetic')
  await expect(panel.getByText(review.unknown + ' unknown')).toBeVisible()
  const measured = {
    gaps, increase, compound: change, rows: rowCount,
    planned: review.planned, matched: review.matched, unknown: review.unknown,
    missed: [review.primary.baselineCounts.miss, review.primary.issuedCounts.miss],
    hold: await hold.isVisible(), externalRequests: network.length,
  }
  const id = process.env.CRISISROUTE_CHECK_ID
  if (id && /^[a-f0-9-]{36}$/.test(id)) {
    await writeFile(resolve('verification', id, 'observed.json'), JSON.stringify(measured), { flag: 'wx' })
  }
  const plan = JSON.parse(await readFile('docs/evidence/closure61.json', 'utf8'))
  expect(measured).toEqual(plan.expected)
})
