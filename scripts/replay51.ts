import data from '../data/flow/history51.json'
import { dryReference, experiment, review, cases, choose } from '../src/flow/decision'
import { writeFileSync, readFileSync } from 'node:fs'
import { fitRain, scoreWindow, transfer } from '../src/flow/feedback'
const file = 'data/flow/decisions51.json'
const limit = dryReference()
const runs = data.runs.map((e) => ({ day: e.day, rows: experiment(e) }))
const stress = experiment(data.runs[0], true)
const encoded = JSON.stringify({ limit, runs, stress }) + '\n'
if (process.argv.includes('--prepare')) writeFileSync(file, encoded)
else if (readFileSync(file, 'utf8') !== encoded) throw Error('Decision comparison is stale')
const study = fitRain(data.windows)
const actions = cases.map((item) => {
  const rows = runs.find((e) => e.day === item.day)!.rows
  return { day: item.day, ...review(rows, limit, item.proxy, item.local) }
})
console.log(
  JSON.stringify(
    {
      limit,
      actions,
      stress: choose(stress, limit),
      first: scoreWindow(study.predictions, 'first'),
      second: scoreWindow(study.predictions, 'second'),
      transfer: transfer(data.kochi),
      water: data.water,
    },
    null,
    2,
  ),
)
