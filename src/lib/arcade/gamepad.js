import { rect } from './pixels.js'

// Positions are shared with the real buttons laid over the illustration.
export const parts = [
  { id: 'stick', x: 38, y: 31, r: 21, name: '左摇杆 · WASD 移动' },
  { id: 'dpad', x: 65, y: 57, r: 16, name: '十字方向键' },
  { id: 'prev', x: 72, y: 25, r: 10, name: '上一个游戏' },
  { id: 'pause', x: 87, y: 18, r: 10, name: '暂停' },
  { id: 'next', x: 102, y: 25, r: 10, name: '下一个游戏' },
  { id: 'right', x: 109, y: 58, r: 15, name: '右摇杆 · 按对应方向触发彩色键' },
  { id: 'A', x: 135, y: 50, r: 12, key: 'J', color: '#53d389', deep: '#148465', glyph: [14,17,17,31,17,17,17] },
  { id: 'B', x: 151, y: 34, r: 12, key: 'K', color: '#ff7164', deep: '#be3847', glyph: [30,17,17,30,17,17,30] },
  { id: 'X', x: 119, y: 34, r: 12, key: 'L', color: '#65bdff', deep: '#316bc1', glyph: [17,17,10,4,10,17,17] },
  { id: 'Y', x: 135, y: 18, r: 12, key: 'I', color: '#ffce4b', deep: '#d38223', glyph: [17,17,10,4,4,4,4] },
]
export const faces = parts.filter(p => p.key)
const ink = '#101528'
const white = {
  edge: ink, shadow: '#9095a4', bevel: '#cdd1da', face: '#f6f7fa',
  shine: '#ffffff', grip: '#e1e4eb', ring: '#ffffff', recess: '#b4b9c5',
}
const black = {
  edge: '#505660', shadow: '#090b10', bevel: '#14161c', face: '#24262b',
  shine: '#70757e', grip: '#30333a', ring: '#606570', recess: '#181b22',
}

function disk(ctx, x, y, r, color) {
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r + r / 2 - j * j))
    rect(ctx, x - w, y + j, 2 * w + 1, 1, color)
  }
}

// Scanline fill keeps the two handles stepped and symmetrical down to one pixel.
function shell(ctx, outline, color) {
  for (let y = 0; y < 96; y++) {
    const xs = []
    for (let i = 0; i < outline.length; i++) {
      const [x1, y1] = outline[i], [x2, y2] = outline[(i + 1) % outline.length]
      if ((y1 > y) !== (y2 > y)) xs.push(Math.round(x1 + (y - y1) * (x2 - x1) / (y2 - y1)))
    }
    xs.sort((a, b) => a - b)
    for (let i = 0; i < xs.length; i += 2) {
      rect(ctx, xs[i], y, xs[i + 1] - xs[i], 1, color)
      rect(ctx, 176 - xs[i + 1], y, xs[i + 1] - xs[i], 1, color)
    }
  }
}

export function makeGamepad(light) {
  const body = light ? white : black
  const canvas = document.createElement('canvas')
  canvas.width = 176
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  const box = (x, y, w, h, color) => rect(ctx, x, y, w, h, color)
  box(83, 0, 10, 12, ink)
  box(85, 0, 6, 9, '#596076')
  box(86, 0, 2, 7, '#989fae')
  for (let i = 0; i < 2; i++) box(84, 1 + i * 3, 8, 1, '#2c3449')
  shell(ctx, [[19,13],[22,6],[31,1],[53,1],[60,7],[60,14]], ink)
  shell(ctx, [[21,13],[24,7],[33,3],[52,3],[58,9],[58,14]], '#50546b')
  shell(ctx, [[26,7],[33,3],[52,3],[52,4],[33,5]], '#8994a4')
  shell(ctx, [[88,6],[55,5],[48,3],[32,3],[20,9],[12,21],[6,42],[0,74],[0,85],[5,92],[14,96],[23,96],[31,92],[47,73],[54,70],[61,74],[70,74],[76,71],[88,71]], body.edge)
  shell(ctx, [[88,8],[53,7],[48,5],[32,5],[21,11],[14,22],[8,43],[2,74],[2,84],[7,90],[15,94],[23,94],[30,90],[46,71],[54,68],[62,72],[70,72],[76,69],[88,69]], body.shadow)
  shell(ctx, [[88,8],[53,7],[48,5],[32,5],[21,11],[14,22],[8,43],[3,73],[4,82],[9,88],[18,91],[25,89],[42,65],[52,61],[61,69],[69,69],[76,65],[88,65]], body.bevel)
  shell(ctx, [[88,8],[52,7],[48,5],[32,5],[21,11],[14,22],[8,43],[4,72],[6,80],[13,86],[21,84],[38,58],[47,55],[55,52],[75,61],[88,61]], body.face)
  shell(ctx, [[88,8],[51,7],[47,5],[32,5],[21,11],[14,22],[8,43],[6,59],[12,36],[18,22],[23,14],[33,8],[50,8],[55,10],[88,10]], body.shine)
  shell(ctx, [[10,81],[14,81],[32,56],[36,58],[21,83],[14,85]], body.grip)
  for (const { id, x, y } of parts) {
    if (id === 'stick' || id === 'right' || id === 'dpad') {
      const r = id === 'stick' ? 17 : 14
      disk(ctx, x, y, r + 2, body.ring)
      disk(ctx, x, y - 1, r + 1, body.shadow)
      disk(ctx, x, y, r, id === 'dpad' ? body.recess : ink)
      if (id !== 'dpad') disk(ctx, x, y + 1, r - 2, '#272b41')
    }
  }
  // Inlaid G on the centre bridge.
  box(83, 44, 10, 12, body.edge)
  box(82, 46, 12, 8, body.edge)
  box(83, 43, 10, 12, '#363c52')
  box(82, 45, 12, 8, '#363c52')
  box(85, 46, 6, 1, '#bde886')
  box(85, 47, 2, 5, '#bde886')
  box(85, 52, 6, 1, '#bde886')
  box(89, 49, 2, 3, '#bde886')
  box(88, 49, 3, 1, '#bde886')
  return canvas
}

