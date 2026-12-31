import { horseById } from './horses.ts'
import { courses, totalKcal } from './menus.ts'
import { orderAt, positionAt, randomFrom, type Race, type Runner } from './race.ts'

export interface Line {
  time: number
  text: string
}

const name = (runner: Runner) => horseById[runner.id].name
const dish = (runner: Runner, course: number) => runner.menu.dishes[course]?.name

/** The whole call of a race, written in advance so that everyone hears the same one. */
export function commentaryFor(race: Race): Line[] {
  const random = randomFrom(`spiker ${race.date}`)
  const pick = (lines: string[]) => lines[Math.floor(random() * lines.length)]
  const lines: Line[] = [{ time: 0, text: `Ve yarış başladı! ${race.runners.length} at, ${race.runners.length} tepsi.` }]
  for (const runner of race.runners.filter(runner => runner.backwards))
    lines.push({ time: 4, text: `${name(runner)} geri geri çıktı! Sitesinde bugün de ${runner.menu.postedTotal} kalori yazıyor.` })

  let leader = ''
  let quarter = 0
  for (let time = 9; time < race.ranking[0].finishTime - 3; time += 7) {
    const order = orderAt(race, time)
    const first = order[0]
    const course = Math.min(3, Math.floor(positionAt(first, time) * 4))
    const food = dish(first, course)
    let text: string
    if (course > quarter) {
      quarter = course
      text = food ? `${courses[course]} bölümü! ${name(first)} önde, tepside ${food} var.` : `${courses[course]} bölümü! ${name(first)} önde, ama o göz boş.`
    } else if (first.id !== leader) {
      text = food
        ? pick([`${name(first)} ${food} ile atağa kalktı!`, `Yeni lider ${name(first)}! ${food} işe yaradı.`])
        : `Yeni lider ${name(first)}!`
    } else {
      const last = order.at(-1)!
      const sleepy = order.find(runner => runner.sleepy && positionAt(runner, time) > 0.75)
      text = sleepy
        ? `${name(sleepy)} ağırlaştı. ${totalKcal(sleepy.menu)} kalorilik menü uyku yapıyor.`
        : pick([
            `${name(first)} farkı koruyor, hemen arkasında ${name(order[1])}.`,
            `${name(last)} en arkada, acelesi yok.`,
            `${name(order[2])} üçüncü sırada fırsat kolluyor.`,
          ])
    }
    leader = first.id
    lines.push({ time, text })
  }

  const [winner, second] = race.ranking
  const margin = second.finishTime - winner.finishTime
  lines.push({ time: winner.finishTime, text: margin < 0.6 ? `Burun farkı! ${name(winner)} kazandı!` : `${name(winner)} kazandı! İkinci ${name(second)}.` })
  lines.push({ time: race.duration, text: 'Bütün tepsiler yerine ulaştı. Afiyet olsun.' })
  return lines.sort((a, b) => a.time - b.time)
}
