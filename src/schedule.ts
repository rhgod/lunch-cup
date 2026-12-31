import { fieldSize, minimumField, type Menus } from './menus.ts'
import { randomFrom } from './race.ts'

export const raceMinutes = 12 * 60 + 30
/** The first race that counts for the season. */
export const seasonStart = '2027-01-04'

const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

export interface Moment {
  date: string
  /** Since midnight in İstanbul, with fractions. */
  minutes: number
}

export function istanbulNow(at = new Date()): Moment {
  const part = Object.fromEntries(clock.formatToParts(at).map(({ type, value }) => [type, value]))
  return {
    date: `${part.year}-${part.month}-${part.day}`,
    minutes: Number(part.hour) * 60 + Number(part.minute) + (Number(part.second) + at.getMilliseconds() / 1000) / 60,
  }
}

export const isRaceDay = (menus: Menus, date: string) => fieldSize(menus[date]) >= minimumField

/** Races already run, oldest first. */
export function pastRaces(menus: Menus, now: Moment): string[] {
  return Object.keys(menus)
    .filter(date => isRaceDay(menus, date) && (date < now.date || (date === now.date && now.minutes >= raceMinutes)))
    .sort()
}

export interface Programme {
  /** Date of the menus that run today. */
  date: string
  /** An old race shown again because today has no menus. */
  rerun: boolean
}

/** What is on at 12.30 today. */
export function programmeFor(menus: Menus, now: Moment): Programme | undefined {
  if (isRaceDay(menus, now.date)) return { date: now.date, rerun: false }
  const old = pastRaces(menus, now)
  if (!old.length) return undefined
  return { date: old[Math.floor(randomFrom(now.date)() * old.length)], rerun: true }
}

export const nextRaceDay = (menus: Menus, after: string) =>
  Object.keys(menus).filter(date => date > after && isRaceDay(menus, date)).sort()[0]
