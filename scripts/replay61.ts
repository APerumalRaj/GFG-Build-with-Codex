// Synthetic histories only. Slow reference implementation independent of the eligibility helper.
import assert from 'node:assert/strict'
import { readBook, type Amendment } from '../src/flow/book'
import { learn, scores, eligibleLabels, type Log, type Observation } from '../src/flow/learn'
import { example60 } from '../src/flow/prospective60'

const fixture = example60().book
let state = 6101
const pick = (n: number) => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return Math.floor((state / 4294967296) * n)
}

function synthetic(): Log {
  const book = structuredClone(fixture)
  const amendments: Amendment[] = []
  for (const [index, label] of book.labels.entries()) {
    // All original entries are mature. Simulate historical collisions and missing references.
    const choice = pick(4)
    if (choice === 0) delete label.evidence
    if (choice === 1) label.evidence!.ref = 'book_0_' + pick(8)
    if (pick(2)) {
      amendments.push({
        day: label.day, area: label.area, stamp: label.stamp + 1 + pick(4),
        reason: 'incorrect-value', value: pick(3) === 0 ? null : pick(2),
        evidence: { kind: 'field', ref: 'CHANGE_' + (pick(2) ? index : 0) },
      })
    }
  }
  const first = book.labels[0]
  book.labels.push({
    day: first.day, stamp: first.stamp + 2, area: -1, value: 45,
    evidence: { kind: 'gauge', ref: pick(2) ? 'GAUGE' : 'Book_0_4' },
  })
  return readBook({ ...book, amendments })
}

// Input is structurally validated. For each target, independently search the entire
// visible history for its most recent record and any other use of the same ID.
function reference(book: Log, cutoff: number) {
  const history = [...book.labels, ...(book.amendments ?? [])].filter(r => r.stamp < cutoff)
  const selected: Observation[] = []
  for (const original of book.labels) {
    const latest = history.filter(r => r.day === original.day && r.area === original.area)
      .sort((a, b) => b.stamp - a.stamp)[0]
    if (!latest?.evidence || latest.value === null) continue
    const ref = latest.evidence.ref.toLowerCase()
    if (history.some(r => r !== latest && r.evidence?.ref.toLowerCase() === ref)) continue
    const { day, area, value, stamp, evidence } = latest
    selected.push({ day, area, value, stamp, evidence })
  }
  return selected
}

let checks = 0
for (let k = 0; k < 200; k++) {
  const book = synthetic()
  const initial = JSON.stringify(book)
  for (const day of [0, 8, 16]) {
    for (const offset of [0, 1, 2, 3, 4, 5]) {
      const cutoff = book.labels[day].stamp + offset
      const expected = reference(book, cutoff)
      assert.deepEqual(eligibleLabels(book, cutoff), expected)
      const street = expected.filter(l => l.area >= 0)
      const counts = [0, 1].map(value => street.filter(l => l.value === value).length)
      assert.deepEqual(learn(book, cutoff).counts, counts)
      const report = scores(book, cutoff)
      assert.deepEqual([report.n, report.nRain], [street.length, expected.length - street.length])
      checks++
    }
  }
  assert.equal(JSON.stringify(book), initial)
}
console.log({ syntheticOnly: true, seed: 6101, histories: 200, cutoffChecks: checks, inputMutations: 0 })
