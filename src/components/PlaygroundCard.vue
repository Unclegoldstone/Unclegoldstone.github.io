<script setup>
import { ref } from 'vue'

defineProps({ item: { type: Object, required: true } })
const previewing = ref(false)

function startPreview(event) {
  if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  previewing.value = true
}
</script>

<template>
  <a class="card" :href="item.href" :aria-label="`进入体验《${item.title}》`"
    @pointerenter="startPreview" @pointerleave="previewing = false"
    @focus="startPreview" @blur="previewing = false">
    <div class="cover">
      <img :src="item.cover" alt="" width="1440" height="720" loading="lazy">
      <video v-if="previewing && item.preview" :src="item.preview" :poster="item.cover"
        aria-hidden="true" autoplay muted loop playsinline @error="previewing = false"></video>
    </div>
    <div class="copy">
      <div class="tags">
        <span>{{ item.category }}</span>
        <span v-for="tag in item.tags" :key="tag">{{ tag }}</span>
      </div>
      <h3>{{ item.title }}</h3>
      <p>{{ item.description }}</p>
      <span class="enter">进入体验
        <svg viewBox="0 0 16 12" aria-hidden="true">
          <path fill="currentColor" d="M0 5h12V3h-2V1h2v2h2v2h2v2h-2v2h-2v2h-2V9h2V7H0Z" />
        </svg>
      </span>
    </div>
  </a>
</template>

<style scoped>
.card {
  display: grid;
  grid-template-columns: minmax(0, 56%) minmax(0, 1fr);
  color: inherit;
  text-decoration: none;
  background: var(--panel);
  border: 1px solid var(--line);
  transition: border-color .2s, box-shadow .2s;
}
.card:hover, .card:focus { border-color: var(--accent); box-shadow: 0 0 24px var(--glow) }
.card:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px }
.cover { position: relative; background: var(--bg); overflow: hidden }
.cover::before { content: ''; display: block; padding-top: 50% }
.cover img, .cover video { position: absolute; inset: 0; object-fit: cover; width: 100%; height: 100%; display: block }
.copy {
  padding: clamp(24px, 3.3vw, 48px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
}
.tags { display: flex; flex-wrap: wrap; gap: 8px; font-size: 11px; line-height: 1.4; color: var(--soft) }
.tags span { padding: 4px 8px; border: 1px solid var(--line) }
h3 { font-size: clamp(21px, 2vw, 27px); font-weight: 500; line-height: 1.4; margin: 18px 0 12px; letter-spacing: .03em }
p { margin: 0 0 26px; max-width: 29em; font-size: 14px; line-height: 1.9; color: var(--muted); text-wrap: balance }
.enter {
  display: inline-flex;
  gap: 24px;
  align-items: center;
  padding: 12px 20px;
  color: var(--bg);
  background: var(--accent);
  font-size: 14px;
  font-weight: 600;
}
.enter svg { width: 16px; height: 12px }
@media (prefers-reduced-motion: no-preference) {
  .enter svg { transition: transform .2s }
  .card:hover .enter svg, .card:focus .enter svg { transform: translateX(4px) }
}
.grid .card { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr }
.grid .copy { padding: 22px; justify-content: flex-start }
.grid h3 { font-size: 20px; margin: 14px 0 10px }
.grid p { font-size: 13px; margin-bottom: 20px }
.grid .enter { margin-top: auto }
@media (max-width: 960px) {
  .card { grid-template-columns: minmax(0, 51%) minmax(0, 1fr) }
  .copy { padding: 22px }
  h3 { margin: 14px 0 8px }
  p { font-size: 13px; margin-bottom: 18px }
}
@media (max-width: 720px) {
  .card { grid-template-columns: minmax(0, 1fr) }
  .copy, .grid .copy { padding: 20px }
  h3, .grid h3 { font-size: 19px }
  .enter { padding: 10px 16px; font-size: 13px }
}
</style>
