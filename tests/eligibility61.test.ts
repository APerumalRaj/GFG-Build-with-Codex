import { describe, test, expect } from 'vitest'
import { issue, learn, scores, verify, type Log } from '../src/flow/learn'
import { readBook } from '../src/flow/book'
import { batch56 } from '../src/flow/local56'
import { checkpointReview } from '../src/flow/accuracy'
import { example60 } from '../src/flow/prospective60'

const example = example60()
const next = example.book.issues[2].f
function first(): Log {
  return structuredClone({ ...example.book, issues: example.book.issues.slice(0, 1), labels: example.book.labels.slice(0, 8) })
}
function conflict() {
  const book = first()
  book.labels[1].evidence!.ref = 'book_0_0'
  return readBook(book)
}
const correction = (book: Log, area: number, ref: string, value: number | null, stamp: number) =>
  verify(book, { day: book.labels[0].day, area, value, action: 'amend', reason: 'wrong-target',
    confirmed: true, evidence: { kind: 'official', ref } }, stamp)

describe('V6.1 book eligibility', () => {
  test('review, scores and next issue agree on six unique outcomes and all eight probabilities', () => {
    const book = conflict()
    const before = JSON.stringify(book)
    const control = { ...book, labels: book.labels.slice(2) }
    const report = batch56([example.sheets[0]], book, example.now, true)
    expect(report.issued.n).toBe(6)
    const actual = issue(book, next)
    const expected = issue(control, next)
    console.log('Synthetic duplicate case', { matched: report.issued.n, counts: actual.counts,
      changed: actual.areas.filter((a, i) => a.p !== expected.areas[i].p).length })
    expect(actual.counts).toEqual([5, 1])
    expect(actual).toEqual(expected)
    expect(scores(book)).toEqual(scores(control))
    expect(checkpointReview(book, example.now).learned.n).toBe(6)
    expect(JSON.stringify(book)).toBe(before)
  })
  test('legacy labels stay readable and unknown until a new referenced correction', () => {
    const book = first()
    delete book.labels[0].evidence
    const fixed = correction(readBook(book), 0, 'FIX-61', 1, next.stamp)
    expect(learn(fixed, next.stamp).counts).toEqual([5, 2])
    // Online weights depend on arrival order. A correction arrives after the other seven.
    const control = first()
    control.labels[0].stamp = next.stamp
    expect(learn(fixed, next.stamp + 1)).toEqual(learn(control, next.stamp + 1))
    expect(scores(book).n).toBe(7)
    expect(book.labels).toHaveLength(8)
  })
  test('corrections restore only their own target, historical ID reuse stays ambiguous after withdrawal', () => {
    const book = correction(conflict(), 1, 'FIX-02', 1, next.stamp - 2)
    expect(learn(book, next.stamp).counts).toEqual([5, 2])
    const withdrawn = correction(book, 1, 'DROP-02', null, next.stamp - 1)
    expect(learn(withdrawn, next.stamp).counts).toEqual([5, 1])
    expect(scores(withdrawn).n).toBe(6)
    expect(() => correction(withdrawn, 0, 'drop-02', 0, next.stamp)).toThrow(/evidence ID/i)
    expect(() => correction(withdrawn, 0, 'fix-02', 1, next.stamp)).toThrow(/evidence ID/i)
  })
  test('a later cross-day collision never changes the historical input at issuance', () => {
    const book = structuredClone(example.book)
    const late = book.labels[8]
    late.evidence!.ref = 'BOOK_0_0'
    const original = book.issues[2]
    expect(learn(book, late.stamp).counts).toEqual([5, 3])
    expect(learn(book, late.stamp + 1).counts).toEqual([12, 2])
    expect(learn(book, original.f.stamp).w).toEqual(original.weights)
    expect(batch56([example.sheets[2]], book, example.now, true).issued.n).toBe(1)
  })
  test('rejects new reuse across sources, holds both sides of a stored gauge collision', () => {
    const book = first()
    const row = { day: book.labels[0].day, area: -1, value: 28, evidence: { kind: 'gauge' as const, ref: 'Book_0_2' } }
    expect(() => verify(book, { ...row, confirmed: true }, next.stamp)).toThrow(/evidence ID/i)
    book.labels.push({ ...row, stamp: next.stamp })
    expect(learn(book, next.stamp).counts).toEqual([5, 3])
    expect(learn(book, next.stamp + 1).counts).toEqual([5, 2])
    expect(scores(book)).toMatchObject({ n: 7, nRain: 0 })
  })
  test('a frozen issue trained on now-ineligible records stays intact and fails strict replay', () => {
    const book = structuredClone(example.book)
    book.labels[0].evidence = undefined
    const before = JSON.stringify(book)
    expect(batch56([example.sheets[2]], book, example.now, true).issued.n).toBe(0)
    expect(JSON.stringify(book)).toBe(before)
  })
  test('every pair of colliding checkpoints is excluded independent of entry order', () => {
    for (let a = 0; a < 8; a++) {
      for (let b = a + 1; b < 8; b++) {
        const book = first()
        const filtered = { ...book, labels: book.labels.filter(l => l.area !== a && l.area !== b) }
        book.labels[b].evidence!.ref = book.labels[a].evidence!.ref.toLowerCase()
        const expected = learn(filtered, next.stamp)
        expect(learn(book, next.stamp)).toEqual(expected)
        expect(learn({ ...book, labels: [...book.labels].reverse() }, next.stamp)).toEqual(expected)
      }
    }
  })
})
