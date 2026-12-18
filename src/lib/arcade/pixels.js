// Logical pixels are kept whole, including moving sprites on fractional paths.
export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

export function sprite(ctx, rows, palette, x, y, flip = false) {
  const left = Math.round(x), top = Math.round(y)
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '.') continue
      ctx.fillStyle = palette[row[i]]
      ctx.fillRect(left + (flip ? row.length - i - 1 : i), top + j, 1, 1)
    }
  })
}

// Three-bit rows for the 3 x 5 display font.
const glyphs = {
  0: [7,5,5,5,7], 1: [2,6,2,2,7], 2: [7,1,7,4,7], 3: [7,1,7,1,7], 4: [5,5,7,1,1],
  5: [7,4,7,1,7], 6: [7,4,7,5,7], 7: [7,1,1,2,2], 8: [7,5,7,5,7], 9: [7,5,7,1,7],
  A: [2,5,7,5,5], B: [6,5,6,5,6], C: [7,4,4,4,7], D: [6,5,5,5,6], E: [7,4,6,4,7],
  F: [7,4,6,4,4], G: [7,4,5,5,7], H: [5,5,7,5,5], I: [7,2,2,2,7], J: [1,1,1,5,7],
  K: [5,5,6,5,5], L: [4,4,4,4,7], M: [5,7,7,5,5], N: [5,7,7,7,5], O: [7,5,5,5,7],
  P: [7,5,7,4,4], Q: [7,5,5,7,1], R: [6,5,6,5,5], S: [7,4,7,1,7], T: [7,2,2,2,2],
  U: [5,5,5,5,7], V: [5,5,5,5,2], W: [5,5,7,7,5], X: [5,5,2,5,5], Y: [5,5,2,2,2],
  Z: [7,1,2,4,7],
}
export function label(ctx, text, cx, y, color, scale = 1) {
  const left = Math.round(cx - (text.length * 4 - 1) * scale / 2)
  ctx.fillStyle = color
  for (let i = 0; i < text.length; i++) {
    glyphs[text[i]]?.forEach((row, j) => {
      for (let bit = 0; bit < 3; bit++) {
        if (row & (4 >> bit)) ctx.fillRect(left + (4 * i + bit) * scale, y + j * scale, scale, scale)
      }
    })
  }
}
