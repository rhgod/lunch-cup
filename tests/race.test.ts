import { expect, test } from 'vitest'
import { runRace, pointsFor, positionAt } from '../src/race.ts'
import type { Menu } from '../src/menus.ts'

const menu = (kcal: number, postedTotal?: number): Menu => ({
  dishes: ['Çorba', 'Köfte', 'Pilav', 'Ayran'].map(name => ({ name, kcal })),
  ...(postedTotal ? { postedTotal } : {}),
})
const day = { adu: menu(200), ktu: menu(250, -5000), trakya: menu(220), sinop: menu(900) }

test('every visitor sees the same race', () => {
  expect(runRace('2027-01-04', day)).toEqual(runRace('2027-01-04', day))
})

test('all horses finish, and the race takes about two minutes', () => {
  const race = runRace('2027-01-04', day)
  expect(race.ranking).toHaveLength(4)
  for (const runner of race.runners) expect(positionAt(runner, race.duration + 1)).toBeGreaterThanOrEqual(1)
  expect(race.duration).toBeGreaterThan(70)
  expect(race.duration).toBeLessThan(160)
})

test('a negative posted total runs backwards and a heavy meal gets sleepy', () => {
  const runners = Object.fromEntries(runRace('2027-01-04', day).runners.map(runner => [runner.id, runner]))
  expect(runners.ktu.backwards).toBe(true)
  expect(runners.sinop.sleepy).toBe(true)
  expect([pointsFor(0), pointsFor(9)]).toEqual([10, 0])
})
