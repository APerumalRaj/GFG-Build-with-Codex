import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validatePlan, mismatches, replay, compareExercise, reviewSnapshot } from '../scripts/closure61.mjs'

const plan = JSON.parse(readFileSync('docs/evidence/closure61.json'))
const sha = 'a'.repeat(40), pack = 'b'.repeat(64)
const find = id => plan.rows.find(r => r.id === id)
const submit = (id, actual) => ({ id, actual, note: 'Test reference only', at: '2026-12-31T00:00:00.000Z' })
const trial = plan.rows.filter(r => !r.baseline).map(r => submit(r.id, Object.fromEntries(
  r.fields.map(([key,, rule]) => [key, String(({ html:plan.html, inputs:plan.inputs, pack,
    candidate:sha, digest:pack, run:1, max60:60, max120:120 })[rule] ?? rule)]))))
const through = id => trial.slice(0, trial.findIndex(x => x.id === id) + 1)
const check = events => replay(plan, sha, events)

test('CR-20 baseline has one denominator and nine open gates', () => {
  validatePlan(plan)
  const {current} = check([])
  assert.deepEqual(Object.keys(current).sort(), ['D1','D2','H1','R1','R2','R3','S3'])
  assert.equal(plan.rows.filter(r => !current[r.id]).reduce((n,r) => n+r.mins,0),645)
  assert.deepEqual(plan.rows.filter(r => !current[r.id] && r.dep.every(d => current[d])).map(r => r.id), ['S1','S2'])
})
test('reject missing, duplicate, circular, bypassed or premature gates', () => {
  for (const change of [
    p => p.rows.pop(), p => p.rows.push(p.rows[0]), p => p.rows[0].dep.push('H4'),
    p => p.rows.at(-1).dep = [], p => p.rows.at(-1).baseline = 'README.md',
    p => p.rows.at(-2).fields = [], p => p.expected.hold = false
  ]) {
    const variant = structuredClone(plan)
    change(variant)
    assert.throws(() => validatePlan(variant))
  }
})
test('a release cannot skip its prerequisites or accept unknown proof', () => {
  for (const e of [trial.at(-1),submit('X1',{}), {...trial[0], note:''},
    {...trial[0], at:'invalid'}, {...trial[0], actual:{extra:'yes'}}]) {
    assert.throws(() => check([e]))
  }
})
test('a failed check remains in the log, retrying with proof can advance', () => {
  const fail = submit('S1',{eligible:'no',form:'yes'})
  const out = check([fail,trial[0]])
  assert.deepEqual(out.results.map(x=>x.status),['mismatch','recorded'])
  assert.equal(out.results[0].issues.length,1)
  assert.ok(out.current.S1)
})
test('remote, run, artifact and pack identities must agree', () => {
  for (const [id,key] of [['R4','remote'],['H2','ci'],['H2','inputs'],['H3','html'],['D4','pack'],['H4','pack']]) {
    const rows=structuredClone(through(id))
    rows.at(-1).actual[key]='c'.repeat(rows.at(-1).actual[key].length)
    assert.equal(check(rows).results.at(-1).status,'mismatch',id)
  }
})
test('timings must be real, positive and at or below both limits', () => {
  for (const [field,v] of [['launch','61'],['demo','120.1'],['launch','0'],['launch','-8'],['demo','NaN'],['demo','']]) {
    const event=structuredClone(through('D3').at(-1))
    event.actual[field]=v
    assert.ok(mismatches(plan,sha,{},find('D3'),event.actual).length)
  }
})
test('only a fully consistent test sequence can reach all 16 records', () => {
  assert.equal(Object.keys(check(trial).current).length,16)
  assert.throws(()=>check([...trial,trial[0]]))
})
test('withdrawals cascade, preserve previous attempts and leave unrelated proof intact', () => {
  const before=JSON.stringify(trial)
  const out=check([...trial,{...submit('S4',{}),reopen:true}])
  assert.ok(out.current.D3 && !out.current.S4 && !out.current.D4 && !out.current.H4)
  const earlier=check([...trial,{...submit('R2',{}),reopen:true}]).current
  assert.ok(earlier.S1 && !earlier.R4 && !earlier.H2 && !earlier.D3 && !earlier.H4)
  assert.equal(JSON.stringify(trial),before)
})
test('check the measured export, synthetic hold and both local effects', () => {
  assert.deepEqual(compareExercise(plan,plan.expected),[])
  for (const key of Object.keys(plan.expected)) {
    const bad=structuredClone(plan.expected)
    delete bad[key]
    assert.ok(compareExercise(plan,bad).includes(key))
  }
  const bad=structuredClone(plan.expected)
  bad.increase['Baby Nagar']--
  assert.deepEqual(compareExercise(plan,bad),['increase'])
})

test('never import pass flags or progress from an older plan or commit', () => {
  const saved={format:'crisisroute-closure-v2',revision:sha,planDigest:pack,events:[],passed:true}
  assert.equal(Object.keys(reviewSnapshot(plan,sha,pack,saved).current).length,7)
  assert.throws(()=>reviewSnapshot(plan,'f'.repeat(40),pack,saved))
  assert.throws(()=>reviewSnapshot(plan,sha,'e'.repeat(64),saved))
  assert.throws(()=>reviewSnapshot(plan,sha,pack,{...saved,events:[trial.at(-1)]}))
})
