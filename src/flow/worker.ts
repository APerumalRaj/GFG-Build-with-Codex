import { empty, verify, forecast, issue, compare, proxy, paired, localDay, dayMs, type Log } from './learn'
import { readBook } from './book'
import { WARNING } from '../engine'
declare const __HTML__: string
export interface Bucket {
  get(k: string): Promise<{ etag: string; json(): Promise<Log> } | null>
  put(k: string, v: string, opts: { onlyIf: { etagMatches?: string; etagDoesNotMatch?: string } }): Promise<unknown>
}
const file = 'flow/forecast-book-v1.json'
const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }
const respond = (obj: object, status = 200) => Response.json({ warning: WARNING, ...obj }, { status, headers })
async function read(url: string) {
  const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(11000) })
  if (!r.ok) throw Error('Weather unavailable')
  return r.json()
}
export async function handle(req: Request, bucket: Bucket, time: number | (() => number) = Date.now) {
  const clock = typeof time === 'function' ? time : () => time
  const now = clock()
  const rollover = () => localDay(clock()) !== localDay(now)
  const retry = () => respond({ error: 'Local date changed. Retry to save the next day.' }, 409)
  const { pathname: path, origin } = new URL(req.url)
  if (path === '/' || path === '/index.html') {
    const stream = new Blob([Uint8Array.from(atob(__HTML__), (c) => c.charCodeAt(0))])
      .stream()
      .pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream, { headers: { ...headers, 'content-type': 'text/html;charset=utf-8' } })
  }
  if (!['/api/log', '/api/tick', '/api/verify'].includes(path)) return respond({ error: 'Unknown path' }, 404)
  const view = path === '/api/log'
  if (
    view
      ? req.method !== 'GET'
      : req.method !== 'POST' ||
        req.headers.get('x-flow') !== '1' ||
        (req.headers.has('origin') && req.headers.get('origin') !== origin)
  )
    return respond({ error: 'Invalid request' }, 403)
  const stored = await bucket.get(file)
  let log: Log
  try {
    log = stored ? readBook(await stored.json()) : empty()
  } catch {
    return respond({ error: 'Forecast book failed integrity checks. Existing records preserved.' }, 503)
  }
  if (view) return respond({ log })
  const body = await req.text()
  if (body.length > 50000) return respond({ error: 'Too large' }, 413)
  let obj
  try {
    obj = JSON.parse(body || '{}')
  } catch {
    return respond({ error: 'Invalid JSON' }, 400)
  }
  const before = JSON.stringify(log),
    issues: string[] = []
  if (path === '/api/verify') {
    try {
      if (rollover()) return retry()
      log = verify(log, obj, clock())
    } catch (e) {
      return respond({ error: (e as Error).message }, 422)
    }
  } else {
    const tomorrow = localDay(now + dayMs)
    // An unattended owner task can relay the two fixed public feeds if outbound access fails.
    const relay = !req.headers.has('origin') && req.headers.get('x-weather-source') === 'open-meteo'
    const needs = log.issues.some(
      (i) =>
        i.f.day < localDay(now) &&
        i.f.day >= localDay(now - 7 * dayMs) &&
        !log.proxies.some((p) => p.day === i.f.day),
    )
    if (needs)
      try {
        const raw = relay && obj.past ? obj.past : await read(proxy)
        if (rollover()) return retry()
        log = compare(log, raw, clock())
        if (
          log.issues.some(
            (i) =>
              i.f.day < localDay(now) &&
              i.f.day >= localDay(now - 7 * dayMs) &&
              !log.proxies.some((p) => p.day === i.f.day),
          )
        )
          issues.push('Incomplete past estimates')
      } catch {
        issues.push('Past estimates unavailable')
      }
    if (!log.issues.some((i) => i.f.day === tomorrow))
      try {
        const raw = relay && obj.future ? obj.future : await read(paired)
        if (rollover()) return retry()
        const f = forecast(raw, clock())
        log.issues.push({ ...issue(log, f), ...{ source: relay && obj.future ? 'relayed' : 'direct' } })
      } catch {
        issues.push('No complete forecast for tomorrow')
      }
  }
  if (rollover()) return retry()
  readBook(log)
  const changed = before !== JSON.stringify(log)
  if (changed) {
    const ok = await bucket.put(file, JSON.stringify(log), {
      onlyIf: stored ? { etagMatches: stored.etag } : { etagDoesNotMatch: '*' },
    })
    if (!ok) return respond({ error: 'Another update completed. Refresh and retry.' }, 409)
  }
  return respond({ changed, issues, log })
}
export default {
  async fetch(req: Request, env: { BUCKET: Bucket }) {
    try {
      return await handle(req, env.BUCKET)
    } catch {
      return respond({ error: 'Could not read or save the log. Try again.' }, 503)
    }
  },
}
