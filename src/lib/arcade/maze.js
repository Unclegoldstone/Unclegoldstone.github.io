import { rect, sprite, label } from './pixels.js'

// The newline is a sentinel between 15-cell rows. A step is always ±1 or ±16.
const gardens = [
  [
    '#*...*##..*..##',
    '#.###...*###.##',
    'B..*.#.##..*..*',
    '.###..P.*.##.#.',
    '.*..*#.#.#..*..',
    '#.##...#.#.##.#',
    '#..*.#.*.*.*.B#',
  ],
  [
    '##.*..#...#..*#',
    '#..##.#.#.*.#B#',
    '*.#..*..###.#..',
    '.##.##.#..*.##*',
    '..*...P..##*...',
    '#B##.#.##...#.#',
    '#..*.#..*.#..*#',
  ],
].map(rows => rows.join('\n'))
const steps = [1, -16, -1, 16]
const keys = ['right', 'up', 'left', 'down']
const colors = {
  k: '#110f2e', w: '#fffde9', b: '#97e6ff', p: '#ff88ac', c: '#20ebfc',
  o: '#f85c28', y: '#ffc244', a: '#ffef8a', d: '#9c284d', t: '#4a54b6',
}
const courier = [
  '.w.....w.', '.wp...pw.', '.bwwwwwb.', 'bwwwwwwwb', 'bwkkwkkwb',
  '.wwwwwbw.', '..ccccb..', '..btbyy..', '..w..wa..',
]
const beetle = [
  '..ay.ya..', '...yyy...', '..yoood..', '.yoayood.', 'yoooooood',
  'okkkkkkkd', '.kakkakd.', '..dddd...', '.d....d..',
]
const star = ['...o...', '..oyo..', '.oyayo.', 'oyawayo', '.oyayo.', '..oyo..', '...o...']
const heart = ['.pp.pp.', 'ppppppp', 'doooood', '.dodod.', '..ddd..', '...d...']
const abilities = [
  { key: 'A', cooldown: 3, color: '#bbfa67' },
  { key: 'B', cooldown: 5, color: '#56edff' },
  { key: 'X', cooldown: 4, color: '#efa0ff' },
]
const xOf = cell => 17 + (cell % 16) * 9
const yOf = cell => 17 + Math.floor(cell / 16) * 9
const x = unit => xOf(unit.cell) + (unit.dir % 16) * unit.fraction * 9
const y = unit => yOf(unit.cell) + Math.trunc(unit.dir / 16) * unit.fraction * 9
const distance = (a, b) => Math.hypot(x(a) - x(b), y(a) - y(b))

// Keep direction changes on cell centres, except for an immediate U-turn.
function reverse(unit) {
  if (unit.fraction) {
    unit.cell += unit.dir
    unit.fraction = 1 - unit.fraction
  }
  unit.dir *= -1
}
function move(unit, amount, choose) {
  while (amount > 0) {
    if (!unit.fraction) unit.dir = choose(unit)
    if (!unit.dir) return
    if (unit.fraction + amount < 1) {
      unit.fraction += amount
      return
    }
    amount -= 1 - unit.fraction
    unit.cell += unit.dir
    unit.fraction = 0
  }
}

