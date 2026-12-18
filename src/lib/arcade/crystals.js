import { rect, label } from './pixels.js'

const cols = 9, rows = 12, star = 6
const forms = [
  ['XX', '.X'], ['X'], ['XX'], ['XXX'], ['X.X', 'XXX'],
  ['.X.', 'XXX', '.X.'], ['X..', 'XX.', '.XX'], ['XX', 'XX', 'X.'],
]
const gems = [
  null,
  ['#275b9c', '#18d3da', '#97ffff'],
  ['#99205e', '#fe488a', '#ffc0d4'],
  ['#7228a4', '#b574fe', '#efd5ff'],
  ['#ba423a', '#ff903c', '#ffe898'],
  ['#166d79', '#56e596', '#d4ffbc'],
  ['#bc5c1c', '#ffbf25', '#fffbd0'],
]
const width = cells => 1 + Math.max(...cells.map(([x]) => x))
const height = cells => 1 + Math.max(...cells.map(([, y]) => y))
const empty = () => Array(cols).fill(0)

function cluster(shape = forms[Math.floor(Math.random() * forms.length)], color = 1 + Math.floor(Math.random() * 5)) {
  const cells = []
  shape.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === 'X') cells.push([x, y, color])
  }))
  if (Math.random() < .32) cells[Math.floor(Math.random() * cells.length)][2] = star
  return cells
}

function rotate(cells, clockwise = true) {
  const edge = (clockwise ? height(cells) : width(cells)) - 1
  return cells.map(([x, y, c]) => clockwise ? [edge - y, x, c] : [y, edge - x, c])
}

function fits(board, cells, x, y) {
  return cells.every(([dx, dy]) => board[y + dy]?.[x + dx] === 0)
}

function floor(board, cells, x, y) {
  while (fits(board, cells, x, y + 1)) y++
  return y
}

// Prefer clean rows, then avoid trapping air under the next cluster.
function plan(board, cells) {
  let best = { rank: -Infinity, turns: 0, x: 0 }
  for (let turns = 0; turns < 4; turns++, cells = rotate(cells)) {
    for (let x = 0; x <= cols - width(cells); x++) {
      if (!fits(board, cells, x, 0)) continue
      const y = floor(board, cells, x, 0)
      const copy = board.map(row => row.slice())
      for (const [dx, dy, c] of cells) copy[y + dy][x + dx] = c
      let rank = 0, last = 0
      const left = copy.filter(row => !row.every(Boolean))
      rank += (rows - left.length) * 40
      for (let i = 0; i < cols; i++) {
        let h = 0
        for (const row of left) {
          if (h || row[i]) h++
          if (h && !row[i]) rank -= 14
        }
        rank -= h + (i ? Math.abs(h - last) : 0)
        last = h
      }
      if (rank > best.rank) best = { rank, turns, x }
    }
  }
  return best
}

function tile(ctx, x, y, type, t) {
  const [shade, face, edge] = gems[type]
  rect(ctx, x + 1, y, 4, 6, shade)
  rect(ctx, x, y + 1, 6, 4, shade)
  rect(ctx, x + 1, y + 1, 4, 3, face)
  rect(ctx, x + 1, y, 3, 1, edge)
  rect(ctx, x, y + 1, 1, 2, edge)
  rect(ctx, x + 1, y + 1, 1, 1, '#ffffff')
  rect(ctx, x + 3, y + 4, 1, 1, face)
  if (type === star) {
    const glow = t % .8 < .4 ? '#fffabc' : '#ffffff'
    rect(ctx, x + 1, y + 1, 4, 3, shade)
    rect(ctx, x, y + 2, 6, 1, glow)
    rect(ctx, x + 2, y, 1, 5, glow)
    rect(ctx, x + 3, y + 1, 1, 3, glow)
  }
}

