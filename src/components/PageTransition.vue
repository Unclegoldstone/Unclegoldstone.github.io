<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { pageTransition as config } from '../transitions/config.js'
import { worldLocations, worldRoutes, worldJourney } from '../transitions/routes.js'
import PortalGate from './PortalGate.vue'
import smithyUrl from '../assets/transitions/works-smithy.png'
import observatoryUrl from '../assets/transitions/knowledge-observatory.png'
import portalUrl from '../assets/transitions/playground-portal.webp'
import mapUrl from '../assets/transitions/world-map-red-blog-roof.png'
import sheetUrl from '../assets/transitions/traveler-walk.png'

const visible = ref(false), mode = ref('map'), progress = ref(0), small = ref(false), waitingAssets = ref(false)
const source = ref('home'), target = ref('blog'), activePaths = ref(null), overlay = ref(null)
const x = ref(1078), y = ref(516), row = ref(2), frame = ref(1)
const sheetWidth = ref(1254), sheetHeight = ref(1254)
const names = Object.fromEntries(Object.entries(worldLocations).map(([id, value]) => [id, value.name]))
const journey = computed(() => worldJourney(source.value, target.value))
const inactiveRoutes = computed(() => worldRoutes.filter(route => !journey.value.some(leg => leg.id === route.id)))
const portal = worldLocations.playground.icon
const portalDepth = ref(0)
// Light quickly on entry, then use the whole emergence to fade back to bare stone.
const runeLight = computed(() => source.value === 'playground' ? portalDepth.value : Math.min(1, portalDepth.value * 4))
const portalTrip = computed(() => source.value === 'playground' || target.value === 'playground')
const landmarks = [
  { id: 'works', ...worldLocations.works.icon, url: smithyUrl },
  { id: 'knowledge', ...worldLocations.knowledge.icon, url: observatoryUrl },
]
const spriteViewBox = computed(() => `${frame.value * sheetWidth.value / 4} ${row.value * sheetHeight.value / 4} ${sheetWidth.value / 4} ${sheetHeight.value / 4}`)
const travelerSize = computed(() => small.value ? 160 : 96)
// The walk sprite is anchored at its feet. Draw it into the centre of the vortex.
const travelerTransform = computed(() => {
  const depth = portalDepth.value
  if (!depth) return undefined
  const cx = portal.x + portal.width / 2, cy = portal.y + portal.height * 0.58
  return `translate(${cx} ${cy}) scale(${1 - depth}) translate(${-cx} ${-cy})`
})
let animation, fallbackTimer, assetRequest, assetsReady = false, savedOverflow = '', previousFocus, navigationId = 0
const directory = new URL('./', location.href).pathname
const app = () => document.querySelector('#app')

