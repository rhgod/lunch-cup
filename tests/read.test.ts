import { expect, test } from 'vitest'
import { readDate, readDish, readPage } from '../scripts/read.ts'

const today = '2027-01-04'
const names = (menu: ReturnType<typeof readPage>[number]) => menu.dishes.map(dish => dish?.name ?? null)

test('reads dates in the forms universities use, and rejects typos', () => {
  expect(readDate('4 Ocak 2027 Pazartesi', today)).toBe('2027-01-04')
  expect(readDate('04-01-2027', today)).toBe('2027-01-04')
  expect(readDate('31 Aralık', today)).toBe('2026-12-31')
  expect(readDate('5 Aralık 2026 Salı', today)).toBeUndefined()
})

test('reads a dish with its calories and first choice', () => {
  expect(readDish('ET HAŞLAMA 290 Kcal (1,4) / Adana Kebap')).toEqual({ name: 'Et Haşlama', kcal: 290 })
})

test('reads a table with one day per row and puts the soup first', () => {
  const page = '<table><tr><td>4 Ocak 2027 Pazartesi</td><td>TAVUK SOTE</td><td>PİLAV</td><td>MERCİMEK ÇORBA</td><td>CACIK</td></tr></table>'
  expect(names(readPage(page, today)[0])).toEqual(['Mercimek Çorba', 'Tavuk Sote', 'Pilav', 'Cacık'])
})

test('reads a calendar by its columns', () => {
  const page = `<table><tr><td>4.01.2027</td><td>5.01.2027</td></tr>
    <tr><td>Ezogelin Çorba</td><td>Yayla Çorba</td></tr><tr><td>Orman Kebap</td><td>Tavuk Sote</td></tr></table>`
  expect(readPage(page, today).map(menu => [menu.date, names(menu)[0]])).toEqual([['2027-01-04', 'Ezogelin Çorba'], ['2027-01-05', 'Yayla Çorba']])
})

test('keeps a day total and leaves page furniture out of the last day', () => {
  const card = (date: string, extra = '') =>
    `<div><h4>${date}</h4>Yayla Çorba<br>Et Sote<br>Bulgur Pilavı<br>Ayran<br><small>798 Kal</small></div>${extra}`
  const [, last] = readPage(card('04.01.2027') + card('05.01.2027', '<div>Balkan Sitesi Edirne</div>'), today)
  expect(names(last)).toEqual(['Yayla Çorba', 'Et Sote', 'Bulgur Pilavı', 'Ayran'])
  expect(last.postedTotal).toBe(798)
})

test('is not fooled into columns by a holiday row that repeats its date', () => {
  const row = (date: string) => `<tr><td>${date}</td><td>Yayla Çorba</td><td>Et Sote</td><td>Pilav</td><td>Ayran</td><td>-5000</td></tr>`
  const page = `<table>${row('31.12.2026')}<tr><td>1.01.2027</td><td>1 Ocak</td><td>Yılbaşı</td><td>Tatil</td></tr>${row('4.01.2027')}</table>`
  expect(readPage(page, today).map(menu => [menu.date, menu.postedTotal])).toEqual([['2026-12-31', -5000], ['2027-01-04', -5000]])
})
