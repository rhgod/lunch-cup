export type HorseId = 'gaziantep' | 'iuc' | 'kilis' | 'ktu' | 'munzur' | 'sinop' | 'trakya' | 'van'

export interface Horse {
  id: HorseId
  /** Saddle number, also the lane. */
  number: number
  name: string
  university: string
  menuUrl: string
  coat: string
  silk: string
}

export const horses: Horse[] = [
  { id: 'gaziantep', number: 1, name: 'Tantuni', university: 'Gaziantep', menuUrl: 'https://www.gaziantep.edu.tr/yemek/', coat: '#8a4b2a', silk: '#e03131' },
  { id: 'iuc', number: 2, name: 'Sade Gazoz', university: 'İstanbul Cerrahpaşa', menuUrl: 'https://sks.iuc.edu.tr/tr/yemeklistesi', coat: '#d9d4c7', silk: '#1c7ed6' },
  { id: 'kilis', number: 3, name: 'Tulumba', university: 'Kilis 7 Aralık', menuUrl: 'https://sks.kilis.edu.tr/tr/page/5088', coat: '#c98a3c', silk: '#ffffff' },
  { id: 'ktu', number: 4, name: 'Eksi Beşbin', university: 'KTÜ', menuUrl: 'https://sks.ktu.edu.tr/yemeklistesi', coat: '#3b2f2f', silk: '#38d9f5' },
  { id: 'munzur', number: 5, name: 'Salı Döneri', university: 'Munzur', menuUrl: 'https://sks.munzur.edu.tr/yemek-listesi', coat: '#6b3a24', silk: '#ffd43b' },
  { id: 'sinop', number: 6, name: 'Balık Şenliği', university: 'Sinop', menuUrl: 'https://sksdb.sinop.edu.tr/yemek-listesi/', coat: '#9aa0a6', silk: '#7048e8' },
  { id: 'trakya', number: 7, name: 'Hayrabolu', university: 'Trakya', menuUrl: 'https://www.trakya.edu.tr/yemeklistesi', coat: '#a5603a', silk: '#ff922b' },
  { id: 'van', number: 8, name: 'Keledoş', university: 'Van Yüzüncü Yıl', menuUrl: 'https://www.yyu.edu.tr/yemek-listesi', coat: '#1f1b1b', silk: '#f783ac' },
]

export const horseById = Object.fromEntries(horses.map(horse => [horse.id, horse])) as Record<HorseId, Horse>