function pageFor(url) {
  if (url.origin !== location.origin) return null
  if (url.pathname === `${directory}blog.html`) return 'blog'
  if (url.pathname === `${directory}works.html`) return 'works'
  if (url.pathname === `${directory}knowledge.html`) return 'knowledge'
  if (url.pathname === `${directory}playground.html`) return 'playground'
  if (url.pathname === directory || url.pathname === `${directory}index.html`) return 'home'
  return null
}
// Warm map images on navigation intent, rather than on every page's first load.
function warmAssets() {
  if (!assetRequest) {
    const map = new Image(), sheet = new Image()
    const landmarkImages = [...landmarks.map(landmark => landmark.url), portalUrl].map(url => {
      const image = new Image()
      image.src = url
      return image
    })
    map.src = mapUrl; sheet.src = sheetUrl
    assetRequest = Promise.all([map.decode(),sheet.decode(),...landmarkImages.map(image => image.decode())]).then(()=>{
      sheetWidth.value=sheet.naturalWidth; sheetHeight.value=sheet.naturalHeight; assetsReady=true
      return true
    }).catch(()=>{assetRequest=null;return false})
  }
  return assetRequest
}
function navigationIntent(event) {
  if (config.style !== 'map' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const link=event.target instanceof Element?event.target.closest('a[href]'):null
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
  const from=pageFor(new URL(location.href)),to=pageFor(new URL(link.href,location.href))
  if (from && to && from!==to) warmAssets()
}
function reset() {
  navigationId++
  waitingAssets.value = false
  cancelAnimationFrame(animation)
  clearTimeout(fallbackTimer)
  if (visible.value) {
    document.body.style.overflow = savedOverflow
    if (app()) { app().inert = false; app().removeAttribute('aria-busy') }
    previousFocus?.focus({ preventScroll: true })
  }
  visible.value = false
}
function navigate(url) {
  // 原始 URL（含文章或首页锚点）完整保留。
  location.assign(url.href)
}
async function handleClick(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self') || link.dataset.transition === 'none') return
  const url = new URL(link.href, location.href)
  const from = pageFor(new URL(location.href)), to = pageFor(url)
  if (!from || !to || from === to || !['map', 'fade'].includes(config.style)) return
  event.preventDefault()
  if (visible.value) return
  const request = ++navigationId
  source.value = from; target.value = to
  portalDepth.value = from === 'playground' ? 1 : 0
  progress.value = 0
  mode.value = config.style === 'map' && journey.value.length && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'map' : 'fade'
  waitingAssets.value = mode.value === 'map' && !assetsReady
  savedOverflow = document.body.style.overflow
  previousFocus = document.activeElement
  visible.value = true
  document.body.style.overflow = 'hidden'
  if (app()) { app().inert = true; app().setAttribute('aria-busy', 'true') }
  // 若动画意外中断，也不会把用户留在遮罩上。
  const portalMs = portalTrip.value ? config.portalMs : 0
  const totalMs = config.durationMs + portalMs
  fallbackTimer = setTimeout(() => navigate(url), totalMs + 8300)
  await nextTick()
  overlay.value?.focus({ preventScroll: true })
  if (mode.value === 'map' && !assetsReady) {
    let timeout
    const ready = await Promise.race([warmAssets(),new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),8000)})])
    clearTimeout(timeout)
    if (request !== navigationId) return
    waitingAssets.value=false
    if (!ready) mode.value='fade'
    await nextTick()
  }
  if (mode.value === 'fade') {
    clearTimeout(fallbackTimer)
    fallbackTimer = setTimeout(() => navigate(url), 120)
    return
  }
  clearTimeout(fallbackTimer)
  fallbackTimer = setTimeout(() => navigate(url), totalMs + 300)
  // Measure once so crossing the gate doesn't reset the walking speed or gait.
  let totalLength = 0
  const legs = journey.value.map(({ reverse }, index) => {
    const path = activePaths.value.children[index]
    const start = totalLength, length = path.getTotalLength()
    totalLength += length
    return { path, start, length, reverse }
  })
  const walkStart = config.openingMs + (from === 'playground' ? portalMs : 0)
  const duration = Math.max(1, config.durationMs - config.openingMs - config.arrivalMs)
  const started = performance.now()
  function tick(now) {
    const elapsed = now - started
    const t = Math.max(0, Math.min(1, (elapsed - walkStart) / duration))
    if (portalMs) {
      const timeInPortal = from === 'playground' ? walkStart - elapsed : elapsed - walkStart - duration
      const f = Math.max(0, Math.min(1, timeInPortal / portalMs))
      portalDepth.value = f * f * (3 - 2 * f)
    }
    const travelled = totalLength * t
    const { path, start, length, reverse } = legs.find(leg => travelled <= leg.start + leg.length)
    const distance = reverse ? length - (travelled - start) : travelled - start
    const p = path.getPointAtLength(distance)
    const q = path.getPointAtLength(Math.max(0, Math.min(length, distance + (reverse ? -3 : 3))))
    const dx = q.x - p.x, dy = q.y - p.y
    x.value = Math.round(p.x); y.value = Math.round(p.y)
    if (Math.abs(dx) + Math.abs(dy) > 0.01) row.value = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0)
    frame.value = t === 0 || t === 1 ? 1 : Math.floor((elapsed - walkStart) / 1000 * config.walkFps) % 4
    progress.value = portalMs ? Math.min(1, elapsed / (totalMs - config.arrivalMs)) : t
    if (elapsed >= totalMs) { clearTimeout(fallbackTimer); navigate(url) }
    else animation = requestAnimationFrame(tick)
  }
  // 首次绘制立即定位在当前地点，避免返回时闪到路线另一端。
  tick(started)
}
function resize() { small.value = innerWidth < 720 || innerHeight < 500 }
function restoreFromHistory(event) { if (event.persisted) reset() }
onMounted(() => {
  resize()
  document.addEventListener('click', handleClick)
  document.addEventListener('pointerover',navigationIntent)
  document.addEventListener('focusin',navigationIntent)
  window.addEventListener('resize', resize)
  window.addEventListener('pageshow', restoreFromHistory)
})
onBeforeUnmount(() => {
  reset()
  document.removeEventListener('click', handleClick)
  document.removeEventListener('pointerover',navigationIntent)
  document.removeEventListener('focusin',navigationIntent)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pageshow', restoreFromHistory)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" ref="overlay" class="world-transition" :class="`world-transition--${mode}`" tabindex="-1" role="status" aria-live="polite" :aria-label="`正在从${names[source]}前往${names[target]}`">
      <template v-if="mode === 'map'">
        <div class="world-transition__heading"><span>GOLDSTONE / WORLD MAP</span><p>{{ names[source] }} <b aria-hidden="true">→</b> {{ names[target] }}</p></div>
        <div class="world-transition__stage">
        <p v-if="waitingAssets" class="world-transition__loading" role="status">正在展开地图…</p><svg v-else class="world-transition__map" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid meet" :data-route="journey.map(leg => leg.id).join(' ')" :data-from="source" :data-to="target" :style="{ '--opening-duration': `${config.openingMs}ms` }" aria-hidden="true">
          <image :href="mapUrl" width="1672" height="941" />
          <path v-for="route in inactiveRoutes" :key="route.id" :d="route.path" fill="none" stroke="#986438" stroke-width="4" stroke-dasharray="12 11" opacity="0.45" />
          <g ref="activePaths" fill="none" stroke="#986438" stroke-width="5" stroke-dasharray="12 11">
            <path v-for="leg in journey" :key="leg.id" :d="leg.path" />
          </g>
          <image v-for="landmark in landmarks" :key="landmark.id" :href="landmark.url" :x="landmark.x" :y="landmark.y" :width="landmark.width" :height="landmark.height" :data-landmark="landmark.id" />
          <PortalGate v-bind="portal" data-landmark="playground" :light="runeLight" />
          <g :transform="travelerTransform">
            <svg :x="x - travelerSize / 2" :y="y - travelerSize * 15 / 16" :width="travelerSize" :height="travelerSize" :viewBox="spriteViewBox" preserveAspectRatio="xMidYMid meet" overflow="hidden" class="world-transition__traveler">
              <image :href="sheetUrl" :width="sheetWidth" :height="sheetHeight" />
            </svg>
          </g>
        </svg>
        </div>
        <div class="world-transition__footer"><span>{{ waitingAssets ? '正在准备前往下一个角落' : progress < 1 ? '沿着像素小路，去下一个角落' : '已经抵达，即将展开新的故事' }}</span><div class="world-transition__progress"><i :style="{ transform: `scaleX(${progress})` }"></i></div></div>
      </template>
    </div>
  </Teleport>
</template>

<style scoped>
.world-transition{--transition-bg:#142527;--transition-text:#e9e2cf;--transition-muted:#aebba9;--transition-accent:#b8da86;--transition-track:#3d5148;position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;box-sizing:border-box;height:100%;height:100dvh;background:var(--transition-bg);color:var(--transition-text);outline:none;padding:max(20px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));cursor:progress;isolation:isolate}
.world-transition__heading{text-align:center;flex-shrink:0}.world-transition__heading>span{font:10px Consolas,monospace;letter-spacing:3px;color:var(--transition-accent)}.world-transition__heading p{font-size:20px;margin:12px 0 0}.world-transition__heading b{font-weight:400;color:var(--transition-accent);margin:0 14px}
.world-transition__stage{display:flex;align-items:center;justify-content:center;flex:0 1 auto;width:min(1100px,100%);aspect-ratio:1672/941;max-height:calc(100vh - 180px);max-height:calc(100dvh - 180px);min-width:0;min-height:0}
.world-transition__map{display:block;width:100%;height:100%;min-width:0;min-height:0;flex:none;overflow:hidden;margin:0;animation:unroll var(--opening-duration,160ms) ease-out both}
.world-transition__traveler{image-rendering:pixelated}.world-transition__footer{text-align:center;flex-shrink:0;font-size:12px;color:var(--transition-muted)}.world-transition__progress{width:180px;height:4px;background:var(--transition-track);margin:16px auto 0}.world-transition__progress i{height:100%;display:block;background:var(--transition-accent);transform-origin:left}
:global(html[data-theme='light'] .world-transition){--transition-bg:#f1efe5;--transition-text:#263a32;--transition-muted:#576b5c;--transition-accent:#476736;--transition-track:#c5cbbc}
.world-transition__loading{display:grid;place-items:center;width:100%;height:100%;margin:0;color:var(--transition-muted);font-size:13px}
.world-transition--fade{animation:appear .12s ease-out both}
@keyframes unroll{from{clip-path:inset(0 48%)}to{clip-path:inset(0)}}@keyframes appear{from{opacity:0}to{opacity:1}}
@media(max-width:599px){.world-transition{padding-right:max(12px,env(safe-area-inset-right));padding-left:max(12px,env(safe-area-inset-left))}.world-transition__heading p{font-size:18px}.world-transition__footer{font-size:11px;padding:0 4px}}
@media(prefers-reduced-motion:reduce){.world-transition{animation:none}}
</style>
