import { readFile, writeFile } from 'node:fs/promises'
import { type Menus } from '../src/menus.ts'
import { istanbulNow } from '../src/schedule.ts'
import { CalorieBook } from './calories.ts'
import { type ListedMenu } from './read.ts'
import { sourcesFor, type Source } from './sources.ts'

const file = new URL('../src/menus.json', import.meta.url)
const menus: Menus = JSON.parse(await readFile(file, 'utf8'))
const now = istanbulNow()
// Trakya serves one month per address; other months can be asked for by date.
const today = process.argv.slice(2).find(arg => /^\d{4}-/.test(arg)) ?? now.date

async function read({ url, read }: Source): Promise<ListedMenu[]> {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lunch-cup menu reader)' },
    signal: AbortSignal.timeout(30_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const type = response.headers.get('content-type') ?? ''
  const body = new TextDecoder(/8859-9|1254/.test(type) ? 'windows-1254' : 'utf-8').decode(await response.arrayBuffer())
  // Far-off dates are old lists or typos.
  return read(body).filter(menu => Math.abs(Date.parse(menu.date) - Date.parse(today)) < 45 * 86_400_000)
}

const sources = sourcesFor(today)
const results = await Promise.allSettled(sources.map(read))
const listed = results.map((result, index) => {
  const { id } = sources[index]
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
    menu?.dishes.forEach((dish, course) => dish && !dish.estimated && book.learn(dish.name, course, dish.kcal))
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
