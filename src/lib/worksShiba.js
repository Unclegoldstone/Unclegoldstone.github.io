import modelUrl from '../assets/works-shiba.bin?url'

const paper = [241, 239, 229]
const glyphs = '@%#8&oxa+=-:.,'
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const rgb = channels => 'rgb(' + channels.map(Math.round).join(',') + ')'
let model

// Little-endian header followed by 14 bytes per point (XYZ, octahedral normal,
// front and side RGB). The final bytes describe the direction and type of hair.
function decodeModel(buffer) {
  const data = new DataView(buffer)
  const count = data.getUint32(0, true)
  const hairStart = data.getUint32(4, true)
  const hairCount = data.getUint32(8, true)
  const hairOffset = 12 + 14 * count
  if (!count || hairOffset + hairCount !== buffer.byteLength || hairStart + hairCount > count) {
    throw new Error('Invalid Shiba point cloud')
  }
  const points = new Float32Array(count * 6)
  const hair = new Uint8Array(buffer, hairOffset, hairCount)
  const directions = new Float32Array(hairCount * 3)
  for (let i = 0; i < count; i++) {
    const offset = 12 + 14 * i
    const k = 6 * i
    points[k] = data.getInt16(offset, true) / 64
    points[k + 1] = data.getInt16(offset + 2, true) / 64 - 8
    points[k + 2] = data.getInt16(offset + 4, true) / 64 + 5

    let nx = data.getUint8(offset + 6) / 127.5 - 1
    let ny = data.getUint8(offset + 7) / 127.5 - 1
    const nz = 1 - Math.abs(nx) - Math.abs(ny)
    if (nz < 0) {
      const oldX = nx
      nx = (1 - Math.abs(ny)) * Math.sign(nx)
      ny = (1 - Math.abs(oldX)) * Math.sign(ny)
    }
    const length = Math.hypot(nx, ny, nz)
    points[k + 3] = nx / length
    points[k + 4] = ny / length
    points[k + 5] = nz / length
    const h = i - hairStart
    if (h < 0 || h >= hairCount || hair[h] < 32) continue
    const angle = (hair[h] & 31) * Math.PI / 16 - Math.PI
    const radius = Math.max(0.0001, Math.hypot(nx, ny))
    const u = Math.cos(angle) / length
    const v = Math.sin(angle)
    directions[3 * h] = (nx * nz * u - ny * v) / radius
    directions[3 * h + 1] = (ny * nz * u + nx * v) / radius
    directions[3 * h + 2] = -radius * u
  }
  return { count, points, hairStart, hair, directions, bytes: new Uint8Array(buffer) }
}

export async function loadShiba(canvas, signal) {
  if (!model) {
    const response = await fetch(modelUrl, { signal })
    if (!response.ok) throw new Error('Could not load Shiba model: ' + response.status)
    model = decodeModel(await response.arrayBuffer())
  }
  return createRenderer(canvas, model)
}