function paintGarden(ctx, map, level) {
  const dark = level % 2 ? '#155478' : '#434284'
  const moss = level % 2 ? '#21947e' : '#7470bf'
  const rim = level % 2 ? '#77df9e' : '#bba4ef'
  const box = (a, b, w, h, c) => rect(ctx, a, b, w, h, c)
  box(0, 0, 160, 80, '#0c102b')
  box(12, 12, 136, 64, '#21234b')
  for (let i = 0; i < map.length; i++) {
    if (map[i] === '\n') continue
    const left = xOf(i) - 4, top = yOf(i) - 4
    if (map[i] !== '#') {
      box(left + 1, top + 2, 4, 1, '#30305a')
      box(left + 6, top + 6, 2, 1, '#383361')
      continue
    }
    box(left, top, 9, 9, '#0b2445')
    box(left, top, 8, 7, dark)
    box(left, top, 9, 4, moss)
    box(left + 1, top, 3, 1, rim)
    box(left + 4, top + 1, 1, 1, rim)
    box(left + 2, top + 3, 2, 1, dark)
    box(left + 6, top + 1, 2, 5, moss)
    box(left + 1, top + 5, 3, 1, '#45a7ac')
    if (i % 3 === 0) {
      box(left + 6, top + 2, 1, 3, '#ff9bd2')
      box(left + 5, top + 3, 3, 1, '#ff9bd2')
      box(left + 6, top + 3, 1, 1, '#fff8b6')
    }
  }
  for (const edge of [1, 149]) {
    for (let i = 0; i < 8; i++) {
      const top = 12 + i * 8
      box(edge + 1, top, 9, 7, dark)
      box(edge + (i % 2) * 3, top, 7, 4, moss)
      box(edge + 3, top, 3, 1, rim)
      box(edge + 4, top + 5, 2, 2, '#285282')
    }
    for (const top of [22, 58]) {
      box(edge + 1, top, 9, 10, '#161331')
      box(edge + 2, top - 1, 7, 2, '#b7d7ef')
      box(edge + 4, top - 2, 3, 1, '#ffd1aa')
      box(edge + 3, top + 1, 5, 6, '#f87949')
      box(edge + 4, top + 1, 3, 5, '#fff189')
      box(edge + 5, top + 2, 1, 3, '#fffbe6')
      box(edge + 2, top + 8, 7, 1, '#a482cb')
    }
  }
  box(12, 11, 136, 1, moss)
  box(12, 76, 136, 1, dark)
}

function ring(ctx, unit, radius, color) {
  for (let n = 0; n < 24; n++) {
    const a = n * Math.PI / 12
    const px = x(unit) + Math.round(Math.cos(a) * radius)
    const py = y(unit) + Math.round(Math.sin(a) * radius)
    if (px >= 1 && px < 159 && py >= 12 && py < 79) rect(ctx, px, py, 1, 1, color)
  }
}

