import { label, rect, sprite } from './pixels.js'

const cols = 17, cells = cols * 8
const directions = { right: 1, down: cols, left: -1, up: -cols }
const offsets = Object.values(directions)
// Spread the demo's apples across the orchard. Live play uses random free tiles.
const demoFruit = [100, 108, 19, 43, 30, 115, 104, 52, 23]
const px = cell => 12 + cell % cols * 8
const py = cell => 12 + Math.floor(cell / cols) * 8
const palette = {
  '#': '#122332', l: '#f1ff83', g: '#abf338', s: '#52bc36', b: '#25874d',
  w: '#fffce3', y: '#ffdf4d', r: '#ff3448', p: '#ff9483', d: '#bf174c',
}
const apple = [
  '....#gg#.', '...##s#..', '.##r#rr#.', '#rpwrrrr#', '#rwrrrrr#',
  '#rrrrrrd#', '#drrrrrd#', '.#ddddd#.', '..##.##..',
]
const head = [
  '..######..', '.#llwww#..', '#lgww##w#.', '#lggw##w#.', '#lgggwwgg#',
  '#sgrggggg#', '#sggwwwg#.', '#sgww##w#.', '.#sgw##w#.', '..######..',
]
const faces = [head]
for (let n = 1; n < 4; n++) {
  faces.push(head.map((_, x) => faces[n - 1].map(row => row[x]).reverse().join('')))
}

function garden(ctx, score, best, gear) {
  rect(ctx, 0, 0, 160, 80, '#11362f')
  // Clusters of leaves, flowers and wooden rails frame the playable tiles.
  for (let side = 0; side < 2; side++) {
    const edge = side ? 151 : 0
    for (let i = 0; i < 10; i++) {
      const x = edge + (i + side) % 2 * 2, y = i * 8
      rect(ctx, x, y + 1, 7, 6, '#156049')
      rect(ctx, x + 1, y, 5, 5, '#288347')
      rect(ctx, x, y + 2, 4, 4, '#339948')
      rect(ctx, x + 5, y + 4, 2, 2, '#399e43')
      rect(ctx, x + 1, y + 1, 3, 2, '#7ec541')
      if ((i + side) % 3 === 0) {
        const petal = i % 2 ? '#ffa4c8' : '#fff5bb'
        rect(ctx, x + 1, y + 3, 5, 1, petal)
        rect(ctx, x + 3, y + 1, 1, 5, petal)
        rect(ctx, x + 3, y + 3, 1, 1, '#ff9514')
      }
    }
  }
  rect(ctx, 9, 0, 142, 80, '#142331')
  rect(ctx, 10, 10, 140, 68, '#ad6436')
  rect(ctx, 10, 10, 140, 1, '#ffe188')
  rect(ctx, 10, 77, 140, 1, '#ffd06b')
  for (let x = 10; x < 150; x += 10) {
    rect(ctx, x, 10, 1, 68, '#7e4135')
  }
  for (let i = 0; i < cells; i++) {
    const x = px(i), y = py(i)
    rect(ctx, x, y, 8, 8, i % 2 ? '#196055' : '#19594f')
    if (i % 11 === 6) {
      rect(ctx, x + 2, y + 4, 1, 2, '#2a7960')
      rect(ctx, x + 4, y + 3, 1, 2, '#2a7960')
    }
  }
  sprite(ctx, apple, palette, 12, 0)
  label(ctx, 'SCORE', 34, 3, '#ffae91')
  label(ctx, String(score).padStart(5, '0'), 57, 3, '#fffbd6')
  label(ctx, 'TOP', 103, 3, '#ffdb69')
  label(ctx, String(best).padStart(5, '0'), 122, 3, '#fffbd6')
  sprite(ctx, ['y..y..y', 'yy.y.yy', 'yylwlyy', '.yyyyy.', '.yrrry.'], palette, 138, 3)
  for (let i = 0; i < 3; i++) {
    const color = i < gear ? ['#74e8ee', '#b6f54b', '#ffc144'][gear - 1] : '#425769'
    for (let j = -2; j <= 2; j++) rect(ctx, 76 + 5 * i - Math.abs(j), 5 + j, 2, 1, color)
  }
}

