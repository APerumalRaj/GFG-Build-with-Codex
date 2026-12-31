import { expect, test } from 'vitest'
import { example60 } from '../src/flow/prospective60'
import { verify, dayMs, empty } from '../src/flow/learn'
import { receipt62, inventory62, review62, check62, aggregate62 } from '../src/flow/cycle62'
const demo = example60(),
  day = '2026-01-02',
  issue = demo.book.issues[0],
  stamp = issue.f.stamp
const start = stamp + 6 * 3600000
const initial = () => ({ ...empty(), issues: [structuredClone(issue)] })
const markers = Array.from({ length: 8 }, (_, i) => 'SITE_A' + i)
const capture = () => receipt62(initial(), day, stamp + 1, markers)
const sheet = demo.sheets[0]
const later = () => structuredClone(demo.book)
test('paired issue plus later estimate does not count as street truth', async () => {
  const b = initial()
  b.proxies.push({ day, total: 2.2, stamp: start + dayMs })
  const inv = inventory62(b, demo.now)
  expect(inv[0]).toMatchObject({ day, estimate: 2.2, confirmed: 0, phase: 'complete' })
  expect(inv[1].phase).toBe('missing')
  expect(inv.at(-1)?.phase).toBe('due')
  const res = await review62(b, await capture(), sheet, demo.now, true)
  expect(res.matched).toBe(0)
  expect(res.fixed.brier).toBeNull()
  expect(res.unknown).toBe(8)
})
test('a receipt is prospective, never retrospective or future dated', async () => {
  await expect(receipt62(initial(), day, start, markers)).rejects.toThrow()
  await expect(receipt62(initial(), day, stamp - 1, markers)).rejects.toThrow()
  await expect(review62(later(), await capture(), sheet, start + dayMs - 1, true)).rejects.toThrow()
  await expect(review62(later(), await capture(), sheet, demo.now, false)).rejects.toThrow()
  await expect(review62(later(), await capture(), demo.sheets[1], demo.now, true)).rejects.toThrow()
})
test('no synthetic or unrecognised receipt fields can be added', async () => {
  const r = await capture()
  for (const value of [
    { ...r, captured: start },
    { ...r, captured: r.captured + 1 },
    { ...r, extra: 'x' },
    { ...r, day: '2026-01-03' },
    null,
  ]) {
    await expect(review62(later(), value, sheet, demo.now, true)).rejects.toThrow()
  }
})
test('bind all hours, replay all issue fields, reject duplicate days', async () => {
  const b = later()
  b.issues[0].f.ecmwf[95] += 0.01
  await expect(review62(b, await capture(), sheet, demo.now, true)).rejects.toThrow()
  for (const field of ['gauge', 'exposed'] as const) {
    const changed = later()
    changed.issues[0][field] += 0.0001
    expect(() => check62(changed, day, demo.now)).toThrow()
  }
  const bad = initial()
  bad.issues.push(issue)
  expect(() => inventory62(bad, demo.now)).toThrow()
})
test('uses independently corroborated pairs and no names or dates in the summary', async () => {
  const b = later(),
    copy = JSON.stringify(b)
  const result = await review62(b, await capture(), sheet, demo.now, true)
  expect(result.matched).toBe(8)
  const raw = issue.areas.reduce((s, a, i) => s + (a.p - Number(i < 3)) ** 2, 0) / 8
  expect(result.issued.brier).toBeCloseTo(raw, 12)
  const text = aggregate62(result)
  expect(text).not.toMatch(/SITE_A|REF_|BOOK_|2026-|[0-9]{13}/)
  expect(text).toContain('8/8')
  expect(JSON.stringify(b)).toBe(copy)
})
test('correction, withdrawal, reuse and weak dry reports stay out', async () => {
  const b = verify(
    later(),
    {
      day,
      area: 0,
      value: null,
      confirmed: true,
      action: 'amend',
      reason: 'wrong-target',
      evidence: { kind: 'official', ref: 'CANCEL1' },
    },
    demo.now,
  )
  const s = sheet.replace('REF_0_1', 'book_0_2').replace('dry,day', 'dry,spot')
  const r = await review62(b, await capture(), s, demo.now, true)
  expect(r.unknown).toBe(4)
  expect(r.matched).toBe(4)
  const before = await review62(b, await capture(), sheet, demo.now - 1, true)
  expect(before.matched).toBe(8)
  const corrected = verify(
    b,
    {
      day,
      area: 0,
      value: 0,
      confirmed: true,
      action: 'amend',
      reason: 'incorrect-value',
      evidence: { kind: 'official', ref: 'FIXED1' },
    },
    demo.now + 1,
  )
  expect((await review62(corrected, await capture(), sheet, demo.now + 1, true)).matched).toBe(7)
})
test('requires eight unique preregistered markers and rejects a moved marker', async () => {
  await expect(receipt62(initial(), day, stamp, [...markers.slice(0, -1), 'site_a0'])).rejects.toThrow()
  await expect(receipt62(initial(), day, stamp, markers.slice(1))).rejects.toThrow()
  const res = await review62(later(), await capture(), sheet.replace('SITE_A1', 'NEW'), demo.now, true)
  expect(res.matched).toBe(7)
  expect(res.held).toContainEqual(['Marker differs from receipt', 1])
})