export function createMaze() {
  let map, exits, lights, hero, bugs
  let level = 1, hearts = 3, clock = 0, pause = 0, turn = 0, held = 0, grace = 0
  let afterglow, pulse, demo
  const cooldown = { A: 0, B: 0, X: 0 }
  function start() {
    map = gardens[(level - 1) % gardens.length]
    exits = [...map].map((_, i) => steps.filter(d => /[.*BP]/.test(map[i + d] || '')))
    const spawn = cell => ({ cell, fraction: 0, dir: 0, stun: 0 })
    const cells = [...exits.keys()]
    lights = new Set(cells.filter(i => map[i] === '*'))
    bugs = cells.filter(i => map[i] === 'B').map(spawn)
    hero = spawn(map.indexOf('P'))
    cooldown.A = cooldown.B = cooldown.X = turn = grace = held = 0
    afterglow = pulse = null
  }
  start()

  function seek(from, target) {
    const routes = new Map([[from, 0]])
    for (const [cell, first] of routes) {
      if (target(cell)) return first
      for (const d of exits[cell]) {
        if (!routes.has(cell + d)) routes.set(cell + d, first || d)
      }
    }
    return 0
  }
  function steer(unit) {
    const choices = exits[unit.cell]
    if (choices.includes(turn)) {
      const next = turn
      turn = 0
      return next
    }
    if (choices.includes(unit.dir)) return unit.dir
    const onward = choices.filter(d => d !== -unit.dir)
    return onward.length === 1 ? onward[0] : 0
  }
  function patrol(bug) {
    const choices = exits[bug.cell].filter(d => d !== -bug.dir)
    if (choices.length > 1 && distance(bug, hero) < 48) {
      const chase = seek(bug.cell, id => hero.cell === id)
      if (choices.includes(chase)) return chase
    }
    return choices[Math.floor(clock * 3 + bug.cell) % choices.length] || -bug.dir
  }
  function repel(bug) {
    const toward = (x(hero) - x(bug)) * (bug.dir % 16) + (y(hero) - y(bug)) * Math.trunc(bug.dir / 16)
    if (toward >= 0) reverse(bug)
    bug.stun = .92
  }

  return {
    get level() { return level },
    get hearts() { return hearts },
    get remaining() { return lights.size },
    restart() {
      level = 1
      hearts = 3
      clock = pause = 0
      start()
    },
    update(dt, input, auto) {
      clock += dt
      if (pause > 0) {
        pause -= dt
        if (pause <= 0) {
          level = hearts ? level + 1 : 1
          hearts = 3
          start()
        }
        return
      }
      if (demo && !auto) cooldown.A = cooldown.B = cooldown.X = 0
      demo = auto
      const ax = Math.abs(input.x), ay = Math.abs(input.y)
      const dir = Math.max(ax, ay) < .3 ? 0 : ax > ay ? Math.sign(input.x) : Math.sign(input.y) * 16
      const tapped = steps.find((d, i) => input.pressed?.[keys[i]])
      if (tapped || (dir && dir !== held)) {
        turn = tapped || dir
        if (turn === -hero.dir && hero.fraction) {
          reverse(hero)
          turn = 0
        }
      }
      held = dir
      grace -= dt
      const danger = bugs.some(bug => bug.stun <= 0 && distance(bug, hero) < 20)
      for (const { key, cooldown: period } of abilities) {
        cooldown[key] -= dt
        const want = auto ? key === 'A' || (danger && grace <= 0 && cooldown.B <= 3.4) : input.pressed?.[key] || input[key]
        if (cooldown[key] > 0 || !want) continue
        cooldown[key] = period
        if (key === 'X') {
          pulse = { cell: hero.cell, fraction: hero.fraction, dir: hero.dir, time: clock }
          for (const bug of bugs) if (distance(hero, bug) < 32) repel(bug)
        }
      }
      const speed = cooldown.A > 2 ? 6.4 : 4.1
      move(hero, dt * speed, auto ? unit => seek(unit.cell, id => lights.has(id)) : steer)
      const tile = hero.cell + (hero.fraction > .7 ? hero.dir : 0)
      if (lights.delete(tile)) {
        afterglow = { cell: tile, fraction: 0, dir: 0, time: clock }
        if (!lights.size) {
          pause = .65
          return
        }
      }
      for (const bug of bugs) {
        bug.stun -= dt
        if (bug.stun > .72) move(bug, dt * 6, patrol)
        else if (bug.stun <= 0) move(bug, dt * Math.min(3.2, 2 + level * .14), patrol)
        if (bug.stun > 0 || grace > 0 || distance(bug, hero) > 6) continue
        repel(bug)
        if (cooldown.B <= 3.4) {
          hearts--
          grace = 1.35
          if (hearts === 0) pause = .7
        }
      }
    },
    draw(ctx) {
      paintGarden(ctx, map, level)
      for (const cell of lights) {
        const px = xOf(cell), py = yOf(cell)
        sprite(ctx, star, colors, px - 3, py - 3)
        if (Math.sin(cell + clock * 6) > .3) rect(ctx, px, py - 3, 1, 7, '#fffa9e')
      }
      for (const bug of bugs) {
        const bx = Math.round(x(bug)), by = Math.round(y(bug))
        sprite(ctx, beetle, colors, bx - 4, by - 4)
        if (bug.stun > 0) label(ctx, 'X', bx, by - 2, '#e1a7ff')
        else rect(ctx, bx + (Math.floor(clock * 8) % 2 ? 3 : -3), by + 4, 2, 1, '#ff9349')
      }
      if (afterglow && clock - afterglow.time < .2) ring(ctx, afterglow, (clock - afterglow.time) * 39, '#ffda45')
      if (pulse && clock - pulse.time < .4) ring(ctx, pulse, (clock - pulse.time) * 80, '#f299ff')
      if (cooldown.A > 2) rect(ctx, x(hero) - hero.dir % 16 * 5 - 1, y(hero) - Math.trunc(hero.dir / 16) * 5 - 1, 3, 3, '#baff70')
      if (cooldown.B > 3.4 || grace > 0) ring(ctx, hero, 6, grace > 0 ? '#ff718e' : '#74ffff')
      if (hearts) sprite(ctx, courier, colors, x(hero) - 4, y(hero) - 4, hero.dir === -1)
      for (let i = 0; i < hearts; i++) sprite(ctx, heart, colors, 4 + i * 9, 3)
      sprite(ctx, star, colors, 38, 2)
      label(ctx, String(lights.size).padStart(2, '0'), 51, 3, '#ffed8d')
      label(ctx, 'L' + String(level).padStart(2, '0'), 79, 3, '#cbdbff')
      abilities.forEach(({ key, color, cooldown: period }, i) => {
        const left = 98 + i * 20
        label(ctx, key, left + 1, 3, color)
        rect(ctx, left + 5, 4, 11, 3, '#393957')
        rect(ctx, left + 5, 4, 11 * (1 - Math.max(cooldown[key], 0) / period), 3, color)
      })
    },
  }
}
