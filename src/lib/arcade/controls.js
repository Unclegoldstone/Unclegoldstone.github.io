import { faces } from './gamepad.js'

const actions = Object.fromEntries(faces.map(({ key, id }) => ['Key' + key, id]))
const directions = { KeyW: [0, -1], KeyA: [-1, 0], KeyS: [0, 1], KeyD: [1, 0] }
export const neutral = { x: 0, y: 0, A: false, B: false, X: false, Y: false }

// A short tap can start and end between frames. Keep its leading edge until the next update.
export function capturePress(pressed, next, previous) {
  for (const { id } of faces) if (next[id] && !previous[id]) pressed[id] = true
  if (next.x < -.4 && previous.x >= -.4) pressed.left = true
  if (next.x > .4 && previous.x <= .4) pressed.right = true
  if (next.y < -.4 && previous.y >= -.4) pressed.up = true
  if (next.y > .4 && previous.y <= .4) pressed.down = true
}

function normalize(x, y) {
  const length = Math.max(1, Math.hypot(x, y))
  return { x: x / length, y: y / length }
}

// Use the same logical coordinates for taps and captured drags, at every screen size.
function sample(part, x, y) {
  const dx = x - part.x, dy = y - part.y
  if (part.key) {
    const face = faces.find(p => Math.hypot(x - p.x, y - p.y) <= p.r)
    return face ? { [face.id]: true } : {}
  }
  if (Math.hypot(dx, dy) < 2.5) return {}
  if (part.id === 'right') {
    const id = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'B' : 'X') : (dy > 0 ? 'A' : 'Y')
    return { [id]: true }
  }
  if (part.id === 'dpad') {
    const angle = Math.round(Math.atan2(dy, dx) * 4 / Math.PI) * Math.PI / 4
    return normalize(Math.round(Math.cos(angle)), Math.round(Math.sin(angle)))
  }
  return normalize(dx / 10, dy / 10)
}

export function createControls(onChange) {
  // Keep independent sources so releasing a finger doesn't release a held key.
  const sources = new Map()
  let state = neutral
  function sync() {
    const next = { ...neutral }
    for (const source of sources.values()) {
      next.x += source.x || 0
      next.y += source.y || 0
      for (const { id } of faces) if (source[id]) next[id] = true
    }
    Object.assign(next, normalize(next.x, next.y))
    if (Object.keys(next).some(k => state[k] !== next[k])) {
      const previous = state
      state = next
      onChange(next, previous)
    }
  }

  function release(id) {
    if (sources.delete(id)) sync()
  }
  function key(event) {
    const code = event.code || 'Key' + event.key.toUpperCase()
    if (event.type === 'keyup') return release(code)
    if (event.metaKey || event.altKey || event.ctrlKey || event.isComposing ||
      event.target?.isContentEditable || event.target?.closest?.('input, textarea, select, [role=textbox]')) return
    const dir = directions[code], action = actions[code]
    if (!dir && !action) return
    event.preventDefault()
    if (event.repeat) return
    sources.set(code, dir ? { x: dir[0], y: dir[1] } : { [action]: true })
    sync()
  }
  function pointer(event, part) {
    const { pointerId } = event
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(pointerId)
    } else if (!sources.has(pointerId)) return
    const bounds = event.currentTarget.parentElement.getBoundingClientRect()
    sources.set(pointerId, sample(part, 176 * (event.clientX - bounds.left) / bounds.width,
      96 * (event.clientY - bounds.top) / bounds.height))
    sync()
  }
  // Keyboard / assistive activation of a focused face button has no pointer events.
  function tap(id) {
    sources.set(id, { [id]: true })
    sync()
    release(id)
  }
  function clear() {
    sources.clear()
    sync()
  }
  return { key, pointer, release, tap, clear }
}
