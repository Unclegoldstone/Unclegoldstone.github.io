<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { createKnowledgeWizard } from '../lib/knowledgeWizard.js'
import { createKnowledgeScenery } from '../lib/knowledgeScenery.js'
import wizardUrl from '../assets/knowledge-wizard/wizard-silver.png'
import orbUrl from '../assets/knowledge-wizard/crystal-ball.png'
import runesUrl from '../assets/knowledge-wizard/runes.png'
import environmentUrl from '../assets/knowledge-wizard/dark-props.png'
import broomUrl from '../assets/knowledge-wizard/wizard-broom-v1.png'
import staffUrl from '../assets/knowledge-wizard/wizard-staff-v1.png'

const canvas = ref(null)
let disposed = false
let animation = null
let observer = null
let motionPreference = null
let inView = false
const images = []

function syncPlayback() {
  animation?.setRunning(inView && !document.hidden && !motionPreference?.matches)
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    images.push(image)
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not load knowledge wizard artwork'))
    image.src = source
  })
}

onMounted(async () => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionPreference.addEventListener('change', syncPlayback)
  document.addEventListener('visibilitychange', syncPlayback)
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      syncPlayback()
    })
    observer.observe(canvas.value)
  } else {
    inView = true
  }

  try {
    const [wizard, orb, runes, environment, broom, staff] = await Promise.all([
      loadImage(wizardUrl), loadImage(orbUrl), loadImage(runesUrl),
      loadImage(environmentUrl), loadImage(broomUrl), loadImage(staffUrl),
    ])
    if (disposed) return
    animation = createKnowledgeWizard(canvas.value, { wizard, orb, runes },
      createKnowledgeScenery(environment, false, { broom, staff }))
    syncPlayback()
  } catch (error) {
    if (!disposed) console.error(error)
  }
})

onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  motionPreference?.removeEventListener('change', syncPlayback)
  document.removeEventListener('visibilitychange', syncPlayback)
  animation?.dispose()
  animation = null
  for (const image of images) {
    image.onload = null
    image.onerror = null
    image.src = ''
  }
  images.length = 0
})
</script>

<template>
  <canvas ref="canvas" class="knowledge-wizard" width="600" height="330" aria-hidden="true"></canvas>
</template>

<style scoped>
.knowledge-wizard{position:absolute;inset:0;display:block;width:100%;height:100%;image-rendering:pixelated;pointer-events:none}
</style>
