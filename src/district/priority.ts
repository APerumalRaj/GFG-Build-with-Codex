import population from '../../data/south/pop.json'
import geometry from '../../data/south/map.json'
import { clamp, water, z, local, nx, ny } from './hazard'
export const pop = population['2025']
const streets = new Set<number>()
geometry.roads.forEach((r) =>
  (r[3] as [number, number, number[]][]).forEach((e) => e[2].forEach((k) => streets.add(k))),
)
export const adjacent = (k: number) => {
  const ids: number[] = []
  for (let j = -1; j <= 1; j++)
    for (let t = -1; t <= 1; t++) {
      const x = (k % nx) + t,
        y = Math.floor(k / nx) + j
      if (x >= 0 && x < nx && y >= 0 && y < ny) ids.push(y * nx + x)
    }
  return ids
}
const base = pop.map(
  (n, k) =>
    0.4 * clamp(Math.log1p(n) / 4, 0, 1) +
    0.3 * (streets.has(k) ? 1 : 0) +
    0.2 * clamp(0.5 + (local[k] - z[k]) / 5, 0, 1),
)
export function priority(score: number[]) {
  const value = base.map((v, i) => v + 0.1 * clamp(score[i] / 95, 0, 1))
  return new Set(
    value
      .map((_, k) => k)
      .filter((k) => !water[k])
      .sort((i, j) => value[j] - value[i] || i - j)
      .slice(0, 700),
  )
}
