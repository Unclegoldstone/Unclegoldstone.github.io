<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { capturePress, createControls, neutral } from '../lib/arcade/controls.js'
import { games, drawScreen } from '../lib/arcade/display.js'
import { parts, faces, makeGamepad, drawPad } from '../lib/arcade/gamepad.js'
import { drawTV } from '../lib/arcade/television.js'

const props = defineProps({ light: Boolean })
const screen = ref(null)
const pad = ref(null)
const input = shallowRef(neutral)
const game = shallowRef(games[0])
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const paused = ref(motion.matches)
const playing = ref(false)
const status = computed(() => paused.value ? '已暂停' : playing.value ? '游戏中' : '自动演示')

let tv, controller, base, observer, frame, lastFrame
let inView = true
let session = game.value.create()
let idle = 0, pressed = {}
const controls = createControls((next, previous) => {
  input.value = next
  if (active(next)) {
    playing.value = true
    idle = 0
    capturePress(pressed, next, previous)
    if (paused.value) {
      paused.value = false
      refresh()
    }
  }
  drawPad(controller, base, next, paused.value)
})

function active(state) {
  return state.x || state.y || state.A || state.B || state.X || state.Y
}

function selectGame(step) {
  resetInput()
  playing.value = false
  idle = 0
  const index = games.indexOf(game.value)
  game.value = games[(index + step + games.length) % games.length]
  session = game.value.create()
}

function advance(dt) {
  const held = input.value
  idle = active(held) ? 0 : idle + dt
  if (!playing.value && idle >= 12) {
    selectGame(1)
  } else if (playing.value && idle >= 24) {
    selectGame(0)
    paused.value = motion.matches
    drawPad(controller, base, input.value, paused.value)
  } else {
    if (pressed.Y) session.restart()
    else session.update(dt, { ...held, pressed }, !playing.value)
    pressed = {}
  }
}

function animate(now) {
  const elapsed = (now - lastFrame) / 1000
  if (elapsed >= (playing.value ? .014 : .03)) {
    lastFrame = now
    advance(Math.min(.05, elapsed))
    drawScreen(tv, session)
  }
  if (!paused.value) frame = requestAnimationFrame(animate)
}

function refresh() {
  cancelAnimationFrame(frame)
  if (!inView || document.hidden) {
    resetInput()
    return
  }
  drawScreen(tv, session)
  drawPad(controller, base, input.value, paused.value)
  lastFrame = performance.now()
  if (!paused.value) frame = requestAnimationFrame(animate)
}

function resetInput() {
  controls.clear()
  pressed = {}
}
function click(event, part) {
  if (part.id === 'pause') {
    resetInput()
    paused.value = !paused.value
  } else if (part.id === 'prev' || part.id === 'next') {
    selectGame(part.id === 'prev' ? -1 : 1)
  } else {
    if (event.detail === 0 && part.key) controls.tap(part.id)
    return
  }
  refresh()
}
function pointer(event, part) {
  if (!['prev', 'next', 'pause'].includes(part.id)) controls.pointer(event, part)
}
function key(event) {
  if (inView && !document.hidden) controls.key(event)
}
function motionChanged() {
  resetInput()
  paused.value = motion.matches
  refresh()
}
function hint(part) {
  if (part.key) return part.id + ' 键 · ' + game.value.actions[part.id] + '（' + part.key + '）'
  if (part.id === 'pause' && paused.value) return '继续'
  return part.name
}
function bounds({ x, y, r }) {
  return { left: (x - r) / 176 * 100 + '%', top: (y - r) / 96 * 100 + '%',
    width: r * 2 / 176 * 100 + '%', height: r * 2 / 96 * 100 + '%' }
}

watch(() => props.light, light => {
  base = makeGamepad(light)
  drawPad(controller, base, input.value, paused.value)
})

onMounted(() => {
  tv = screen.value.getContext('2d')
  controller = pad.value.getContext('2d')
  base = makeGamepad(props.light)
  drawTV(tv)
  refresh()
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', resetInput)
  motion.addEventListener('change', motionChanged)
  document.addEventListener('visibilitychange', refresh)
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      refresh()
    })
    observer.observe(screen.value)
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  window.removeEventListener('keydown', key)
  window.removeEventListener('keyup', key)
  window.removeEventListener('blur', resetInput)
  motion.removeEventListener('change', motionChanged)
  document.removeEventListener('visibilitychange', refresh)
})
</script>

