import { horses, type Horse } from '../src/horses.ts'
import { intoCourses, readDate, readDish, readPage, type ListedMenu } from './read.ts'

/** Where to fetch a university's list and how to read it. */
export interface Source {
  url: string
  read: (body: string) => ListedMenu[]
}

// İÜ-Cerrahpaşa's page is drawn from this; the HTML itself holds no menu.
const cerrahpasa = 'https://service-cms.iuc.edu.tr/api/webclient/f_getData?siteKey=C9C078A3C4214BBE91E6014335636C3B&EID=4E00590053005F006D004C00500035005500720059003100'

export function readCerrahpasa(body: string, today: string): ListedMenu[] {
  const lunches: { tarih: string; menu: string; kalori: string }[] = JSON.parse(JSON.parse(body).Data).ogle
  return lunches.flatMap(({ tarih, menu, kalori }) => {
    const date = readDate(tarih, today)
    const dishes = menu.split('\n').map(readDish).filter(dish => dish !== null)
    const postedTotal = Number(kalori)
    return date && dishes.length >= 2 ? [{ date, dishes: intoCourses(dishes), ...(postedTotal ? { postedTotal } : {}) }] : []
  })
}

export function sourceFor(horse: Horse, today: string): Source {
  if (horse.id === 'iuc') return { url: cerrahpasa, read: body => readCerrahpasa(body, today) }
  // Trakya serves one month per address.
  const url = horse.id === 'trakya'
    ? `https://www.trakya.edu.tr/YemekListesi/Index?month=${Number(today.slice(5, 7))}&year=${today.slice(0, 4)}&birimId=48357578`
    : horse.menuUrl
  return { url, read: body => readPage(body, today) }
}

export const sourcesFor = (today: string) => horses.map(horse => ({ id: horse.id, ...sourceFor(horse, today) }))
