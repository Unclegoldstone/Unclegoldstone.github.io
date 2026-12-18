import { rect } from './pixels.js'

// The case is only painted at mount. The game redraws the glass at (8, 6).
export function drawTV(ctx) {
  const box = (x, y, w, h, color) => rect(ctx, x, y, w, h, color)
  const ink = '#101320'
  for (const side of [0, 1]) {
    ctx.save()
    if (side) { ctx.translate(176, 0); ctx.scale(-1, 1) }
    for (let i = 0; i < 6; i++) {
      const x = 24 - i * 2
      box(x, 95 + i, 13, 2, ink)
      box(x + 2, 95 + i, 8, 1, '#525767')
      box(x + 2, 95 + i, 3, 1, '#878993')
    }
    box(11, 100, 16, 2, ink)
    box(12, 100, 12, 1, '#686979')
    ctx.restore()
  }

  // Stepped surround, brushed silver edge and recessed inner rim.
  box(2, 0, 172, 97, ink)
  box(0, 2, 176, 93, ink)
  box(2, 1, 172, 93, '#6e7383')
  box(1, 3, 174, 90, '#a6adba')
  box(4, 1, 168, 1, '#d8d7d5')
  box(2, 3, 172, 91, '#434757')
  box(3, 2, 170, 2, '#727786')
  box(3, 3, 170, 89, '#333648')
  box(4, 4, 168, 85, '#15172a')
  box(6, 5, 164, 82, '#080d1e')
  box(7, 6, 162, 80, '#11192e')
  box(3, 89, 170, 6, '#424756')
  box(4, 89, 168, 1, '#5e6573')
  box(3, 95, 170, 1, '#272735')
  box(6, 87, 164, 1, '#666979')
  for (const side of [0, 1]) {
    for (let i = 0; i < 19; i++) {
      const x = 9 + 120 * side + i * 2
      box(x, 92, 1, 3, '#656875')
      box(x, 91, 1, 3, '#202335')
    }
  }
  box(55, 91, 6, 3, '#1b2431')
  box(56, 92, 4, 1, '#98fac0')
  box(116, 92, 5, 1, '#272a37')
}
