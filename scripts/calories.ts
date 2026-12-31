import type { Dish, Menu } from '../src/menus.ts'

/** A dish as a university lists it, before missing calories are filled in. */
export interface ListedDish {
  name: string
  kcal?: number
}

const averageByCourse = [135, 320, 285, 140]

/** Same dish, same key: "Mercimek Çorbası" and "MERCİMEK ÇORBA" match. */
export const dishKey = (name: string) =>
  name
    .toLocaleLowerCase('tr')
    .replace(/\(.*?\)/g, ' ')
    .replaceAll('fasülye', 'fasulye')
    .replace(/(çorba|tatlı|pilav|kebab|salata)s?[ıi](?=\s|$)/g, '$1')
    .replaceAll('kebab', 'kebap')
    .replace(/[^\p{L}\s]/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

/** Calories by dish and course, learned from the universities that publish them. */
export class CalorieBook {
  private known = new Map<string, { course: number; values: number[] }>()

  learn(name: string, course: number, kcal: number) {
    const key = dishKey(name)
    const entry = this.known.get(key) ?? { course, values: [] }
    entry.values.push(kcal)
    this.known.set(key, entry)
  }

  estimate(name: string, course: number): number {
    const key = dishKey(name)
    const exact = this.known.get(key)
    if (exact) return Math.round(mean(exact.values))

    const words = new Set(key.split(' '))
    let best = 0
    let matches: number[] = []
    for (const [otherKey, other] of this.known) {
      if (other.course !== course) continue
      const otherWords = new Set(otherKey.split(' '))
      const score = words.intersection(otherWords).size / words.union(otherWords).size
      if (score < 0.3 || score < best) continue
      if (score > best) matches = []
      best = score
      matches.push(mean(other.values))
    }
    return Math.round(matches.length ? mean(matches) : averageByCourse[course])
  }

  /** Fills in missing calories. A posted daily total is shared out in the estimated proportions. */
  complete(dishes: (ListedDish | null)[], postedTotal?: number): Menu {
    const filled = dishes.map((dish, course): Dish | null =>
      dish && (dish.kcal ? { name: dish.name, kcal: dish.kcal } : { name: dish.name, kcal: this.estimate(dish.name, course), estimated: true }))
    const allEstimated = filled.every(dish => !dish || dish.estimated)
    if (allEstimated && postedTotal && postedTotal > 0) {
      const sum = filled.reduce((total, dish) => total + (dish?.kcal ?? 0), 0)
      for (const dish of filled) if (dish) dish.kcal = Math.round((dish.kcal * postedTotal) / sum)
    }
    return postedTotal === undefined ? { dishes: filled } : { dishes: filled, postedTotal }
  }
}
