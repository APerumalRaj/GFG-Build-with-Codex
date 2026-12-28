import { makeRanks } from '../src/flow/ranking'
import { writeFileSync, readFileSync } from 'node:fs'
const file = 'data/flow/ranks52.json'
const result = makeRanks()
const text = JSON.stringify(result) + '\n'
if (process.argv.includes('--lock')) writeFileSync(file, text, { flag: 'wx' })
else if (readFileSync(file, 'utf8') !== text) throw Error('V5.2 frozen map differs')
console.log(
  'V5.2 ranks',
  result.land,
  result.count,
  Object.entries(result.sets).map(([name, t]) => [name, t.ties, t.selectedTies]),
)
