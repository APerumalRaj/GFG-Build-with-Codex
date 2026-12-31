import { WARNING } from '../engine'
import { readBook } from './book'
import { issue, localDay, eligibleLabels, dayMs, type Log, type Issue } from './learn'
import { parseSheet, pointCode, blank, fieldTemplate } from './field53'
import { corroborate } from './local56'
import { areas } from './core'
import { metrics } from './accuracy'

const midnight = (day: string) => Date.parse(day + 'T00:00:00+05:30')
const scope = 'Velachery/8/6.2'
const keys = areas.map((a, i) => [pointCode(i), a.name])
function clock(now: number) {
  if (!Number.isSafeInteger(now) || now < 1 || now > 4102444800000) throw Error('Check the review clock.')
}
export function inventory62(input: Log, now: number) {
  clock(now)
  const log = readBook(input)
  if (!log.issues.length) return []
  if (log.issues.some((i) => i.f.stamp > now))
    throw Error('Future issue found. Check the device clock and book.')
  const issues = new Map(log.issues.map((i) => [i.f.day, i]))
  const labels = eligibleLabels(log, now + 1)
  const estimates = new Map(log.proxies.filter((r) => r.stamp <= now).map((r) => [r.day, r.total]))
  const today = localDay(now),
    tomorrow = localDay(now + dayMs)
  const first = [...issues.keys()].sort()[0]
  const days = []
  for (let t = midnight(first); t <= midnight(tomorrow); t += dayMs) {
    const day = localDay(t),
      saved = issues.get(day),
      entries = labels.filter((l) => l.day === day)
    days.push({
      day,
      phase: (!saved
        ? day === tomorrow
          ? 'due'
          : 'missing'
        : day < today
          ? 'complete'
          : day === today
            ? 'underway'
            : 'upcoming') as 'due' | 'missing' | 'complete' | 'underway' | 'upcoming',
      estimate: estimates.get(day) ?? null,
      gauge: entries.find((l) => l.area === -1)?.value ?? null,
      confirmed: entries.filter((l) => l.area >= 0).length,
      stamp: saved?.f.stamp ?? null,
    })
  }
  return days
}

// Re-run the calculation using the original issue cutoff. Do not replace a saved value.
export function check62(input: Log, day: string, now: number) {
  clock(now)
  const log = readBook(input),
    saved = log.issues.find((v) => v.f.day === day)
  if (!saved || saved.f.stamp > now) throw Error('No available issue for this date.')
  const expected = issue({ ...log, issues: log.issues.filter((v) => v !== saved) }, saved.f)
  const values = (v: Issue) => [
    v.g,
    v.e,
    v.gauge,
    v.exposed,
    ...v.counts,
    ...v.weights,
    ...v.areas.flatMap((x) => [x.p, x.base, x.peak, ...x.x]),
  ]
  const next = values(expected)
  if (values(saved).some((x, i) => !Number.isFinite(next[i]) || Math.abs(x - next[i]) > 1e-10))
    throw Error('Issue failed replay. Keep the original record and check its inputs.')
  return saved
}