<template>
  <div class="arcade">
    <div class="invitation"><slot /></div>
    <div class="television">
      <canvas ref="screen" width="176" height="102" role="img" :aria-label="game.name + ' · ' + status"
        :title="game.name + ' · ' + game.goal"></canvas>
    </div>
    <div class="station">
      <svg class="wire" viewBox="0 0 320 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30 C0 -11 73 10 120 16 C225 29 211 87 256 87 S290 60 320 60" />
        <path d="M0 30 C0 -11 73 10 120 16 C225 29 211 87 256 87 S290 60 320 60" />
      </svg>
      <div class="gamepad" role="group" aria-label="游戏手柄" @contextmenu.prevent>
        <canvas ref="pad" width="176" height="96" aria-hidden="true"></canvas>
        <button v-for="part in parts" :key="part.id" type="button" :class="part.id"
          :style="bounds(part)" :aria-label="hint(part)" :title="hint(part)"
          :aria-pressed="part.key ? input[part.id] : undefined" :aria-keyshortcuts="part.key"
          @pointerdown="pointer($event, part)" @pointermove="pointer($event, part)"
          @pointerup="controls.release($event.pointerId)" @pointercancel="controls.release($event.pointerId)"
          @lostpointercapture="controls.release($event.pointerId)" @click="click($event, part)"></button>
      </div>
    </div>
    <div class="legend" aria-label="键盘与手柄按键对照">
      <span class="move" :class="{ held: input.x || input.y }"><kbd>WASD</kbd>{{ game.move }}</span>
      <span v-for="face in faces" :key="face.id" :class="{ held: input[face.id] }">
        <span class="pair"><kbd>{{ face.key }}</kbd><b :style="{ background: face.color }">{{ face.id }}</b></span>
        {{ game.actions[face.id] }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.arcade {
  --pad: min(78%, 336px);
  display: grid;
  grid-template-columns: 46% minmax(0, 1fr);
  grid-template-rows: 1fr auto auto;
  grid-template-areas: 'intro tv' 'pad tv' 'pad guide';
  align-items: center;
  padding: clamp(24px, 3.6vh, 42px) 0 clamp(20px, 3vh, 36px);
}
canvas { display: block; width: 100%; height: auto; image-rendering: pixelated }
.invitation { grid-area: intro; padding-bottom: 30px }
.television {
  grid-area: tv;
  position: relative;
  z-index: 1;
}
.television::before {
  content: '';
  position: absolute;
  inset: 5% 4% 10%;
  box-shadow: var(--tv-shadow, 0 0 48px 10px #56dadb1a);
  z-index: -1;
}
.station {
  grid-area: pad;
  position: relative;
  align-self: center;
  margin-top: 12px;
}
.wire {
  position: absolute;
  top: -30px;
  left: calc(var(--pad) / 2);
  width: calc(101% - var(--pad) / 2);
  height: 100px;
  pointer-events: none;
  overflow: visible;
  fill: none;
}
.wire path { stroke: #080d17; stroke-width: 8px; vector-effect: non-scaling-stroke }
.wire path + path { stroke: #585d6e; stroke-width: 3px; transform: translateY(-1px) }
.gamepad {
  width: var(--pad);
  position: relative;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.gamepad canvas { filter: drop-shadow(0 7px 6px #090e1924) }
button {
  cursor: pointer;
  position: absolute;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}
button:focus-visible { outline: 2px solid #ffbd65; outline-offset: 0 }
button:active { background: radial-gradient(#fffaad66, transparent 70%) }
@media (hover: hover) {
  button:hover { background: radial-gradient(#fffce34a, transparent 70%) }
}
.stick, .right { cursor: grab }
.stick:active, .right:active { cursor: grabbing }
.legend {
  grid-area: guide;
  margin: 14px auto 0;
  width: 94%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--muted);
  font-size: 12px;
}
.legend span { display: flex; align-items: center; gap: 7px }
.legend .pair { gap: 5px }
.legend kbd, .legend b {
  display: grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  font: bold 12px/1 Consolas, monospace;
}
.legend kbd {
  color: var(--soft);
  border: 1px solid var(--line);
  border-bottom-width: 2px;
  border-radius: 4px;
}
.move kbd { padding: 0 4px 0 6px; letter-spacing: 2px }
.legend b { border-radius: 50%; color: #141827 }
.held kbd { color: var(--bg); background: var(--accent) }
@media (min-width: 1041px) and (max-height: 860px) {
  .arcade { --pad: clamp(274px, 100vh - 490px, 332px); padding: 20px 0 16px }
  .legend { margin-top: 10px }
}
@media (max-width: 1040px) {
  .wire { top: -21px; height: 70px }
  .arcade { --pad: min(82%, 304px); grid-template-columns: 44% minmax(0, 1fr) }
  .legend { width: 98%; font-size: 11px }
  .legend > span { flex-direction: column; gap: 4px }
}
@media (max-width: 780px) {
  .arcade {
    --pad: min(100%, 348px);
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
    grid-template-areas: 'intro' 'tv' 'pad' 'guide';
    padding: 24px 0;
  }
  .invitation { padding-bottom: 16px }
  .television { width: min(100%, 510px); justify-self: center }
  .station { margin-top: 16px }
  .wire { display: none }
  .gamepad { margin: auto }
  .gamepad::before {
    content: '';
    position: absolute;
    bottom: 99%;
    left: 50%;
    width: 8px;
    height: 40px;
    margin-left: -4px;
    background: linear-gradient(90deg, #0a1221 25%, #5c6474 25% 60%, #0a1221 60%);
  }
  .legend { width: min(100%, 390px); margin-top: 10px }
}
</style>
