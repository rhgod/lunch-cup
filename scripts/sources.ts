import { parse, type HTMLElement } from 'node-html-parser'
import { horseById, type HorseId } from '../src/horses.ts'
import type { ListedDish } from './calories.ts'

export interface ListedMenu {
  date: string
  /** In course order: soup, main, side, last. */
  dishes: (ListedDish | null)[]
  postedTotal?: number
}

interface Source {
  url: (today: string) => string
  read: (body: string) => ListedMenu[]
}

const months = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık']
const weekdays = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi']

const tidy = (text: string) => text.replace(/[\s\u00a0]+/g, ' ').trim()

/** Reads "4 Ocak 2027 Pazartesi" or "4.01.2027". A weekday that does not fit means a typo in the list. */
export function readDate(text: string): string | undefined {
  const lower = tidy(text).toLocaleLowerCase('tr')
  const numeric = lower.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/)
  const written = lower.match(/^(\d{1,2}) (\p{L}+) (\d{4})(?: (\p{L}+))?/u)
  const [, day, month, year, weekday] = numeric
    ? [...numeric, undefined]
    : written ? [written[0], written[1], String(months.indexOf(written[2]) + 1), written[3], written[4]] : []
  if (!day || !Number(month)) return undefined
  const date = `${year}-${month!.padStart(2, '0')}-${day.padStart(2, '0')}`
  const parsed = new Date(`${date}T00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return undefined
  if (weekday && weekdays.includes(weekday) && weekdays[parsed.getUTCDay()] !== weekday) return undefined
  return date
}

const titleCase = (text: string) =>
  text.toLocaleLowerCase('tr').replace(/(^|[\s(/.-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toLocaleUpperCase('tr'))

/** Reads "Et Haşlama 290 Kcal / Adana Kebap (lavaş)": the first choice, without allergen numbers. */
export function readDish(text: string): ListedDish | null {
  const choice = tidy(text).split(' / ')[0]
  const kcal = choice.match(/(\d+)\s*kcal/i)
  const name = tidy(choice.replace(/\d+\s*kcal/i, '').replace(/\(\s*[\d,\s]*\)/g, ''))
  if (!/\p{L}{2}/u.test(name)) return null
  return kcal ? { name: titleCase(name), kcal: Number(kcal[1]) } : { name: titleCase(name) }
}

/** Puts a short menu into the right wells, e.g. only "Etli Pilav, Ayran". */
export function intoCourses(dishes: ListedDish[]): (ListedDish | null)[] {
  if (dishes.length >= 4) return dishes.slice(0, 4)
  const rest = [...dishes]
  const soup = rest.findIndex(dish => /çorba/i.test(dish.name))
  const first = soup >= 0 ? rest.splice(soup, 1)[0] : null
  const last = rest.length > 1 ? rest.pop()! : null
  return [first, rest[0] ?? null, rest[1] ?? null, last]
}

const closed = /tatil|yılbaşı|bayram|bilgi yok/

function menu(dateText: string, dishTexts: string[], total?: string): ListedMenu[] {
  const date = readDate(dateText)
  if (!date || closed.test(dishTexts.join(' ').toLocaleLowerCase('tr'))) return []
  if (dishTexts.some(text => readDate(text))) return []
  const dishes = dishTexts.map(readDish).filter(dish => dish !== null)
  if (dishes.length < 2) return []
  const postedTotal = Number(total?.match(/-?\d+/)?.[0])
  return [{ date, dishes: intoCourses(dishes), ...(postedTotal ? { postedTotal } : {}) }]
}

const cells = (row: HTMLElement) => row.querySelectorAll('td').map(cell => tidy(cell.text))
const rows = (body: string) => parse(body).querySelectorAll('tr').map(cells)
const lines = (element: HTMLElement) => element.structuredText.split('\n').map(tidy).filter(Boolean)

const link = (id: HorseId) => () => horseById[id].menuUrl

export const sources: Record<HorseId, Source> = {
  gaziantep: {
    url: link('gaziantep'),
    read: body => {
      const page = parse(body)
      const today = page.querySelector('.foc-main .btn')?.text ?? ''
      const [, , month, year] = tidy(today).match(/^(\d+) (\p{L}+) (\d{4})/u) ?? []
      return page.querySelectorAll('.foc-main, .foc-left').flatMap(card => {
        let date = tidy(card.querySelector('.btn, b')?.text ?? '')
        // Earlier days come without a year.
        if (!/\d{4}/.test(date)) date += ` ${/aralık/i.test(date) && month === 'Ocak' ? Number(year) - 1 : year}`
        return menu(date, card.querySelectorAll('small').map(dish => dish.text))
      })
    },
  },
  iuc: {
    // The address the menu page itself loads its list from.
    url: () => 'https://service-cms.iuc.edu.tr/api/webclient/f_getData?siteKey=C9C078A3C4214BBE91E6014335636C3B&EID=4E00590053005F006D004C00500035005500720059003100',
    read: body => {
      const lunches: { tarih: string; menu: string; kalori: string }[] = JSON.parse(JSON.parse(body).Data).ogle
      return lunches.flatMap(lunch => menu(lunch.tarih, lunch.menu.split('\n'), lunch.kalori))
    },
  },
  kilis: {
    url: link('kilis'),
    read: body => rows(body).flatMap(([date = '', main = '', side = '', soup = '', last = '']) => menu(date, [soup, main, side, last])),
  },
  ktu: {
    url: link('ktu'),
    read: body => rows(body).flatMap(([date = '', ...rest]) => menu(date, rest.slice(0, 4), rest[4])),
  },
  munzur: {
    url: link('munzur'),
    read: body => rows(body).flatMap(([date = '', ...dishes]) => menu(date, dishes)),
  },
  sinop: {
    url: link('sinop'),
    read: body => rows(body).flatMap(([date = '', , dishes = '', total]) => {
      // "BALIK ŞENLİĞİ ** İlçeler için "Mercimek Çorba, ..."": the menu is the quoted part.
      const listed = dishes.replaceAll('\\', '').match(/"(.+)"/)?.[1] ?? dishes
      return menu(date, listed.split(','), total)
    }),
  },
  trakya: {
    url: today => `https://www.trakya.edu.tr/YemekListesi/Index?month=${Number(today.slice(5, 7))}&year=${today.slice(0, 4)}&birimId=48357578`,
    read: body => parse(body).querySelectorAll('.men-item').flatMap(item => {
      const [date = '', ...rest] = lines(item)
      const total = rest.at(-1)?.match(/^\d+ Kal$/) ? rest.pop() : undefined
      return menu(date, rest, total)
    }),
  },
  van: {
    url: link('van'),
    read: body => parse(body).querySelectorAll('.card-food').flatMap(card =>
      menu(card.querySelector('.card-food-left span')?.text ?? '', card.querySelectorAll('li').map(dish => dish.text))),
  },
}
