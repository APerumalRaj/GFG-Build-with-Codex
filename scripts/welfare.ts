import { readFileSync } from 'node:fs'
import { series, scores, bounds, nx, ny, water } from '../src/district/hazard'
import { priority, adjacent } from '../src/district/priority'
import storms from '../data/south/storms.json'
const year = Number(process.argv[2])
if (![2021, 2023].includes(year)) throw Error('Unsupported year')
const data = year === 2021 ? storms['2021-11-11'] : storms['2023-12-04']
const peak = scores(Math.max(...series(data.values).slice(48)))
const picked = priority(peak),
  near = new Set([...picked].flatMap(adjacent).filter((k) => !water[k]))
const [w, s, e, n] = bounds
const records = new Set<number>()
for (const f of JSON.parse(readFileSync(process.argv[3], 'utf8')).features) {
  if (f.geometry?.type !== 'Point' || f.properties.prec !== 'street' || !f.properties.years.includes(year))
    continue
  const [lon, lat] = f.geometry.coordinates
  if (lon >= w && lon < e && lat > s && lat <= n)
    records.add(Math.floor(((lon - w) / (e - w)) * nx) + nx * Math.floor(((n - lat) / (n - s)) * ny))
}
console.log(
  JSON.stringify({
    year,
    records: records.size,
    within: [...records].filter((k) => picked.has(k)).length,
    adjacent: [...records].filter((k) => near.has(k)).length,
    land: picked.size,
    adjacentLand: near.size,
    screenOnly: [...records].filter((k) => !water[k] && peak[k] >= 55).length,
  }),
)