function drawSnake(ctx, body, dir, t, crashed) {
  const dark = crashed ? '#ab3547' : '#308f42'
  const lime = crashed ? '#ffb17a' : '#a1ef37'
  for (const cell of body) {
    rect(ctx, px(cell), py(cell) + 1, 8, 6, '#153735')
    rect(ctx, px(cell) + 1, py(cell), 6, 8, '#153735')
  }
  for (let i = body.length - 1; i > 0; i--) {
    const x = px(body[i]), y = py(body[i])
    const dx = Math.sign(px(body[i - 1]) - x), dy = Math.sign(py(body[i - 1]) - y)
    rect(ctx, x + 1, y + 1, 6, 6, dark)
    rect(ctx, x + 1 + 4 * dx, y + 1 + 4 * dy, 6, 6, dark)
    rect(ctx, x + 1 + 4 * dx, y + 1 + 4 * dy, 5, 5, lime)
    rect(ctx, x + 1, y + 1, 5, 5, lime)
    rect(ctx, x + 2, y + 1, 3, 1, '#f1ff83')
    if (i % 2) rect(ctx, x + 3, y + 3, 2, 2, '#64c72a')
  }
  const x = px(body[0]), y = py(body[0])
  if (Math.sin(t * 12) > .2) {
    const dx = Math.abs(dir) === 1 ? dir : 0, dy = Math.sign(Math.trunc(dir / cols))
    rect(ctx, x + 3 + dx * 5, y + 3 + dy * 5, 2, 2, '#ff5377')
  }
  sprite(ctx, faces[offsets.indexOf(dir)], palette, x - 1, y - 1)
}

function adjacent(cell, step) {
  if (step === -1 && cell % cols === 0 || step === 1 && cell % cols === cols - 1) return -1
  const next = cell + step
  return next >= 0 && next < cells ? next : -1
}

// Search only at grid crossings. A vacated tail is safe to enter on this turn.
function autoTurn(body, fruit) {
  const seen = new Set(body.slice(0, -1))
  const queue = [{ cell: body[0] }]
  for (const { cell, first } of queue) {
    for (const step of offsets) {
      const next = adjacent(cell, step)
      if (next < 0 || seen.has(next)) continue
      if (next === fruit) return first || step
      seen.add(next)
      queue.push({ cell: next, first: first || step })
    }
  }
  return queue.find(node => node.cell === body[body.length - 1])?.first || queue[1]?.first
}

export function createSnake() {
  let body, fruit, dir, progress, score, crash, lastAxis, gear, gearUntil, eaten
  let time = 0, best = 0
  const turns = []

  function restart() {
    body = [59, 58, 57, 56, 73, 90, 89, 88, 71]
    dir = 1
    fruit = 47
    progress = score = crash = lastAxis = gearUntil = 0
    gear = 2
    eaten = -1
    turns.length = 0
  }
  restart()

  function steer(input) {
    const pressed = input.pressed || {}
    const axis = Math.abs(input.x) > Math.abs(input.y) ? Math.sign(input.x) : Math.sign(input.y) * cols
    if (pressed.X) {
      body.reverse()
      dir = body[0] - body[1]
      turns.length = 0
    }
    const step = directions[Object.keys(directions).find(key => pressed[key])] || (axis !== lastAxis && axis)
    const previous = turns[turns.length - 1] || dir
    if (step && turns.length < 2 && Math.abs(step) !== Math.abs(previous)) turns.push(step)
    lastAxis = axis
  }

  function update(dt, input, auto) {
    time += dt
    if (crash) {
      if (time >= crash) restart()
      return
    }
    if (!auto) steer(input)
    if (!auto && (input.pressed?.A || input.pressed?.B)) {
      gear = input.pressed.A ? 3 : 1
      gearUntil = time + .4
    }
    if (auto) gear = 2
    else if (input.A || input.B) gear = input.A ? 3 : 1
    else if (time >= gearUntil) gear = 2
    progress += dt * Math.min(9, 5 + score / 500) * [0, .55, 1, 1.7][gear]
    if (progress < 1) return
    progress -= 1
    dir = (auto ? autoTurn(body, fruit) : turns.shift()) || dir
    const next = adjacent(body[0], dir)
    if (next < 0 || body.slice(0, -1).includes(next)) {
      crash = time + .72
      return
    }
    body.unshift(next)
    if (next !== fruit) {
      body.pop()
      return
    }
    score += 100
    best = Math.max(best, score)
    eaten = time
    const free = []
    for (let cell = 0; cell < cells; cell++) if (!body.includes(cell)) free.push(cell)
    const target = auto && demoFruit[score / 100 - 1]
    fruit = free.includes(target) ? target : free[Math.floor(Math.random() * free.length)]
    if (!free.length) crash = time + 1
  }

  function draw(ctx) {
    garden(ctx, score, best, gear)
    if (fruit !== undefined) sprite(ctx, apple, palette, px(fruit), py(fruit) - 1)
    drawSnake(ctx, body, dir, time, crash && Math.floor(time * 8) % 2)
    if (time - eaten < .25) {
      for (const d of [-1, 1]) {
        const x = px(body[0]) + 4 + d * (5 + 12 * (time - eaten))
        const y = py(body[0]) + 2
        rect(ctx, x - 1, y, 3, 1, palette.y)
        rect(ctx, x, y - 1, 1, 3, palette.w)
      }
    }
  }
  return { update, draw, restart }
}
