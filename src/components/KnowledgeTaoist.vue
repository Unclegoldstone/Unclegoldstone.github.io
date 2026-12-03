<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { createKnowledgeTaoist } from '../lib/knowledgeTaoist.js'
import { createKnowledgeScenery } from '../lib/knowledgeScenery.js'
import taoistUrl from '../assets/knowledge-taoist/taoist.png'
import swordUrl from '../assets/knowledge-taoist/sword.png'
import talismansUrl from '../assets/knowledge-taoist/talismans.png'
import environmentUrl from '../assets/knowledge-taoist/light-props.png'
import mirrorUrl from '../assets/knowledge-taoist/ritual-mirror-v3.png'
import bannerUrl from '../assets/knowledge-taoist/command-banner-v2.png'
import whiskUrl from '../assets/knowledge-taoist/fly-whisk-v1.png'
import bellUrl from '../assets/knowledge-taoist/sanqing-bell-v1.png'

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
    image.onerror = () => reject(new Error('Could not load knowledge Taoist artwork'))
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
    const [taoist, sword, papers, environment, mirror, banner, whisk, bell] = await Promise.all([
      loadImage(taoistUrl), loadImage(swordUrl), loadImage(talismansUrl),
      loadImage(environmentUrl), loadImage(mirrorUrl), loadImage(bannerUrl),
      loadImage(whiskUrl), loadImage(bellUrl),
    ])
    if (disposed) return
    animation = createKnowledgeTaoist(canvas.value, { taoist, sword, papers },
      createKnowledgeScenery(environment, true, { mirror, banner, whisk, bell }))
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
  <canvas ref="canvas" class="knowledge-taoist" width="600" height="330" aria-hidden="true"></canvas>
</template>

<style scoped>
.knowledge-taoist{position:absolute;inset:0;display:block;width:100%;height:100%;image-rendering:pixelated;pointer-events:none}
</style>