function cavern(ctx, t) {
  const sky = ['#170e3a', '#24144d', '#30195b', '#442572', '#543188', '#7246ab', '#402475', '#211648']
  sky.forEach((c, i) => rect(ctx, 0, 10 * i, 160, 10, c))
  for (let i = 0; i < 32; i++) {
    const h = 3 + i * 7 % 11
    rect(ctx, i * 5, 0, 5, h, '#100e29')
    rect(ctx, i * 5, 73 - h, 5, h + 7, '#241440')
  }
  // Broad split facets, tapering to a single bright pixel at each tip.
  for (const right of [false, true]) {
    for (const [x, y, h, type] of [[5, 1, 29, 3], [13, 0, 12, 1], [35, 0, 15, 3], [45, 0, 23, 1],
      [2, 79, -27, 3], [11, 79, -20, 1], [19, 79, -10, 3], [35, 79, -16, 3], [43, 79, -25, 1]]) {
      const cx = right ? 160 - x : x, span = Math.abs(h), dir = Math.sign(h)
      const [shadow, face, gleam] = gems[type]
      for (let i = 0; i < span; i++) {
        const half = Math.ceil(Math.min(span / 5, (span - i) * .45))
        const left = cx - half + (right ? -1 : 1) * Math.floor(i / 7)
        const v = y + dir * i
        rect(ctx, left, v, half * 2, 1, shadow)
        rect(ctx, left, v, i > span * .65 ? half + 1 : half, 1, face)
        rect(ctx, left, v, i > span * .72 || i === 6 ? 2 : 1, 1, gleam)
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const h = 2 + i * 4 % 5
    rect(ctx, i * 5, 80 - h, 5, h, '#130e34')
    rect(ctx, i * 5, 80 - h, 4, 1, '#512a86')
  }
  for (let i = 0; i < 20; i++) {
    const x = (i * 19) % 47 + (i % 2 ? 112 : 1), y = 78 - (i * 23 + t * 6) % 75
    rect(ctx, x, y, 1, 1, '#bcd1fb')
    if ((t + i) % 3 < .4) {
      rect(ctx, x - 1, y, 3, 1, '#ffffcb')
      rect(ctx, x, y - 1, 1, 3, '#ffffcb')
    }
  }
  for (const [x, y, w, h] of [[7, 17, 36, 38], [117, 17, 36, 38], [50, 1, 60, 78]]) {
    rect(ctx, x, y + 2, w, h - 4, '#291455')
    rect(ctx, x + 1, y + 1, w - 2, h - 2, '#9564d6')
    rect(ctx, x + 3, y, w - 6, h, '#c99efe')
    rect(ctx, x + 2, y + 2, w - 4, h - 4, '#110e2a')
    for (const u of [x + 1, x + w - 4]) {
      rect(ctx, u, y + 1, 3, 2, '#ffbd54')
      rect(ctx, u, y + h - 3, 3, 2, '#ffbd54')
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = y % 2; x < cols; x += 2) rect(ctx, 53 + 6 * x, 4 + 6 * y, 6, 6, '#1c183d')
  }
}

export function createCrystals() {
  let board, cells, next, x, y, score, lines, time = 0
  let falling, contact, held, repeat, target, step, clearing, lost

  function spawn() {
    cells = next
    next = cluster()
    x = Math.floor((cols - width(cells)) / 2)
    y = falling = contact = held = repeat = 0
    target = null
    step = .24
    if (!fits(board, cells, x, y)) lost = 1.25
  }
  function reset() {
    board = Array.from({ length: rows }, empty)
    board[8] =  [0, 0, 0, 0, 0, 5, 0, 0, 0]
    board[9] =  [1, 0, 0, 3, 0, 2, 0, 0, 0]
    board[10] = [1, 3, 5, 2, 1, 2, 0, 0, 0]
    board[11] = [1, 3, 6, 5, 4, 2, 2, 0, 0]
    score = lines = lost = 0
    clearing = null
    next = cluster(forms[0], 1)
    spawn()
  }
  reset()

  function checkRows() {
    const full = board.flatMap((row, i) => row.every(Boolean) ? [i] : [])
    if (!full.length) return spawn()
    const marks = board.map(row => row.map(() => false))
    for (const j of full) {
      marks[j].fill(true)
      for (let i = 0; i < cols; i++) {
        if (board[j][i] !== star) continue
        for (const k of [j - 1, j + 1]) marks[k]?.fill(true, Math.max(0, i - 1), i + 2)
      }
    }
    lines += full.length
    const shattered = marks.reduce((n, row, j) => n + row.filter((marked, i) => marked && board[j][i]).length, 0)
    score += 100 * full.length ** 2 + 25 * (shattered - cols * full.length)
    clearing = { marks, age: 0 }
  }

  function lock() {
    for (const [dx, dy, c] of cells) board[y + dy][x + dx] = c
    score += 5
    checkRows()
  }

  function turn(clockwise) {
    const rotated = rotate(cells, clockwise)
    const top = Math.min(y, rows - height(rotated))
    for (const dx of [0, -1, 1, -2, 2]) {
      if (!fits(board, rotated, x + dx, top)) continue
      cells = rotated
      x += dx
      y = top
      break
    }
  }

  function update(dt, input, auto) {
    time += dt
    if (lost) {
      lost -= dt
      if (lost <= 0) reset()
      return
    }
    if (clearing) {
      clearing.age += dt
      if (clearing.age >= .31) {
        // All unsupported gems fall independently, allowing chain reactions.
        for (let i = 0; i < cols; i++) {
          let dest = rows - 1
          for (let j = rows - 1; j >= 0; j--) {
            if (!clearing.marks[j][i] && board[j][i]) board[dest--][i] = board[j][i]
          }
          while (dest >= 0) board[dest--][i] = 0
        }
        clearing = null
        checkRows()
      }
      return
    }
    if (auto) {
      if (!target) target = plan(board, cells)
      step -= dt
      if (step > 0) return
      if (target.turns) {
        turn(true)
        target.turns--
        step = .14
        return
      }
      const dx = Math.sign(target.x - x)
      if (dx && fits(board, cells, x + dx, y)) {
        x += dx
        step = .09
        return
      }
    } else {
      const pressed = input.pressed
      if (pressed.A || pressed.B || pressed.up) turn(!pressed.B)
      const tapped = pressed.left ? -1 : pressed.right ? 1 : 0
      const direction = tapped || (Math.abs(input.x) > .4 ? Math.sign(input.x) : 0)
      repeat -= dt
      if (direction && (tapped || direction !== held || repeat <= 0)) {
        if (fits(board, cells, x + direction, y)) x += direction
        repeat = tapped || direction !== held ? .18 : .065
      }
      held = direction
      if (pressed.X) {
        y = floor(board, cells, x, y)
        return lock()
      }
    }
    const interval = auto ? .048 : input.y > .4 ? .055 : Math.max(.18, .68 - lines * .018)
    if (!fits(board, cells, x, y + 1)) {
      contact += dt
      if (contact >= (auto ? .09 : .3)) lock()
    } else {
      contact = 0
      falling += dt
      if (falling >= interval || (!auto && input.pressed.down)) {
        y++
        falling = 0
      }
    }
  }

  function draw(ctx) {
    cavern(ctx, time)
    label(ctx, 'SCORE', 25, 22, '#ad9ade')
    label(ctx, String(score).padStart(6, '0').slice(-6), 25, 29, '#ffdc78')
    label(ctx, 'LINES', 25, 38, '#ad9ade')
    label(ctx, String(lines).padStart(3, '0'), 25, 45, '#80ffde')
    label(ctx, 'NEXT', 135, 22, '#cec1ff')
    for (const [i, j, c] of next) tile(ctx, 135 - width(next) * 3 + i * 6, 40 - height(next) * 3 + j * 6, c, time)
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const c = board[j][i]
        if (!c) continue
        const u = 53 + i * 6, v = 4 + j * 6
        if (clearing?.marks[j][i]) {
          const inset = Math.floor(clearing.age * 10)
          rect(ctx, u + inset, v + inset, 6 - inset * 2, 6 - inset * 2, inset ? gems[c][2] : '#fffedf')
        } else tile(ctx, u, v, c, time)
      }
    }
    if (lost) {
      rect(ctx, 56, 32, 48, 15, '#160d37')
      label(ctx, 'GAME OVER', 80, 37, '#ffd77c')
    } else if (!clearing) {
      const end = floor(board, cells, x, y)
      for (const [i, j, c] of cells) {
        const u = 53 + (x + i) * 6, v = 4 + (end + j) * 6
        rect(ctx, u + 1, v + 1, 4, 4, gems[c][0])
        rect(ctx, u + 2, v + 2, 2, 2, '#110e2a')
      }
      for (const [i, j, c] of cells) tile(ctx, 53 + (x + i) * 6, 4 + (y + j) * 6, c, time)
    }
  }
  return { update, draw, restart: reset }
}