function thumb(ctx, x, y, r) {
  disk(ctx, x, y + 1, r + 1, '#080c19')
  disk(ctx, x, y, r, '#38405b')
  disk(ctx, x, y - 2, r, '#8b94a1')
  disk(ctx, x, y - 1, r, '#4a5268')
  disk(ctx, x, y - 1, r - 2, '#181e32')
  disk(ctx, x, y, r - 3, '#2e354a')
  for (let i = -1; i <= 1; i++) rect(ctx, x + i * 3, y - 1, 1, 1, '#626b80')
}

function cross(ctx, x, y, dx, dy) {
  for (const [offset, size, color] of [[1, 5, ink], [-1, 4, '#6d7285'], [0, 4, '#31364a']]) {
    rect(ctx, x - 12, y - size + offset, 25, size * 2 + 1, color)
    rect(ctx, x - size, y - 12 + offset, size * 2 + 1, 25, color)
  }
  for (const [ax, ay] of [[0,1],[0,-1],[1,0],[-1,0]]) {
    const on = ax * dx + ay * dy > .25
    rect(ctx, x + ax * 9 - 1, y + ay * 9 - 1, 3, 3, on ? '#c9ff88' : '#737d91')
  }
}

function key(ctx, { x, y, color, deep, glyph }, down) {
  disk(ctx, x, y + 1, 10, '#a4a4af')
  disk(ctx, x, y, 10, ink)
  disk(ctx, x, y, 8, deep)
  const cy = y + (down ? 1 : -2)
  disk(ctx, x, cy, 7, down ? '#ffffdb' : color)
  rect(ctx, x - 3, cy - 6, 6, 1, '#ffffffa6')
  glyph.forEach((row, j) => {
    for (let i = 0; i < 5; i++) {
      if (row & (16 >> i)) rect(ctx, x + i - 2, cy + j - 3, 1, 1, ink)
    }
  })
}

export function drawPad(ctx, base, input, paused) {
  ctx.clearRect(0, 0, 176, 96)
  ctx.drawImage(base, 0, 0)
  for (const part of parts) {
    const { id, x, y } = part
    if (id === 'stick') thumb(ctx, x + input.x * 6, y + input.y * 6, 12)
    else if (id === 'right') thumb(ctx, x + (input.B - input.X) * 4, y + (input.A - input.Y) * 4, 10)
    else if (id === 'dpad') cross(ctx, x, y, input.x, input.y)
    else if (part.key) key(ctx, part, input[id])
    else {
      const main = id === 'pause'
      disk(ctx, x, y, main ? 8 : 6, '#9599a1')
      disk(ctx, x, y - 1, main ? 8 : 6, ink)
      disk(ctx, x, y - 2, main ? 6 : 4, '#41485a')
      if (main && !paused) {
        for (const dx of [-3, 1]) rect(ctx, x + dx, y - 5, 2, 7, '#e5f3d5')
      } else {
        const sign = id === 'prev' ? -1 : 1
        for (let i = 0; i < 4; i++) rect(ctx, x + sign * (i - 1), y - 5 + i, 1, 7 - 2 * i, main ? '#c7ff82' : '#fffbe3')
      }
    }
  }
}