function markerList(markers: string[]) {
  if (
    !Array.isArray(markers) ||
    markers.length !== areas.length ||
    !markers.every((x) => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(x))
  )
    throw Error('Enter one anonymous code per checkpoint, using letters, numbers, underscores or hyphens.')
  const ids = markers.map((m) => m.toUpperCase())
  if (new Set(ids).size !== areas.length) throw Error('Each checkpoint needs a distinct marker.')
  return ids
}
export type Receipt62 = {
  scope: string
  day: string
  issued: number
  captured: number
  markers: string[]
  digest: string
}
export async function receipt62(
  input: Log,
  day: string,
  captured: number,
  markers: string[],
): Promise<Receipt62> {
  clock(captured)
  if (localDay(captured + dayMs) !== day)
    throw Error('Save the receipt on the day before the forecast window.')
  const ids = markerList(markers)
  const saved = check62(input, day, captured)
  const { f, g, e, gauge, weights, counts, areas: points, exposed, version } = saved
  const header = { scope, day, issued: f.stamp, captured, markers: ids }
  // Canonical field order, including forecast hours outside the scoring window.
  const payload = [
    header,
    keys,
    version,
    f.imported,
    f.gfs,
    f.ecmwf,
    g,
    e,
    gauge,
    weights,
    counts,
    exposed,
    points.map((a) => [a.peak, a.p, a.base, a.x]),
  ]
  if (!globalThis.crypto?.subtle)
    throw Error('Use a secure browser context or open the offline file locally.')
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)))
  return {
    ...header,
    digest: Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join(''),
  }
}
export function sheet62(receipt: Receipt62) {
  const stamp = String(receipt.issued)
  return (
    [
      fieldTemplate(receipt.day, stamp).split('\r\n')[0],
      ...areas.map((_, i) =>
        Object.values({ ...blank(receipt.day, i, stamp), marker: receipt.markers[i] }).join(','),
      ),
    ].join('\r\n') + '\r\n'
  )
}
export async function review62(input: Log, raw: unknown, text: string, now: number, consent: boolean) {
  clock(now)
  if (consent !== true) throw Error('Confirm consent, source independence and fixed markers.')
  const r = raw as Receipt62
  if (!r || r.scope !== scope || typeof r.day !== 'string' || r.day >= localDay(now))
    throw Error('Use an original receipt for a completed IST day.')
  const expected = await receipt62(input, r.day, r.captured, r.markers)
  if (
    Object.keys(r).length !== Object.keys(expected).length ||
    (Object.keys(expected) as (keyof Receipt62)[]).some(
      (k) => JSON.stringify(r[k]) !== JSON.stringify(expected[k]),
    )
  )
    throw Error('Receipt mismatch. Check the original issue and the saved receipt.')
  const rows = parseSheet(text)
  if (rows.some((x) => x.day !== r.day || x.issue_ms !== String(r.issued)))
    throw Error('Wrong observation date or issue time.')
  const lookup = new Map(rows.map((row) => [row.checkpoint, row.marker.toUpperCase()]))
  const generator = corroborate([text], input, now)
  let step = generator.next()
  while (!step.done) step = generator.next()
  const { matchedRows, held } = step.value
  const pairs = matchedRows.filter((x) => lookup.get(pointCode(x.area)) === r.markers[x.area])
  if (pairs.length !== matchedRows.length)
    held.push(['Marker differs from receipt', matchedRows.length - pairs.length])
  const truth = pairs.map((p) => p.wet)
  return {
    matched: pairs.length,
    unknown: areas.length - pairs.length,
    held,
    fixed: metrics(
      pairs.map((p) => p.base),
      truth,
    ),
    issued: metrics(
      pairs.map((p) => p.issued),
      truth,
    ),
    matchedAreas: pairs.map((x) => x.area),
    wet: truth.reduce((sum, v) => sum + v, 0),
  }
}
export type Result62 = Awaited<ReturnType<typeof review62>>
export function aggregate62(r: Result62, demo = false) {
  const score = (m: Result62['fixed']) =>
    m.n ? 'Brier ' + m.brier!.toFixed(5) + ' · misses ' + m.miss + ' · false flags ' + m.false : 'Unscored'
  return [
    WARNING,
    'CrisisRoute V6.2 · ' + (demo ? 'Synthetic example' : 'Owner-attested independent review'),
    'Receipt matched · Local clock · Source authenticity unverified',
    'Corroborated ' + r.matched + '/' + areas.length + ' · Unknown ' + r.unknown + ' · Wet ' + r.wet,
    'Fixed · ' + score(r.fixed),
    'Issued · ' + score(r.issued),
    'Daily descriptive comparison only. No promotion, dispatch or training.',
  ].join('\n')
}
