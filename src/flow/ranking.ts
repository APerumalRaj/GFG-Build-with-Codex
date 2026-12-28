import { defaults, run, survey } from './core'
import { height, nx, ny } from '../pilot/model'
export function rank(score: number[], wet: number[], count: number) {
  if (!Number.isInteger(count) || count < 1 || score.length !== wet.length || !score.every(Number.isFinite))
    throw Error('Bad inspection grid')
  const land = score
    .map((_, i) => i)
    .filter((i) => !wet[i])
    .sort((a, b) => score[b] - score[a] || a - b)
  if (land.length < count) throw Error('Too few land cells')
  const cells = land.slice(0, count)
  const boundary = score[cells[count - 1]]
  return {
    cells,
    ties: land.filter((k) => score[k] === boundary).length,
    selectedTies: cells.filter((k) => score[k] === boundary).length,
  }
}
export function makeRanks() {
  const land = survey.wet.filter((i) => !i).length
  const count = Math.floor(land / 5)
  const take = (score: number[]) => rank(score, survey.wet, count)
  return {
    nx,
    ny,
    land,
    count,
    sets: {
      elevation: take(height.map((v) => -v)),
      default: take(run(defaults()).peak),
      zero: take(run({ ...defaults(), bypass: 0 }).peak),
    },
  }
}
