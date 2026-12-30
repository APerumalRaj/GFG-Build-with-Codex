import { WARNING } from '../engine'
import { areas } from './core'
import { issue, verify, localDay, dayMs, effectiveLabels, empty, type Log } from './learn'
import { readBook } from './book'
import { parseSheet, fieldTemplate, blank } from './field53'
import { corroborate } from './local56'
import { metrics } from './accuracy'

export type Pair60 = { area: number; base: number; issued: number; wet: number; lead: number }
const mean = (ns: number[]) => (ns.length ? ns.reduce((x, y) => x + y, 0) / ns.length : null)
const start = (day: string) => Date.parse(day + 'T00:00:00+05:30')
export function readExport(text: string) {
  if (text.length > 8000000) throw Error('Forecast export exceeds 8 MB.')
  let input
  try {
    input = JSON.parse(text)
  } catch {
    throw Error('Invalid forecast export.')
  }
  if (input?.warning !== WARNING) throw Error('Use the original Forecast log export.')
  return readBook(input.log)
}
export function calendar60(text: string, now: number) {
  if (text.length > 10000 || !Number.isSafeInteger(now)) throw Error('Check calendar size or review clock.')
  const [header, ...lines] = text
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split(/\r?\n/)
  if (header !== 'day,episode' || !lines.length || lines.length > 120)
    throw Error('Use day,episode with 1–120 days.')
  let previous = '',
    last = 0
  const ids = new Set<string>()
  return lines.map((line) => {
    const m = /^(20\d\d-\d\d-\d\d),([A-Za-z0-9][A-Za-z0-9_-]{0,31})$/.exec(line)
    if (!m) throw Error('Use YYYY-MM-DD and one anonymous episode ID on each row.')
    const day = m[1],
      episode = m[2].toUpperCase(),
      t = start(day)
    if (!Number.isFinite(t) || localDay(t) !== day || t + dayMs > now || (last && t - last !== dayMs))
      throw Error('Use consecutive completed IST days in date order, including missing dates.')
    if (episode !== previous && ids.has(episode)) throw Error('Each episode must form one continuous period.')
    ids.add(episode)
    previous = episode
    last = t
    return { day, episode }
  })
}
export function calendarTemplate(book: Log, now: number) {
  const dates = book.issues
    .map((i) => i.f.day)
    .filter((d) => d < localDay(now))
    .sort()
  if (!dates.length) return 'day,episode\r\n'
  const end = start(dates.at(-1)!)
  const rows = []
  for (let t = Math.max(start(dates[0]), end - 119 * dayMs); t <= end; t += dayMs)
    rows.push(localDay(t) + ',')
  return ['day,episode', ...rows].join('\r\n') + '\r\n'
}

function stats(rows: Pair60[], key: 'base' | 'issued') {
  return metrics(
    rows.map((p) => p[key]),
    rows.map((p) => p.wet),
  )
}
export function compareEpisodes(groups: Pair60[][]) {
  if (groups.some((g) => !g.length)) throw Error('Empty event group.')
  const losses = groups.map((g) => ({ a: stats(g, 'base').brier!, b: stats(g, 'issued').brier! }))
  const diffs = losses.map((x) => x.a - x.b)
  let interval: number[] | null = null
  if (diffs.length >= 2) {
    let state = 6001
    const draws = Array.from({ length: 4000 }, () => {
      let total = 0
      for (let i = 0; i < diffs.length; i++) {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0
        total += diffs[Math.floor((state / 4294967296) * diffs.length)]
      }
      return total / diffs.length
    }).sort((a, b) => a - b)
    interval = [draws[99], draws[3899]]
  }
  const wet = groups.filter((g) => g.some((r) => r.wet === 1)).length
  return {
    groups: groups.length,
    wet,
    dry: groups.length - wet,
    fixed: mean(losses.map((v) => v.a)),
    issued: mean(losses.map((v) => v.b)),
    gain: mean(diffs),
    interval,
    baselineCounts: stats(groups.flat(), 'base'),
    issuedCounts: stats(groups.flat(), 'issued'),
  }
}
export function screen60(x: {
  wet: number
  dry: number
  held: number
  gain: number | null
  low: number | null
  extraMisses: number
}) {
  const reasons: string[] = []
  if (
    ![x.wet, x.dry, x.held].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    !Number.isSafeInteger(x.extraMisses)
  )
    reasons.push('Invalid evidence counts.')
  if (x.held) reasons.push('Some episodes lack complete independent coverage.')
  if (x.wet < 30 || x.dry < 30) reasons.push('Need 30 wet and 30 dry episodes.')
  if (x.gain === null || !Number.isFinite(x.gain) || x.gain < 0.02)
    reasons.push('A 0.02 Brier improvement is unproven.')
  if (x.low === null || !Number.isFinite(x.low) || x.low <= 0)
    reasons.push('The lower uncertainty bound must exceed zero.')
  if (x.extraMisses > 0) reasons.push('More wet checkpoints were missed.')
  return reasons
}
function describe(rows: Pair60[]) {
  const split = (group: Pair60[]) => ({ fixed: stats(group, 'base'), issued: stats(group, 'issued') })
  return {
    ...split(rows),
    wet: split(rows.filter((r) => r.wet)),
    dry: split(rows.filter((r) => !r.wet)),
    sites: areas.map((a, i) => ({ name: a.name, ...split(rows.filter((r) => r.area === i)) })),
    bins: Array.from({ length: 5 }, (_, k) => {
      const group = rows.filter((r) => Math.min(4, Math.floor(r.issued * 5)) === k)
      return {
        from: k / 5,
        to: (k + 1) / 5,
        n: group.length,
        mean: mean(group.map((r) => r.issued)),
        observed: mean(group.map((r) => r.wet)),
      }
    }),
  }
}

