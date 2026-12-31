import { horses, type HorseId } from './horses.ts'
import { totalKcal, type Menu, type RaceDay } from './menus.ts'

/** Seconds a perfectly average menu takes from gate to finish. */
const averageTime = 100
const step = 0.1
const segmentsPerCourse = 3
const typicalKcal = [135, 320, 285, 140]
/** Above this total the last quarter gets sleepy. */
const heavyMeal = 1000

export interface Runner {
  id: HorseId
  menu: Menu
  backwards: boolean
  sleepy: boolean
  finishTime: number
  /** Share of the track covered, one sample every `step` seconds. */
  track: number[]
}

export interface Race {
  date: string
  runners: Runner[]
  /** Winner first. */
  ranking: Runner[]
  /** When the last horse is home. */
  duration: number
}

/** Small seeded generator (mulberry32), so every visitor sees the same luck. */
export function randomFrom(text: string): () => number {
  let state = 2166136261
  for (const char of text) state = Math.imul(state ^ char.codePointAt(0)!, 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function paces(date: string, id: HorseId, menu: Menu): number[] {
  const random = randomFrom(`${date} ${id}`)
  const drowsiness = Math.min(0.22, Math.max(0, totalKcal(menu) - heavyMeal) / 1400)
  return typicalKcal.flatMap((typical, course) => {
    const kcal = menu.dishes[course]?.kcal ?? 0
    const fuel = 0.11 * Math.tanh((kcal - typical) / typical)
    return Array.from({ length: segmentsPerCourse }, () => {
      const luck = (random() - 0.5) * 0.2
      return 1 + fuel + luck - (course === 3 ? drowsiness : 0)
    })
  })
}

function run(date: string, id: HorseId, menu: Menu): Runner {
  const pace = paces(date, id, menu)
  const track = [0]
  let position = 0
  let speed = 0
  let finishTime = 0
  for (let time = step; !finishTime || time < finishTime + 12; time += step) {
    const target = position >= 1 ? 0.55 : pace[Math.floor(position * pace.length)]
    speed += (target - speed) * 0.05
    const next = position + (speed * step) / averageTime
    if (position < 1 && next >= 1) finishTime = time - step * ((next - 1) / (next - position))
    position = next
    track.push(position)
  }
  return {
    id,
    menu,
    backwards: (menu.postedTotal ?? 0) < 0,
    sleepy: totalKcal(menu) > heavyMeal,
    finishTime,
    track,
  }
}

export function runRace(date: string, day: RaceDay): Race {
  const runners = horses.flatMap(({ id }) => (day[id] ? [run(date, id, day[id])] : []))
  const ranking = runners.toSorted((a, b) => a.finishTime - b.finishTime)
  return { date, runners, ranking, duration: ranking.at(-1)?.finishTime ?? 0 }
}

export function positionAt(runner: Runner, time: number): number {
  const index = Math.max(0, time) / step
  const before = Math.min(Math.floor(index), runner.track.length - 1)
  const after = Math.min(before + 1, runner.track.length - 1)
  return runner.track[before] + (runner.track[after] - runner.track[before]) * (index % 1)
}

/** Order on the track at a moment, leader first; finished horses keep their finishing order. */
export function orderAt(race: Race, time: number): Runner[] {
  return race.runners.toSorted((a, b) => {
    if (a.finishTime <= time || b.finishTime <= time) return a.finishTime - b.finishTime
    return positionAt(b, time) - positionAt(a, time)
  })
}

const pointsByPlace = [10, 6, 4, 2, 1]
export const pointsFor = (place: number) => pointsByPlace[place] ?? 0
