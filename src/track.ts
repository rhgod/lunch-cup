import { horseById } from './horses.ts'
import { courses } from './menus.ts'
import { positionAt, type Race } from './race.ts'
import { drawHorse, horseWidth } from './sprites.ts'

const width = 320
const lane = 15
const sky = 34
/** Length of the course in scene pixels; the screen shows a window onto it. */
const length = 1800
const gate = 40

/** Draws the race as a side-scrolling television picture that follows the leader. */
export function drawTrack(canvas: HTMLCanvasElement, race: Race, time: number, chosen: string | null, still: boolean) {
  const height = sky + race.runners.length * lane + 10
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
  const ctx = canvas.getContext('2d')!
  const positions = race.runners.map(runner => positionAt(runner, time))
  const leader = Math.max(0, ...positions)
  const camera = Math.min(Math.max(0, gate + leader * length - width * 0.7), gate + length + 60 - width)
  const x = (position: number) => Math.round(gate + position * length - camera)

  // Sky, stands and crowd
  ctx.fillStyle = '#7ec8f2'
  ctx.fillRect(0, 0, width, sky)
  ctx.fillStyle = '#44506b'
  ctx.fillRect(0, 10, width, 18)
  const crowd = ['#ffd31a', '#e3242b', '#fdf8ea', '#f1c27d', '#3b82f6']
  for (let i = 0; i < 240; i++) {
    const column = (((i * 37 - camera * 0.4) % 340) + 340) % 340 - 10
    const bounce = !still && Math.floor(time * 6 + i) % 5 === 0 ? 1 : 0
    ctx.fillStyle = crowd[i % crowd.length]
    ctx.fillRect(Math.round(column), 12 + (i % 4) * 4 - bounce, 2, 3)
  }
  ctx.fillStyle = '#fdf8ea'
  ctx.fillRect(0, 28, width, 2)
  for (let post = -(camera % 24); post < width; post += 24) ctx.fillRect(Math.round(post), 28, 2, 6)

  // Turf, striped so that speed is visible
  for (let stripe = Math.floor(camera / 40); stripe * 40 - camera < width; stripe++) {
    ctx.fillStyle = stripe % 2 ? '#2f8f3a' : '#37a045'
    ctx.fillRect(Math.round(stripe * 40 - camera), sky, 40, height - sky)
  }

  // The four courses of the tray are the four quarters of the track
  ctx.font = '600 9px Kanit, sans-serif'
  ctx.textBaseline = 'top'
  courses.forEach((course, quarter) => {
    const at = x(quarter / 4)
    ctx.fillStyle = 'rgba(253, 248, 234, 0.5)'
    ctx.fillRect(at, sky, 1, height - sky)
    ctx.fillStyle = '#fdf8ea'
    ctx.fillText(course, at + 4, height - 10)
  })
  const finish = x(1) + horseWidth
  for (let row = 0; row * 4 < height - sky; row++) {
    for (let column = 0; column < 2; column++) {
      ctx.fillStyle = (row + column) % 2 ? '#111' : '#fff'
      ctx.fillRect(finish + column * 4, sky + row * 4, 4, 4)
    }
  }

  race.runners.forEach((runner, index) => {
    const horse = horseById[runner.id]
    const top = sky + index * lane + 1
    const running = time > 0 && !still
    const frame = running ? Math.floor(time * 10 + index) % 2 : 0
    const at = x(positions[index])
    // Horses left behind the camera wait at the edge of the screen.
    const shown = Math.max(2, at)
    drawHorse(ctx, shown, top, frame, horse.coat, horse.silk, runner.backwards)
    ctx.fillStyle = '#fdf8ea'
    ctx.textAlign = 'right'
    if (shown > 20) ctx.fillText(String(horse.number), shown - 2, top + 3)
    ctx.textAlign = 'left'
    if (runner.id === chosen) {
      ctx.fillStyle = '#ffd31a'
      ctx.fillText(horse.name, shown + horseWidth + 3, top + 2)
      ctx.fillRect(shown, top + 13, horseWidth, 1)
    }
    if (runner.sleepy && positions[index] > 0.75 && positions[index] < 1) {
      ctx.fillStyle = '#fdf8ea'
      ctx.fillText('z', shown + horseWidth - 2, top - 3 + (Math.floor(time * 2) % 2))
    }
  })
}
