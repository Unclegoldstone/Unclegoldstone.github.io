<script setup>
import { computed, ref } from 'vue'
import PageTransition from './components/PageTransition.vue'
import SubpageHeader from './components/SubpageHeader.vue'
import PortalGate from './components/PortalGate.vue'
import PlaygroundArcade from './components/PlaygroundArcade.vue'
import PlaygroundCard from './components/PlaygroundCard.vue'
import { useTheme } from './composables/useTheme.js'
import { experiences } from './data/playground.js'

const { light, toggleTheme } = useTheme()
const category = ref('全部')
const categories = ['全部', ...new Set(experiences.map(item => item.category))]
const visible = computed(() => category.value === '全部'
  ? experiences
  : experiences.filter(item => item.category === category.value))
</script>

<template>
  <PageTransition />
  <SubpageHeader current="playground" :light="light" @toggle-theme="toggleTheme" />
  <main :class="{ light }">
    <section class="intro" aria-labelledby="intro-title">
      <PlaygroundArcade :light="light">
        <p class="eyebrow">
          <svg viewBox="0 0 24 16" aria-hidden="true">
            <path fill="currentColor" fill-rule="evenodd" d="M4 0h16v2h2v4h2v8h-2v2h-4v-2h-2v-2H8v2H6v2H2v-2H0V6h2V2h2zM6 4v2H4v2h2v2h2V8h2V6H8V4zm9 3v2h2V7zm3-3v2h2V4z" />
          </svg>
          PLAYGROUND
        </p>
        <h1 id="intro-title">创意体验室</h1>
        <p class="description">一些突发奇想，一些有趣的尝试。<br>欢迎体验我的奇思妙想。</p>
      </PlaygroundArcade>
    </section>

    <section aria-labelledby="collection-title">
      <div class="section-heading">
        <h2 id="collection-title">互动作品</h2>
        <span aria-live="polite">{{ String(visible.length).padStart(2, '0') }}</span>
      </div>
      <div v-if="categories.length > 2" class="filters" role="group" aria-label="按作品分类筛选">
        <button v-for="item in categories" :key="item" :aria-pressed="category === item" @click="category = item">
          {{ item }}
        </button>
      </div>
      <div class="collection" :class="{ grid: experiences.length >= 3 }">
        <PlaygroundCard v-for="item in visible" :key="item.href" :item="item" />
      </div>
    </section>

    <footer>
      <span>© {{ new Date().getFullYear() }} GOLDSTONE</span>
      <a href="./index.html"><PortalGate class="gate" />返回小站入口</a>
    </footer>
  </main>
</template>

<style scoped>
:global(body) { margin: 0; font-family: 'Microsoft YaHei', 'PingFang SC', system-ui, sans-serif }
main {
  --bg: #11191b;
  --panel: #172022;
  --text: #e0e6dc;
  --muted: #a0afa6;
  --line: #30403d;
  --accent: #b8da86;
  --soft: #bdd1ad;
  --glow: #b8da8612;
  box-sizing: border-box;
  max-width: 1256px;
  margin: auto;
  padding: 0 28px;
  color: var(--text);
}
main.light {
  --bg: #f1efe5;
  --panel: #e7e8dc;
  --text: #263a32;
  --muted: #576b5c;
  --line: #c5cbbc;
  --accent: #476736;
  --soft: #4b6641;
  --glow: #47673617;
  --tv-shadow: 0 18px 35px #514c3529;
}
h1, h2, p { margin: 0 }
.eyebrow {
  display: flex;
  align-items: center;
  gap: 12px;
  font: bold 12px/1 Consolas, monospace;
  letter-spacing: 2.5px;
  color: var(--accent);
}
.eyebrow svg { width: 24px; height: 16px }
h1 { margin: 16px 0; font-size: clamp(36px, 4vw, 50px); font-weight: 600; letter-spacing: .07em; line-height: 1.35 }
.description { color: var(--muted); font-size: 15px; line-height: 1.95 }
.section-heading { display: flex; align-items: center; gap: 12px; margin-bottom: 20px }
.section-heading::after { content: ''; flex: 1; height: 1px; background: var(--line); margin-left: 8px }
h2 { font-size: 21px; font-weight: 500; letter-spacing: .05em }
.section-heading span { font: 13px Consolas, monospace; color: var(--accent) }
.filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px }
button { font: inherit; font-size: 13px; color: var(--muted); background: none; padding: 9px 16px; border: 1px solid var(--line); cursor: pointer }
button:hover { border-color: var(--accent) }
button[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: var(--bg) }
button:focus-visible, a:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px }
.collection { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px }
.grid { grid-template-columns: repeat(3, minmax(0, 1fr)) }
footer {
  margin-top: clamp(36px, 5vh, 64px);
  padding: 18px 0 24px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--muted);
  font: 11px Consolas, monospace;
  letter-spacing: 1px;
}
footer a { display: flex; align-items: center; gap: 8px; color: inherit; font: 12px 'Microsoft YaHei', sans-serif; text-decoration: none }
footer a:hover { color: var(--accent) }
.gate { display: block; width: 30px; height: 30px }
@media (min-width: 1041px) and (max-height: 900px) {
  main { max-width: clamp(1040px, 150vh - 94px, 1256px) }
  h1 { font-size: clamp(40px, 6vh, 50px); margin: 10px 0 }
  .description { line-height: 1.8 }
}
@media (max-width: 1000px) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)) }
}
@media (max-width: 720px) {
  main { padding: 0 18px }
  .eyebrow { font-size: 10px; gap: 9px }
  .eyebrow svg { width: 20px; height: 14px }
  h1 { font-size: 32px; margin: 10px 0 8px }
  .description { font-size: 13px; line-height: 1.8 }
  .section-heading { margin-bottom: 14px }
  h2 { font-size: 18px }
  .grid { grid-template-columns: minmax(0, 1fr) }
  footer { font-size: 10px; letter-spacing: 0; margin-top: 28px; padding: 12px 0 18px }
  .gate { width: 25px; height: 25px }
}
</style>
