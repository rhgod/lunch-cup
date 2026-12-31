import type { Menus } from './menus.ts'
import { pointsFor, runRace } from './race.ts'
import { pastRaces, seasonStart, type Moment } from './schedule.ts'

export interface Standing {
  id: string
  points: number
  wins: number
  races: number
}

export function standings(menus: Menus, now: Moment): Standing[] {
  const table = new Map<string, Standing>()
  for (const date of pastRaces(menus, now).filter(date => date >= seasonStart)) {
    runRace(date, menus[date]).ranking.forEach((runner, place) => {
      const row = table.get(runner.id) ?? { id: runner.id, points: 0, wins: 0, races: 0 }
      row.points += pointsFor(place)
      row.wins += place === 0 ? 1 : 0
      row.races += 1
      table.set(runner.id, row)
    })
  }
  return [...table.values()].sort((a, b) => b.points - a.points || b.wins - a.wins)
}