// Includes every planned checkpoint even when a day or sheet is entirely missing.
export function* review60(input: Log, calendar: string, texts: string[], now: number, attested: boolean) {
  if (!attested) throw Error('Confirm the calendar and independent reports before scoring.')
  const days = calendar60(calendar, now),
    book = readBook(input)
  if (texts.length > days.length || texts.some((t) => !days.map((d) => d.day).includes(parseSheet(t)[0].day)))
    throw Error('Use at most one daily report per calendar date.')
  const verified = yield* corroborate(texts, book, now)
  const groups = new Map<string, { expected: number; rows: Pair60[]; seen: boolean }>()
  const dates = new Map(days.map((d) => [d.day, d.episode]))
  const changes = (book.amendments ?? []).filter((a) => a.area >= 0 && dates.has(a.day) && a.stamp <= now)
  let missingIssues = 0
  for (const { day, episode } of days) {
    const g = groups.get(episode) ?? { expected: 0, rows: [], seen: false }
    groups.set(episode, g)
    g.expected += areas.length
    const f = book.issues.find((i) => i.f.day === day)
    if (!f) {
      missingIssues++
      continue
    }
    const prior = effectiveLabels(book, f.f.stamp)
    if (prior.some((l) => l.area >= 0 && dates.get(l.day) === episode)) g.seen = true
    for (const row of verified.matchedRows.filter((r) => r.day === day)) {
      g.rows.push({
        area: row.area,
        base: row.base,
        issued: row.issued,
        wet: row.wet,
        lead: (start(day) - f.f.stamp) / 3600000,
      })
    }
  }
  const all = [...groups.values()]
  const eligible = all.filter((g) => g.rows.length === g.expected && !g.seen)
  const primary = compareEpisodes(eligible.map((g) => g.rows))
  const rows = all.flatMap((g) => g.rows)
  const holds = screen60({
    wet: primary.wet,
    dry: primary.dry,
    held: all.length - eligible.length,
    gain: primary.gain,
    low: primary.interval?.[0] ?? null,
    extraMisses: primary.issuedCounts.miss - primary.baselineCounts.miss,
  })
  return {
    warning: WARNING,
    version: 'prospective-60',
    reviewedAt: new Date(now).toISOString(),
    scope: 'Research only. Sources and event grouping require independent review. No operational promotion.',
    planned: days.length * areas.length,
    days: days.length,
    missingIssues,
    corrections: changes.filter((a) => a.value !== null).length,
    withdrawals: changes.filter((a) => a.value === null).length,
    missingSheets: days.length - texts.length,
    matched: rows.length,
    unknown: days.length * areas.length - rows.length,
    updated: verified.updated,
    episodes: groups.size,
    partial: all.filter((g) => g.rows.length !== g.expected).length,
    contaminated: all.filter((g) => g.seen).length,
    withheld: all.length - eligible.length,
    heldReports: verified.held,
    leadHours: rows.length
      ? [Math.min(...rows.map((r) => r.lead)), Math.max(...rows.map((r) => r.lead))]
      : null,
    primary,
    descriptive: describe(rows),
    holds,
  }
}
export function audit60(...args: Parameters<typeof review60>) {
  const task = review60(...args)
  let result = task.next()
  while (!result.done) result = task.next()
  return result.value
}
export type Review60 = ReturnType<typeof audit60>

// Isolated test fixture with a missing day and one partial day. Never stored.
export function example60() {
  let book = empty()
  const sheets: string[] = [],
    lines = ['day,episode']
  const first = start('2026-01-02')
  for (let i = 0; i < 4; i++) {
    const t = first + i * dayMs,
      day = localDay(t),
      stamp = t - 6 * 3600000
    lines.push(day + ',' + ['EVENT_A', 'EVENT_B', 'EVENT_C', 'EVENT_C'][i])
    if (i === 3) continue
    const f = {
      day,
      stamp,
      imported: false,
      gfs: Array(96).fill(i === 0 ? 3 : 0),
      ecmwf: Array(96).fill(i === 0 ? 4 : 0),
    }
    book.issues.push(issue(book, f))
    const rows = [fieldTemplate(day, String(stamp)).split('\r\n')[0]]
    for (let j = 0; j < (i === 2 ? 1 : areas.length); j++) {
      const wet = i === 0 && j < 3
      book = verify(
        book,
        {
          day,
          area: j,
          value: +wet,
          confirmed: true,
          evidence: { kind: 'official', ref: 'BOOK_' + i + '_' + j },
        },
        t + dayMs + 60000,
      )
      const report = {
        ...blank(day, j, String(stamp)),
        time_ist: '12:30',
        source: 'field',
        ref: 'REF_' + i + '_' + j,
        marker: 'SITE_A' + j,
        verified: 'yes',
        status: wet ? 'wet' : 'dry',
        coverage: wet ? 'spot' : 'day',
        depth_cm: wet ? '8' : '0',
        road: 'unknown',
      }
      rows.push(Object.values(report).join(','))
    }
    sheets.push(rows.join('\r\n'))
  }
  return { book, sheets, calendar: lines.join('\n'), now: first + 5 * dayMs }
}
