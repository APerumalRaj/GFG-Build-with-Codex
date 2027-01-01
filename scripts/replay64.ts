import { generateCases } from '../src/flow/brief64'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const cases = generateCases()
const source = createHash('sha256').update(JSON.stringify(cases)).digest('hex')
const payload = JSON.stringify({ source, cases }, null, 2) + '\n'
if (process.argv[2] === '--emit') process.stdout.write(payload)
else {
  assert.equal(payload, readFileSync('src/flow/brief64.json', 'utf8'))
  console.log('V6.4 checked both case snapshots and SHA-256', source)
  for (const c of cases)
    console.log(
      c.id,
      c.plans.map((p) => p.request - p.assigned),
      c.plans[2].areas
        .filter((a, i) => a.request - a.assigned > c.plans[0].areas[i].request - c.plans[0].areas[i].assigned)
        .map((a) => a.name),
    )
}
