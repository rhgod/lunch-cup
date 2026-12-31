import '@fontsource/kanit/400.css'
import '@fontsource/kanit/600.css'
import '@fontsource/kanit/800-italic.css'
import './style.css'
import menuData from './menus.json'
import { commentaryFor, type Line } from './commentary.ts'
import { horseById } from './horses.ts'
import { courses, totalKcal, type Menus } from './menus.ts'
import { orderAt, runRace, type Race } from './race.ts'
import { istanbulNow, nextRaceDay, pastRaces, programmeFor, raceMinutes } from './schedule.ts'
import { standings } from './season.ts'
import { drawTrack } from './track.ts'

const menus = menuData as Menus
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const el = (tag: string, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className })
const longDate = (date: string) =>
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00Z`))
const still = matchMedia('(prefers-reduced-motion: reduce)')

const storageKey = 'lunch-cup-horse'
let chosen: string | null = null
try {
  chosen = localStorage.getItem(storageKey)
} catch {
  // Private windows may refuse storage; the choice then lasts for this visit.
}

interface Show {
  race: Race
  lines: Line[]
  rerun: boolean
}

let show: Show | undefined
let showKey = ''
/** Set while the viewer watches a finished race again. */
let replay: (Show & { from: number }) | null = null
let phase: 'before' | 'live' | 'after' = 'before'
let painted = ''

function showOf(date: string, rerun: boolean): Show {
  const race = runRace(date, menus[date]!)
  return { race, lines: commentaryFor(race), rerun }
}

/** A replay must not give away a race that has not started, so before 12.30 it shows the last one. */
function replayable(): Show | undefined {
  if (phase !== 'before') return show
  const last = pastRaces(menus, istanbulNow()).at(-1)
  return last ? showOf(last, false) : undefined
}

function load() {
  const now = istanbulNow()
  const programme = programmeFor(menus, now)
  const key = programme ? `${now.date} ${programme.date}` : now.date
  if (key === showKey) return
  showKey = key
  replay = null
  painted = ''
  if (!programme) {
    show = undefined
  } else {
    show = showOf(programme.date, programme.rerun)
  }
  paddock()
  season()
}

/** Seconds into the live race; negative before 12.30. */
const liveTime = () => (istanbulNow().minutes - raceMinutes) * 60

function countdown(seconds: number) {
  const s = Math.ceil(seconds)
  const hours = Math.floor(s / 3600)
  const rest = [Math.floor(s / 60) % 60, s % 60].map(part => String(part).padStart(2, '0')).join(':')
  return hours ? `${hours}:${rest}` : rest
}

function paddock() {
  const list = $('paddock')
  list.replaceChildren()
  if (!show) return
  for (const runner of show.race.runners) {
    const horse = horseById[runner.id]
    const item = el('li')
    const pick = el('button', '', 'pick') as HTMLButtonElement
    pick.type = 'button'
    pick.dataset.id = horse.id
    pick.setAttribute('aria-pressed', String(horse.id === chosen))
    const badge = el('span', String(horse.number), 'badge')
    badge.style.background = horse.silk
    const title = el('span', '', 'who')
    title.append(el('strong', horse.name), el('span', horse.university))
    pick.append(badge, title, el('span', `${totalKcal(runner.menu)} kcal`, 'kcal'))
    pick.addEventListener('click', () => choose(horse.id))

    const tray = el('dl', '', 'tray')
    runner.menu.dishes.forEach((dish, course) => {
      const well = el('div')
      well.append(el('dt', courses[course]), el('dd', dish ? dish.name : 'Boş'))
      if (dish) well.append(el('dd', `${dish.kcal} kcal${dish.estimated ? ', tahmini' : ''}`, 'small'))
      tray.append(well)
    })
    const source = el('a', 'Menünün kaynağı') as HTMLAnchorElement
    source.href = horse.menuUrl
    item.append(pick, tray, source)
    if (runner.backwards) item.append(el('p', `Toplam sütununda ${runner.menu.postedTotal} yazıyor, geri geri koşacak.`, 'note'))
    list.append(item)
  }
}

function choose(id: string) {
  chosen = chosen === id ? null : id
  try {
    if (chosen) localStorage.setItem(storageKey, chosen)
    else localStorage.removeItem(storageKey)
  } catch {
    // As above.
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('.pick'))
    button.setAttribute('aria-pressed', String(button.dataset.id === chosen))
  painted = ''
}

function season() {
  const rows = standings(menus, istanbulNow()).filter(row => horseById[row.id])
  $('season').hidden = !rows.length
  $('season-empty').textContent = rows.length ? '' : 'Sezon 4 Ocak Pazartesi 12.30’daki ilk yarışla başlıyor.'
  $('season').querySelector('tbody')!.replaceChildren(...rows.map(row => {
    const line = el('tr')
    const who = el('th', `${horseById[row.id].name}, ${horseById[row.id].university}`)
    who.setAttribute('scope', 'row')
    line.append(who, el('td', String(row.races)), el('td', String(row.wins)), el('td', String(row.points)))
    return line
  }))
}

function order(race: Race, time: number, finished: boolean) {
  const runners = time <= 0 ? [] : orderAt(race, time)
  const key = `${finished} ${chosen} ${runners.map(runner => runner.id).join()}`
  if (key === painted) return
  painted = key
  $('order-section').hidden = !runners.length
  $('order-title').textContent = finished ? `Sonuç, ${longDate(race.date)}` : 'Anlık sıralama'
  // During the race only the front of the field and your horse fit on a phone.
  $('order').replaceChildren(...runners.flatMap((runner, place) => {
    if (!finished && place >= 5 && runner.id !== chosen) return []
    const horse = horseById[runner.id]
    const item = el('li', '', runner.id === chosen ? 'mine' : '') as HTMLLIElement
    item.value = place + 1
    item.append(el('strong', horse.name), el('span', horse.university))
    if (finished) item.append(el('span', `${runner.finishTime.toFixed(1).replace('.', ',')} sn`, 'kcal'))
    return [item]
  }))
}

const resultTime = (race: Race) => race.duration + 1

function frame() {
  load()
  const canvas = $<HTMLCanvasElement>('track')
  if (!show) {
    $('call').textContent = 'Henüz yayımlanmış menü yok. İlk yarış için biraz bekleyin.'
    return
  }
  const live = liveTime()
  phase = live < 0 ? 'before' : live < show.race.duration + 5 ? 'live' : 'after'

  if (replay && (phase === 'live' || (performance.now() - replay.from) / 1000 > replay.race.duration + 4)) replay = null
  const replaying = replay !== null
  const { race, lines, rerun } = replay ?? show
  const time = replay ? (performance.now() - replay.from) / 1000
    : phase === 'before' ? 0 : phase === 'live' ? live : resultTime(race)

  drawTrack(canvas, race, time, chosen, still.matches)
  canvas.setAttribute('aria-label', `${race.runners.length} atlı yarış, ${longDate(race.date)}`)

  const bug = replaying ? 'Tekrar' : rerun ? 'Nostalji Koşusu' : phase === 'live' ? 'Canlı' : phase === 'before' ? 'Padok' : 'Sonuç'
  $('bug').textContent = bug
  $('bug').classList.toggle('on-air', bug === 'Canlı')
  $('clock').textContent = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).format()

  const spoken = lines.findLast(line => line.time <= time)
  const call = phase === 'before' && !replaying
    ? `${rerun ? 'Bugün yemekhane kapalı. 12.30’da eski bir yarış var: ' : 'Bugünün koşusu: '}${longDate(race.date)} menüleri, ${race.runners.length} at.`
    : spoken?.text ?? ''
  if ($('call').textContent !== call) $('call').textContent = call

  const upcoming = nextRaceDay(menus, istanbulNow().date)
  $('next').textContent = phase === 'before'
    ? `Başlamaya ${countdown(-live)}`
    : phase === 'live' ? 'Yarış şu an koşuluyor.'
    : upcoming ? `Sıradaki menülü koşu: ${longDate(upcoming)}, 12.30.` : 'Sıradaki koşu yarın 12.30’da.'
  $<HTMLButtonElement>('replay').hidden = phase === 'live' || replaying || (phase === 'before' && !pastRaces(menus, istanbulNow()).length)
  $('replay').textContent = phase === 'before' ? 'Son yarışı izle' : 'Tekrar izle'
  $('skip').hidden = !replaying

  // A rehearsal before 12.30 must not give the result away.
  if (phase === 'before' && !replaying) order(race, 0, false)
  else order(race, time, time >= race.duration)
}

$('replay').addEventListener('click', () => {
  const again = replayable()
  replay = again ? { ...again, from: performance.now() } : null
  painted = ''
})
$('skip').addEventListener('click', () => (replay = null))

function loop() {
  frame()
  requestAnimationFrame(loop)
}
document.fonts.ready.finally(loop)
