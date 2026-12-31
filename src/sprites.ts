// 18x13 pixel horse facing right, two gallop frames. b body, m mane, s silk, f face of the rider, n number cloth
const frames = [
  [
    '.........ff.......',
    '........sss.......',
    '.......ssss..m.b..',
    '.......ssss.mbbbb.',
    '......ss.s.mbbbbbb',
    '..mm.bnnnnbmbb..bb',
    '.mmmbbnnnnbbbb....',
    'mm.bbbbbbbbbbb....',
    'm..bbbbbbbbbb.....',
    '...bb.b....b.bb...',
    '..bb...b...b...bb.',
    '.bb.....b..bb...b.',
    '.m.......m..m.....',
  ],
  [
    '.........ff.......',
    '........sss.......',
    '.......ssss..m.b..',
    '.......ssss.mbbbb.',
    '......ss.s.mbbbbbb',
    '.....bnnnnbmbb..bb',
    'mmmmbbnnnnbbbb....',
    'mm.bbbbbbbbbbb....',
    '...bbbbbbbbbb.....',
    '....bbbb...bbb....',
    '.....bb.b..b.b....',
    '......b.b...bb....',
    '......m.m....m....',
  ],
]

export const horseWidth = 18
export const horseHeight = 13

export function drawHorse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  coat: string,
  silk: string,
  mirrored = false,
) {
  const colors: Record<string, string> = { b: coat, m: '#140d0a', s: silk, f: '#f1c27d', n: '#fdf8ea' }
  const rows = frames[frame % frames.length]
  for (let row = 0; row < rows.length; row++)
    for (let column = 0; column < horseWidth; column++) {
      const color = colors[rows[row][column]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(Math.round(x) + (mirrored ? horseWidth - 1 - column : column), Math.round(y) + row, 1, 1)
    }
}
