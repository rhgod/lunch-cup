// A horse id is the university's domain name.

/** The four wells of the tray, which are also the four quarters of the track. */
export const courses = ['Çorba', 'Ana yemek', 'Pilav', 'Son çeşit'] as const

export interface Dish {
  name: string
  kcal: number
  /** True when the university does not publish this dish's calories. */
  estimated?: true
}

export interface Menu {
  /** One entry per course; null is an empty well. */
  dishes: (Dish | null)[]
  /** The day's total exactly as posted, when the university posts one. */
  postedTotal?: number
}

export type RaceDay = Partial<Record<string, Menu>>
/** Keyed by date, YYYY-MM-DD. */
export type Menus = Record<string, RaceDay>

export const minimumField = 4

export const totalKcal = (menu: Menu) => menu.dishes.reduce((sum, dish) => sum + (dish?.kcal ?? 0), 0)
export const fieldSize = (day: RaceDay | undefined) => Object.keys(day ?? {}).length
