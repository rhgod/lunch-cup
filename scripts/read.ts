import { parse, type HTMLElement } from 'node-html-parser'
import type { ListedDish } from './calories.ts'

export interface ListedMenu {
  date: string
  /** In course order: soup, main, side, last. */
  dishes: (ListedDish | null)[]
  postedTotal?: number
}

const months = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık']
const weekdays = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi']
const food = /çorba|pilav|makarna|ayran|köfte|kebab|kebap|tavuk|yoğurt|salata|fasul|nohut|tatlı|meyve|börek|cacık|komposto|turşu|sote|dolma|mantı|pide/i
const closed = /tatil|yılbaşı|bayram|bilgi yok|menü yok/
/** Page furniture that means the list is over. */
const pageEnd = /copyright|©|çerez|kabul et|afiyet olsun|tüm hakları|^(?:next|previous|önceki|sonraki)\b/i
/** Headings that sit between a date and its dishes, or right after them. */
const heading = /^(?:(?:öğle|akşam)(?: yemeği)?|öğlen|ana yemek|yardımcı yemek|star|menüyü puanla|seçmeli.*|vejetaryen.*|[a-d]\)|restaurant|restoran|kalori|standart menü|toplam kalori:?)$|yemek (?:listesi|menüsü)|yemekhane|kampüs|yerleşke|mahalle|daire|güncelleme|rezervasyon|oynatıcı|^konum|para yükle/i
const breakfast = /zeytin(?!yağ)|reçel|haşlanmış yumurta/i

export const tidy = (text: string) => text.replace(/[\s\u00a0\u200b]+/g, ' ').trim()

const lower = (text: string) => tidy(text).toLocaleLowerCase('tr')

/**
 * Reads a date at the start of a line: "4 Ocak 2027 Pazartesi", "4.01.2027", "04-01-2027" or "4 Ocak".
 * A weekday that does not fit means a typo in the list.
 */