function createRenderer(canvas, { count, points, hairStart, hair, directions, bytes }) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Canvas unavailable')
  const cache = new Map()
  const projected = new Float32Array(3 * count)
  let width, height, cols, rows, dx, dy, depth, best

  function resize() {
    const rect = canvas.getBoundingClientRect()
    width = rect.width
    height = rect.height
    if (!width || !height) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    cols = clamp(Math.round(width / 3.65), 84, 150)
    dx = width / cols
    rows = Math.max(1, Math.round(height / (dx * 1.38)))
    dy = height / rows
    depth = new Float32Array(rows * cols)
    best = new Int32Array(rows * cols)
    ctx.font = '600 ' + Math.round(dx * 1.62) + 'px Consolas, Courier New, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
  }

  function hairGlyph(h, cs, sn, cp, sp) {
    const j = 3 * h
    const x = directions[j], y = directions[j + 1], z = directions[j + 2]
    const sx = x * cs + z * sn
    const sy = y * cp + (z * cs - x * sn) * sp
    const dark = hair[h] >> 5 === 2
    if (sx * sx + sy * sy < 0.10) return dark ? ':' : "'"
    if (Math.abs(sy) < 0.30 * Math.abs(sx)) return dark ? '~' : '-'
    if (Math.abs(sx) < 0.48 * Math.abs(sy)) return dark ? '!' : '|'
    if (dark) return sx * sy > 0 ? 'r' : 'j'
    return sx * sy > 0 ? '\\' : '/'
  }

  function channel(offset, weight, brightness) {
    const value = bytes[offset] + (bytes[offset + 3] - bytes[offset]) * weight
    return clamp(Math.round(value * brightness / 5), 0, 51)
  }

  function colorsFor(id, weight, brightness) {
    const offset = 12 + 14 * id + 8
    const r = channel(offset, weight, brightness)
    const g = channel(offset + 1, weight, brightness)
    const b = channel(offset + 2, weight, brightness)
    const key = (r * 52 + g) * 52 + b
    if (cache.has(key)) return cache.get(key)
    const color = [r * 5, g * 5, b * 5]
    const rawLight = 0.25 * color[0] + 0.58 * color[1] + 0.17 * color[2]
    const light = clamp((rawLight - 6) / 229, 0.012, 0.99)
    const pigment = 0.92 - light * 0.49
    const wash = rgb(color.map((v, k) => paper[k] * (1 - pigment) + v * pigment))
    const ink = rgb(color.map(v => v * 0.67))
    const result = { wash, ink, tone: light * (glyphs.length - 1) }
    cache.set(key, result)
    return result
  }

  // Project the body and paw contact ellipses into the same character grid.
  function shadow(project, x, z, radiusX, radiusZ, contact) {
    const [cx, groundY] = project(x, z)
    const [xx, yx] = project(x + radiusX, z)
    const [xz, yz] = project(x, z + radiusZ)
    const ax = xx - cx, ay = yx - groundY, bx = xz - cx, by = yz - groundY
    const cy = groundY + (contact ? 0.24 : 0.32) * dy
    const aa = ax * ax + bx * bx, ab = ax * ay + bx * by
    const bb = ay * ay + by * by + ((contact ? 0.68 : 1.35) * dy) ** 2
    const det = aa * bb - ab * ab
    const rx = Math.sqrt(aa), ry = Math.sqrt(bb)
    for (let j = Math.max(0, Math.floor((cy - ry) / dy)); j < Math.min(rows, (cy + ry) / dy); j++) {
      for (let i = Math.max(0, Math.floor((cx - rx) / dx)); i < Math.min(cols, (cx + rx) / dx); i++) {
        const px = (i + 0.5) * dx, py = (j + 0.5) * dy
        const vx = px - cx, vy = py - cy
        const d = (bb * vx * vx - 2 * ab * vx * vy + aa * vy * vy) / det
        if (d > 1 || (d > 0.36 && (i * 31 + j * 13) % 7 < 3)) continue
        ctx.fillStyle = d < 0.40 ? (contact ? '#928675' : '#b4ab99') : '#cdc6b6'
        ctx.fillText(contact && d < 0.40 ? ':' : '.', px, py)
      }
    }
  }

  function mark(cell, id, z, x, y) {
    const score = z - 4.7 * (x * x + y * y)
    if (score > depth[cell]) {
      depth[cell] = score
      best[cell] = id
    }
  }

  function fillGrid(scale, ox, oy) {
    best.fill(-1)
    depth.fill(-Infinity)
    for (let i = 0; i < count; i++) {
      const j = 3 * i
      const cx = (ox + scale * projected[j]) / dx, cy = (oy + scale * projected[j + 1]) / dy
      const ix = Math.floor(cx), iy = Math.floor(cy)
      if (ix < 0 || ix >= cols || iy < 0 || iy >= rows) continue
      const cell = iy * cols + ix
      const sx = cx - ix - 0.5, sy = cy - iy - 0.5
      const z = projected[j + 2]
      mark(cell, i, z, sx, sy)
      // Overlap nearby cells to keep the silhouette and joints continuous.
      const stepX = sx >= 0 ? 1 : -1, stepY = sy >= 0 ? 1 : -1
      const nextX = ix + stepX, nextY = iy + stepY
      const fx = sx - stepX, fy = sy - stepY
      const insideX = nextX >= 0 && nextX < cols
      const insideY = nextY >= 0 && nextY < rows
      if (insideX && fx * fx + sy * sy < 0.72) mark(cell + stepX, i, z, fx, sy)
      if (insideY && sx * sx + fy * fy < 0.72) mark(cell + stepY * cols, i, z, sx, fy)
      if (insideX && insideY && fx * fx + fy * fy < 0.72) {
        mark(cell + stepX + stepY * cols, i, z, fx, fy)
      }
    }
  }

  function paintCell(i, j, wash, ink, character) {
    ctx.fillStyle = wash
    ctx.fillRect(i * dx, j * dy, dx + 0.28, dy + 0.28)
    ctx.fillStyle = ink
    ctx.fillText(character, (i + 0.5) * dx, (j + 0.5) * dy)
  }

  function clear() {
    ctx.fillStyle = '#f1efe5'
    ctx.fillRect(0, 0, width, height)
  }

  function draw(yaw, pitch, collect) {
    if (!width || !height) return
    const cs = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
    const weight = clamp((Math.acos(clamp(cs, -1, 1)) - 0.30) / 0.78, 0, 1)
    const sideWeight = weight * weight * (3 - 2 * weight)
    const perspective = 3000
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
    for (let i = 0; i < count; i++) {
      const k = 6 * i, j = 3 * i
      const x = points[k], y = points[k + 1], z = points[k + 2]
      const back = z * cs - x * sn
      const nz = back * cp - y * sp
      const lens = perspective / (perspective - nz)
      const px = (x * cs + z * sn) * lens, py = (y * cp + back * sp) * lens
      projected[j] = px
      projected[j + 1] = py
      projected[j + 2] = nz
      left = Math.min(left, px)
      right = Math.max(right, px)
      top = Math.min(top, py)
      bottom = Math.max(bottom, py)
    }
    const scale = Math.min(width / 172, height / 105, width * 0.92 / (right - left), height * 0.87 / (bottom - top))
    const ox = width * 0.5 - scale * (left + right) * 0.5
    const oy = height * 0.485 - scale * (top + bottom) * 0.5
    function ground() {
      if (pitch < -0.025) return
      function projectGround(x, z) {
        const y = 51.7 - 8, back = (z + 5) * cs - x * sn
        const lens = perspective / (perspective - back * cp + y * sp)
        return [ox + scale * lens * (x * cs + (z + 5) * sn), oy + scale * lens * (y * cp + back * sp)]
      }
      shadow(projectGround, 1, -10, 40, 57, false)
      for (const side of [-1, 1]) {
        shadow(projectGround, side * 28, 22, 10, 14, true)
        shadow(projectGround, side * 24.2, -36.5, 8.7, 11, true)
      }
    }
    if (!collect) {
      clear()
      ground()
    }
    const visit = collect || paintCell
    fillGrid(scale, ox, oy)
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const id = best[j * cols + i]
        if (id < 0) continue
        const k = 6 * id + 3
        const nx = points[k] * cs + points[k + 2] * sn
        const ny = points[k + 1] * cp + (points[k + 2] * cs - points[k] * sn) * sp
        const brightness = clamp(1 + 0.095 * (points[k] - nx) + 0.105 * (points[k + 1] - ny), 0.87, 1.14)
        const { wash, ink, tone } = colorsFor(id, sideWeight, brightness)
        const texture = 0.42 * Math.sin(points[k - 3] * 1.4 + points[k - 1] * 1.2) * Math.cos(points[k - 2] * 1.7)
        const glyph = clamp(Math.round(tone + texture), 0, glyphs.length - 1)
        const h = id - hairStart
        const character = hair[h] >= 32 ? hairGlyph(h, cs, sn, cp, sp) : glyphs[glyph]
        visit(i, j, wash, ink, character)
      }
    }
    return ground
  }

  function createEntrance(yaw, pitch) {
    // Project once. Each visible character owns one incoming pixel, including
    // the fine cells around the ears, paws and the inside of the tail.
    const particles = []
    const ground = draw(yaw, pitch, (i, j, wash, ink, character) => {
      const x = (i + 0.5) * dx, y = (j + 0.5) * dy
      const angle = Math.random() * 2 * Math.PI
      const u = Math.cos(angle), v = Math.sin(angle)
      const radius = (0.91 + Math.random() * 0.32) / Math.max(Math.abs(u), Math.abs(v))
      const fromX = width * (0.5 + 0.5 * radius * u) - x
      const fromY = height * (0.5 + 0.5 * radius * v) - y
      const bend = (Math.random() - 0.5) * 0.64
      const delay = Math.random() * 0.54 - 0.04
      const duration = 0.36 + Math.random() * 0.14
      const size = Math.random() < 0.35 ? 2 : 1
      particles.push({ i, j, wash, ink, character, fromX, fromY, bend, delay, duration, size })
    })

    return progress => {
      clear()
      if (progress > 0.65 && ground) {
        ctx.globalAlpha = (progress - 0.65) / 0.35
        ground()
        ctx.globalAlpha = 1
      }
      for (const p of particles) {
        const t = (progress - p.delay) / p.duration
        if (t < 0) continue
        if (t >= 1) {
          paintCell(p.i, p.j, p.wash, p.ink, p.character)
          continue
        }
        // A bowed path approaches the final cell with zero velocity.
        const remaining = (1 - t) ** 2 * (1 + t)
        const arc = p.bend * 4 * t * (1 - t) ** 2
        const x = (p.i + 0.5) * dx + p.fromX * remaining - p.fromY * arc
        const y = (p.j + 0.5) * dy + p.fromY * remaining + p.fromX * arc
        const settle = clamp((t - 0.78) / 0.22, 0, 1)
        const w = p.size + (dx - p.size) * settle
        const h = p.size + (dy - p.size) * settle
        ctx.fillStyle = settle > 0.4 ? p.wash : p.ink
        ctx.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), w, h)
        if (settle > 0.65) {
          ctx.fillStyle = p.ink
          ctx.fillText(p.character, x, y)
        }
      }
    }
  }
  return { resize, draw, createEntrance }
}
