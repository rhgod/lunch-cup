import { readFile, writeFile } from 'node:fs/promises'
import { horses, type HorseId } from '../src/horses.ts'
import { type Menus } from '../src/menus.ts'
import { istanbulNow } from '../src/schedule.ts'
import { CalorieBook } from './calories.ts'
import { sources, type ListedMenu } from './sources.ts'

const file = new URL('../src/menus.json', import.meta.url)
const menus: Menus = JSON.parse(await readFile(file, 'utf8'))
const now = istanbulNow()
// Trakya serves one month per address; other months can be asked for by date.
const today = process.argv[2] ?? now.date

async function read(id: HorseId): Promise<ListedMenu[]> {
  const response = await fetch(sources[id].url(today), {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lunch-cup menu reader)' },
    signal: AbortSignal.timeout(30_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return sources[id].read(await response.text())
}

const results = await Promise.allSettled(horses.map(({ id }) => read(id)))
const listed = results.map((result, index) => {
  const { id } = horses[index]
  if (result.status === 'rejected') console.warn(`${id}: ${result.reason?.cause?.message ?? result.reason}`)
  const found = result.status === 'fulfilled' ? result.value : []
  console.log(`${id}: ${found.length} menus`)
  return { id, found }
})
if (listed.every(({ found }) => !found.length)) throw new Error('No university could be read')

// A race that has been run must never change.
const settled = (date: string) => date < now.date || (date === now.date && now.minutes >= 12 * 60)

const book = new CalorieBook()
for (const day of Object.values(menus))
  for (const menu of Object.values(day))
    menu.dishes.forEach((dish, course) => dish && !dish.estimated && book.learn(dish.name, course, dish.kcal))
for (const { found } of listed)
  for (const { dishes } of found)
    dishes.forEach((dish, course) => dish?.kcal && book.learn(dish.name, course, dish.kcal))

for (const { id, found } of listed)
  for (const { date, dishes, postedTotal } of found) {
    if (settled(date) && menus[date] && !process.argv.includes('--backfill')) continue
    if (settled(date) && menus[date]?.[id]) continue
    menus[date] = { ...menus[date], [id]: book.complete(dishes, postedTotal) }
  }

const sorted = Object.entries(menus).toSorted(([a], [b]) => a.localeCompare(b))
await writeFile(file, `{\n${sorted.map(([date, day]) => `${JSON.stringify(date)}: ${JSON.stringify(day)}`).join(',\n')}\n}\n`)