export function readDate(text: string, today: string): string | undefined {
  const line = lower(text)
  const numeric = line.match(/^(\d{1,2})[./-](\d{1,2})[./-](20\d\d)/)
  const written = line.match(new RegExp(`^(\\d{1,2}) (${months.join('|')})(?!\\p{L})(?: (20\\d\\d))?`, 'u'))
  let day: number, month: number, year: number | undefined
  if (numeric) [day, month, year] = [Number(numeric[1]), Number(numeric[2]), Number(numeric[3])]
  else if (written) [day, month, year] = [Number(written[1]), months.indexOf(written[2]) + 1, written[3] ? Number(written[3]) : undefined]
  else return undefined
  if (!year) {
    // The nearest such month: a December day read in January belongs to last year.
    const [thisYear, thisMonth] = today.split('-').map(Number)
    year = thisYear + (month - thisMonth > 6 ? -1 : thisMonth - month > 6 ? 1 : 0)
  }
  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const parsed = new Date(`${date}T00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return undefined
  const weekday = line.match(/(?<!\p{L})(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?!\p{L})/u)?.[1]
  if (weekday && weekdays[parsed.getUTCDay()] !== weekday) return undefined
  return date
}

const titleCase = (text: string) =>
  text.toLocaleLowerCase('tr').replace(/(^|[\s(/.+-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toLocaleUpperCase('tr'))

const calories = /(\d{2,4})\s*(?:kcal|kkal|kalori|kal|cal)(?!\p{L})\.?/iu

/** Reads "Et Haşlama 290 Kcal / Adana Kebap": the first choice, without allergen numbers. */
export function readDish(text: string): ListedDish | null {
  const choice = tidy(text).replace(/\(\s*[A-Z](?:\s*,\s*[A-Z])*\s*\)?|~/g, ' ').split(/ \/ | veya /i)[0]
  const kcal = choice.match(calories)
  const name = tidy(choice.replace(calories, '').replace(/\(\s*[\d,.\s-]*\)/g, '').replace(/^[-•*:\d.)\s]+|[-•*:~(\s]+$|\s+[\d/]{3,}$|\s*\([A-Z,]*\)?\s*~?$/g, ''))
  if (!/\p{L}{3}/u.test(name) || name.length > 60) return null
  return kcal ? { name: titleCase(name), kcal: Number(kcal[1]) } : { name: titleCase(name) }
}

/** Puts the soup first, and a short menu such as "Etli Pilav, Ayran" into the right wells. */
export function intoCourses(dishes: ListedDish[]): (ListedDish | null)[] {
  const rest = [...dishes]
  const soup = rest.findIndex(dish => /çorba|çorbası/i.test(dish.name))
  const first = soup >= 0 ? rest.splice(soup, 1)[0] : rest.length >= 4 ? rest.shift()! : null
  const last = rest.length > 1 ? rest.pop()! : null
  return [first, rest[0] ?? null, rest[1] ?? null, last]
}

const onlyCalories = /^\(?\s*\d{2,4}\s*(?:kcal|kkal|kalori|kal|cal)\.?\s*\)?$/i
const totalLine = /^(?:toplam|öğünlük)?\s*(?:kalori|enerji)?\s*:?\s*(-?\d{3,4})\s*(?:kcal|kkal|kalori|kal|cal)?\.?$|^(?:toplam|kalori)\D{0,12}(\d{3,4})/i

interface Found {
  date: string
  listed: ListedDish[]
  postedTotal?: number
}

/** Turns the lines listed under one date into a menu. */
function toMenu(date: string, lines: string[]): Found | undefined {
  const dishes: ListedDish[] = []
  let postedTotal: number | undefined
  if (closed.test(lower(lines.slice(0, 4).join(' ')))) return undefined
  // Some lists put the whole menu in one cell, separated by commas.
  const listed = lines.flatMap(line => {
    const quoted = line.replaceAll('\\', '').match(/"(.+,.+)"/)?.[1] ?? line
    return quoted.split(',').length >= 3 && !/\(\s*\d+\s*,/.test(quoted) ? quoted.split(',') : [line]
  })
  for (const line of listed) {
    const text = tidy(line)
    if (!text || weekdays.includes(lower(text))) continue
    if (pageEnd.test(text)) break
    if (heading.test(text)) continue
    const last = dishes.at(-1)
    const figure = onlyCalories.test(text) ? Number(text.match(/\d+/)![0]) : 0
    // A lone figure belongs to the dish above it, unless it is too big to be one dish.
    if (figure && figure < 700 && last && !last.kcal && (figure < 400 || dishes.some(dish => dish.kcal))) {
      last.kcal = figure
      continue
    }
    const total = figure ? [text, String(figure)] : text.match(totalLine)
    if (total) {
      const value = Number(total[1] ?? total[2])
      // KTÜ posts -5000; anything else outside one meal is a stray number.
      if (value === -5000 || (value >= 400 && value <= 2500)) postedTotal = value
      continue
    }
    if (dishes.length >= 6) break
    const dish = readDish(text)
    if (dish && !dishes.some(other => other.name === dish.name)) dishes.push(dish)
  }
  if (dishes.length < 2 || !dishes.some(dish => food.test(dish.name))) return undefined
  return { date, listed: dishes, ...(postedTotal ? { postedTotal } : {}) }
}

/** What follows the last day on a page is not food, so no day is longer than the usual one. */
function finish(found: Found[]): ListedMenu[] {
  const counts = found.map(menu => menu.listed.length)
  const usual = counts.toSorted((a, b) => counts.filter(n => n === b).length - counts.filter(n => n === a).length)[0]
  const days = new Map<string, ListedMenu>()
  for (const { listed, ...menu } of found) {
    if (days.has(menu.date) || listed.some(dish => breakfast.test(dish.name))) continue
    days.set(menu.date, { ...menu, dishes: intoCourses(listed.slice(0, usual)) })
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date))
}

const blocks = /<\/?(?:td|th|tr|li|p|div|br|small|h[1-6]|table|ul|ol|hr|section|article)\b[^>]*>/gi

const textLines = (html: string) =>
  parse(html.replace(blocks, '\n')).text.split('\n').map(tidy).filter(Boolean)
    // Some pages put the unit in an element of its own.
    .reduce<string[]>((lines, line) => {
      if (/^(?:k?cal|kkal|kalori)$/i.test(line) && /^\d+$/.test(lines.at(-1) ?? '')) lines[lines.length - 1] += ` ${line}`
      else lines.push(line)
      return lines
    }, [])

/** Calendar tables: a row of dates, with each day's dishes underneath in the same column. */
function readColumns(table: HTMLElement, today: string): Found[] {
  const open = new Map<number, { date: string; lines: string[] }>()
  const found: Found[] = []
  const close = (column: number) => {
    const day = open.get(column)
    const menu = day && toMenu(day.date, day.lines)
    if (menu) found.push(menu)
    open.delete(column)
  }
  for (const row of table.querySelectorAll('tr')) {
    row.querySelectorAll('td, th').forEach((cell, column) => {
      const lines = textLines(cell.innerHTML)
      const date = lines[0] ? readDate(lines[0], today) : undefined
      if (date) {
        close(column)
        open.set(column, { date, lines: lines.slice(1) })
      } else open.get(column)?.lines.push(...lines)
    })
  }
  for (const column of [...open.keys()]) close(column)
  return found
}

/** Finds every dated menu on a page, whether it is laid out as a list, a table or a calendar. */
export function readPage(body: string, today: string): ListedMenu[] {
  // Strip these as text: a malformed page must not take its menu down with them.
  const page = parse(body.replace(/<!--[\s\S]*?-->|<(script|style|select)\b[\s\S]*?<\/\1>/gi, ' '))
  const found: Found[] = []
  for (const table of page.querySelectorAll('table')) {
    // Different dates side by side; a holiday row may repeat its own date in words.
    const calendar = table.querySelectorAll('tr').some(row =>
      new Set(row.querySelectorAll('td, th').map(cell => readDate(textLines(cell.innerHTML)[0] ?? '', today)).filter(Boolean)).size >= 2)
    if (!calendar || table.querySelector('table')) continue
    found.push(...readColumns(table, today))
    table.remove()
  }

  let day: { date: string; lines: string[] } | undefined
  const close = () => {
    const menu = day && toMenu(day.date, day.lines)
    if (menu) found.push(menu)
    day = undefined
  }
  for (const line of textLines(page.innerHTML)) {
    const date = readDate(line, today)
    if (date) {
      close()
      // The menu may start on the same line as its date.
      const after = line.replace(/^\S+(?: \p{L}+(?: 20\d\d)?)?/u, '').replace(/^[\s,:-]*(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)?[\s,:-]*/iu, '')
      day = { date, lines: after ? [after] : [] }
    } else if (day && day.lines.length < 14) day.lines.push(line)
  }
  close()
  return finish(found)
}
