<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { loadShiba } from '../lib/worksShiba.js'

const canvas = ref(null)
const failed = ref(false)
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const lifetime = new AbortController()
const fullTurn = 2 * Math.PI
const frameInterval = 1000 / 24
const entranceDuration = 1800
let entrance = null
let entranceTime = 0
let renderer
let yaw = -Math.PI / 2
let pitch = 0
let visible = false
let playing = !motion.matches
let frame = 0
let timer = 0
let lastDraw = 0
let resumeAt = 0
let press = null
let turn = null
let skipClick = false

function stop() {
  cancelAnimationFrame(frame)
  clearTimeout(timer)
  frame = timer = 0
  lastDraw = 0
}

function schedule() {
  if (!renderer || !visible || document.hidden || frame || timer || press) return
  if (!entrance && !turn && !playing) return
  const delay = resumeAt - performance.now()
  if (!entrance && !turn && delay > 0) {
    timer = setTimeout(() => {
      timer = 0
      schedule()
    }, delay)
  } else {
    frame = requestAnimationFrame(tick)
  }
}

function tick(now) {
  frame = 0
  const elapsed = lastDraw ? now - lastDraw : 0
  if (entrance) {
    entranceTime += elapsed
    if (entranceTime >= entranceDuration) {
      finishEntrance()
      hold(800)
      return
    }
    entrance(entranceTime / entranceDuration)
    lastDraw = now
    schedule()
    return
  }
  if (!lastDraw || elapsed >= frameInterval) {
    if (turn) {
      const t = Math.min(1, (now - turn.start) / 300)
      yaw = turn.from + turn.delta * (1 - (1 - t) ** 3)
      if (t === 1) turn = null
    } else {
      yaw = (yaw - Math.min(elapsed, 70) * 0.00028) % fullTurn
    }
    renderer.draw(yaw, pitch)
    lastDraw = now
  }
  schedule()
}

function finishEntrance() {
  if (!entrance) return
  entrance = null
  renderer.draw(yaw, pitch)
}

function hold(ms) {
  stop()
  resumeAt = performance.now() + ms
  schedule()
}

function nudge(direction) {
  finishEntrance()
  const delta = direction * Math.PI / 5
  if (motion.matches) {
    yaw += delta
    renderer.draw(yaw, pitch)
  } else {
    turn = { from: yaw, delta, start: performance.now() }
  }
  hold(1200)
}

function onClick(event) {
  if (failed.value) {
    start()
    return
  }
  if (!renderer || press || (event.detail && skipClick)) return
  const box = canvas.value.getBoundingClientRect()
  nudge(event.detail && event.clientX < box.left + box.width / 2 ? -1 : 1)
}

function onPress(event) {
  if (!renderer || !event.isPrimary || event.button !== 0 || press) return
  finishEntrance()
  stop()
  turn = null
  skipClick = false
  press = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch }
  event.currentTarget.setPointerCapture(press.id)
}

const limitPitch = angle => Math.max(-0.68, Math.min(0.72, angle))

function drag(event) {
  if (press?.id !== event.pointerId) return
  const dx = event.clientX - press.x, dy = event.clientY - press.y
  if (!skipClick && Math.hypot(dx, dy) < 4) return
  skipClick = true
  yaw = press.yaw + dx * fullTurn / canvas.value.clientWidth
  pitch = limitPitch(press.pitch + dy * 0.008)
  if (!frame) {
    frame = requestAnimationFrame(() => {
      frame = 0
      renderer.draw(yaw, pitch)
    })
  }
}

function release(event) {
  if (press?.id !== event.pointerId) return
  press = null
  if (skipClick) renderer.draw(yaw, pitch)
  hold(1400)
}

function onKey(event) {
  if (!renderer || press) return
  const key = event.key
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', ' '].includes(key)) return
  event.preventDefault()
  finishEntrance()
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    nudge(key === 'ArrowLeft' ? -1 : 1)
    return
  }
  turn = null
  if (key === ' ') {
    if (!event.repeat) playing = !playing
    hold(0)
    return
  }
  if (key === 'Home') {
    yaw = pitch = 0
  } else {
    pitch = limitPitch(pitch + (key === 'ArrowUp' ? 0.15 : -0.15))
  }
  renderer.draw(yaw, pitch)
  hold(1750)
}

function resize() {
  if (!renderer) return
  renderer.resize()
  if (entrance) {
    entrance = renderer.createEntrance(yaw, pitch)
    entrance(entranceTime / entranceDuration)
  } else {
    renderer.draw(yaw, pitch)
  }
}

function syncVisibility() {
  if (!visible || document.hidden) stop()
  else schedule()
}

const sizeObserver = new ResizeObserver(resize)
const visibilityObserver = new IntersectionObserver(entries => {
  visible = entries[entries.length - 1].isIntersecting
  syncVisibility()
})

async function start() {
  failed.value = false
  try {
    const result = await loadShiba(canvas.value, lifetime.signal)
    if (lifetime.signal.aborted) return
    renderer = result
    renderer.resize()
    if (motion.matches) {
      renderer.draw(yaw, pitch)
    } else {
      entrance = renderer.createEntrance(yaw, pitch)
      entrance(0)
      schedule()
    }
  } catch (error) {
    if (lifetime.signal.aborted) return
    failed.value = true
    console.error(error)
  }
}

onMounted(() => {
  sizeObserver.observe(canvas.value)
  visibilityObserver.observe(canvas.value)
  const { signal } = lifetime
  document.addEventListener('visibilitychange', syncVisibility, { signal })
  motion.addEventListener('change', () => {
    finishEntrance()
    playing = !motion.matches
    turn = null
    hold(1500)
  }, { signal })
  start()
})

onBeforeUnmount(() => {
  lifetime.abort()
  sizeObserver.disconnect()
  visibilityObserver.disconnect()
  stop()
})
</script>

<template>
  <button
    class="shiba-turntable"
    type="button"
    :aria-label="failed ? '重新加载柴犬模型' : '卷尾柴犬字符模型。拖动、点击或按方向键转动，空格暂停或继续，Home 回到正面。'"
    @pointerdown="onPress"
    @pointermove="drag"
    @pointerup="release"
    @pointercancel="release"
    @lostpointercapture="release"
    @click="onClick"
    @keydown="onKey"
  >
    <canvas ref="canvas" width="418" height="243" aria-hidden="true"></canvas>
    <span v-if="failed">模型加载失败，点击重试</span>
  </button>
</template>

<style scoped>
.shiba-turntable {
  display: block;
  position: relative;
  width: 100%;
  padding: 0;
  background: transparent;
  touch-action: pinch-zoom;
  cursor: grab;
}

.shiba-turntable:active {
  cursor: grabbing;
}

canvas {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1.72;
  pointer-events: none;
}

span {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--terminal-text);
  font-size: 12px;
}
</style>
