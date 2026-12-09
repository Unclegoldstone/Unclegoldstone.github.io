<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { mountWorksEye } from '../lib/worksEye.js'

const props = defineProps({ light: Boolean })
const canvas = ref(null)
let eye

onMounted(() => {
  eye = mountWorksEye(canvas.value, props.light)
})

watch(() => props.light, light => eye?.setLight(light), { flush: 'post' })
onBeforeUnmount(() => eye?.dispose())
</script>

<template>
  <figure class="works-eye-terminal" :class="{ 'works-eye-terminal--light': light }">
    <div class="terminal-bar" aria-hidden="true">
      <span><b>&gt;_</b>./eye --follow</span>
    </div>
    <div class="terminal-screen">
      <canvas
        ref="canvas"
        width="418"
        height="243"
        role="img"
        :aria-label="light ? '蓝色虹膜、黑色眼白和白色瞳孔的字符眼睛，视线随鼠标移动' : '绯红色字符眼睛，视线随鼠标移动'"
      ></canvas>
    </div>
  </figure>
</template>

<style scoped>
.works-eye-terminal {
  --eye-background: #080609;
  --terminal-border: var(--line);
  --terminal-bar: var(--panel);
  --terminal-text: var(--text);
  --terminal-accent: var(--accent);
  --terminal-shadow: #07101344;
  margin: 0;
  min-width: 0;
  border: 1px solid var(--terminal-border);
  background: var(--eye-background);
  box-shadow: 6px 6px var(--terminal-shadow);
}

.works-eye-terminal--light {
  --eye-background: #f1efe5;
  --terminal-border: #bec7b3;
  --terminal-bar: #e7e8dc;
  --terminal-text: #263a32;
  --terminal-accent: #38562f;
  --terminal-shadow: #576b5c2c;
}

.terminal-bar {
  display: flex;
  align-items: center;
  min-height: 38px;
  padding: 0 11px;
  border-bottom: 1px solid var(--terminal-border);
  background: var(--terminal-bar);
  color: var(--terminal-text);
  font: 12px/1.2 Consolas, 'Courier New', monospace;
}

.terminal-bar b {
  margin-right: 8px;
  color: var(--terminal-accent);
}

.terminal-screen {
  position: relative;
}

.terminal-screen::after {
  --vignette: color-mix(in srgb, var(--eye-background) 48%, transparent);
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, var(--vignette), transparent 14% 84%, var(--vignette)),
    linear-gradient(var(--vignette), transparent 14% 79%, var(--vignette));
  content: '';
  pointer-events: none;
}

canvas {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1.72;
}
</style>
