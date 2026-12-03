<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { knowledgeIntroCopy } from '../data/knowledgeIntro.js'
import { createRotatingText } from '../lib/knowledgeRotatingText.js'
import { tokenizeCpp } from '../lib/knowledgeCppText.js'

const props = defineProps({ light: Boolean })
const copy = computed(() => knowledgeIntroCopy[props.light ? 'light' : 'dark'])
const titleElement = ref(null)
const state = ref({ text: copy.value.lines[0], visibleText: '', phase: 'typing' })
const reducedMotion = ref(false), pageVisible = ref(true), inView = ref(true)
const sweeping = ref(false), litTerm = ref('')
const canRun = computed(() => pageVisible.value && inView.value)
const canAnimate = computed(() => canRun.value && !reducedMotion.value)
const fixedTokens = computed(() => tokenizeCpp(copy.value.title))
const visibleTokens = computed(() => {
  let remaining = state.value.visibleText.length
  return tokenizeCpp(state.value.text).flatMap(token => {
    if (remaining <= 0) return []
    const text = token.text.slice(0, remaining)
    remaining -= text.length
    return [{ ...token, text }]
  })
})
const descriptionTokens = computed(() => props.light
  ? copy.value.description.split(/(绘图|推演)/).map(text => ({ text, term: ['绘图', '推演'].includes(text) }))
  : tokenizeCpp(copy.value.description.trimEnd()).map(token => ({ ...token, term: token.kind === 'function' && ['explore', 'connect'].includes(token.text) })))
const headingLabel = computed(() => `${copy.value.title} ${state.value.text}……`)
const codeClass = token => token.kind ? `ki-code-${token.kind}` : undefined
let rotation, preference, observer, sweepWait, sweepEnd, termTimer, swept = false

function clearSweep() {
  clearTimeout(sweepWait); clearTimeout(sweepEnd)
  sweepWait = sweepEnd = null
  sweeping.value = false
}
function scheduleSweep() {
  if (!canAnimate.value || state.value.phase !== 'holding' || sweepWait != null || swept) return
  sweepWait = setTimeout(() => {
    sweepWait = null; swept = true; sweeping.value = true
    sweepEnd = setTimeout(() => { sweeping.value = false; sweepEnd = null }, 760)
  }, 1600)
}
function updateState(next) {
  const changed = next.phase !== state.value.phase || next.text !== state.value.text
  state.value = next
  if (changed) { clearSweep(); swept = false; scheduleSweep() }
}
function syncMotion() {
  rotation?.setRunning(canRun.value)
  rotation?.setReducedMotion(reducedMotion.value)
  if (!canAnimate.value) clearSweep()
  else scheduleSweep()
}
function syncVisibility() { pageVisible.value = !document.hidden; syncMotion() }
function syncPreference() { reducedMotion.value = preference.matches; syncMotion() }
function highlightTerm(event, token) {
  if (!token.term || !['touch', 'pen'].includes(event.pointerType)) return
  clearTimeout(termTimer); litTerm.value = token.text
  termTimer = setTimeout(() => { litTerm.value = '' }, 1400)
}
watch(() => props.light, () => {
  clearSweep(); clearTimeout(termTimer); litTerm.value = ''; swept = false
  rotation?.setLines(copy.value.lines)
  syncMotion()
})
onMounted(() => {
  preference = matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = preference.matches
  pageVisible.value = !document.hidden
  rotation = createRotatingText({ lines: copy.value.lines, onUpdate: updateState })
  syncMotion()
  preference.addEventListener('change', syncPreference)
  document.addEventListener('visibilitychange', syncVisibility)
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(([entry]) => { inView.value = entry.isIntersecting; syncMotion() })
    observer.observe(titleElement.value)
  }
})
onBeforeUnmount(() => {
  rotation?.dispose(); clearSweep(); clearTimeout(termTimer)
  observer?.disconnect()
  preference?.removeEventListener('change', syncPreference)
  document.removeEventListener('visibilitychange', syncVisibility)
})
</script>

<template>
  <h1 ref="titleElement" id="intro-title" class="knowledge-intro-title" :class="{ 'is-dark': !light, 'motion-paused': !canAnimate }" :aria-label="headingLabel">
    <span class="ki-title-line ki-fixed" aria-hidden="true"><template v-if="light">{{ copy.title }}</template><template v-else><span v-for="(token, index) in fixedTokens" :key="index" :class="codeClass(token)">{{ token.text }}</span></template></span>
    <span class="ki-title-line ki-rotating" :data-phase="state.phase" aria-hidden="true">
      <span class="ki-reserve"><span v-for="text in copy.lines" :key="text" class="ki-reserve-sentence"><span class="ki-reserve-word">{{ text }}</span><span class="ki-ellipsis-space"></span></span></span>
      <span class="ki-current"><span class="ki-word" :class="{ 'is-sweeping': sweeping }" :data-text="state.text"><template v-if="light">{{ state.visibleText }}</template><template v-else><span v-for="(token, index) in visibleTokens" :key="index" :class="codeClass(token)">{{ token.text }}</span></template></span><span class="ki-dots"><i v-for="dot in 3" :key="dot"></i></span></span>
    </span>
  </h1>
  <p class="ki-description" :class="{ 'is-dark': !light }"><span v-for="(token, index) in descriptionTokens" :key="index" :class="[codeClass(token), { 'ki-hover-term': token.term, 'is-lit': token.term && litTerm === token.text }]" :tabindex="token.term ? 0 : undefined" @pointerup="highlightTerm($event, token)">{{ token.text }}</span></p>
</template>

<style scoped>
.knowledge-intro-title{--ki-scan:#a6dcdf;--ki-scan-soft:#94c9cf20;font-size:clamp(30px,2.9vw,43px);font-weight:600;line-height:1.55;letter-spacing:1px;margin:18px 0 19px}
.knowledge-intro-title:not(.is-dark){--ki-scan:#658c40;--ki-scan-soft:#658c4020}
.knowledge-intro-title.is-dark{font-family:Consolas,'Cascadia Mono','Courier New',monospace;font-size:clamp(25px,2.7vw,39px);letter-spacing:0;line-height:1.6}
.ki-title-line{display:block}.ki-fixed{color:var(--accent)}
.ki-rotating{position:relative;min-height:1.55em}
.ki-reserve{display:grid;visibility:hidden;pointer-events:none}
.ki-reserve-sentence{grid-area:1/1;min-width:0}
.ki-word,.ki-reserve-word{display:inline-block;max-width:calc(100% - .86em);vertical-align:baseline;overflow-wrap:anywhere}
.ki-ellipsis-space{display:inline-block;width:.86em}
.ki-current{position:absolute;inset:0;opacity:1;transform:translateY(0);transition:opacity .2s,transform .2s}
.ki-rotating[data-phase=exiting] .ki-current{opacity:0;transform:translateY(-.4em)}
.ki-rotating[data-phase=entering] .ki-current{opacity:0;transform:translateY(.4em);transition:none}
.ki-word{position:relative;isolation:isolate}
.ki-word.is-sweeping::after{content:attr(data-text);position:absolute;inset:0;color:var(--ki-scan);white-space:nowrap;pointer-events:none;animation:ki-pixel-sweep 720ms steps(14,end) both}
.ki-word.is-sweeping::before{content:'';position:absolute;inset:5px -2px 1px;z-index:-1;background:var(--ki-scan-soft);pointer-events:none;animation:ki-pixel-sweep 720ms steps(14,end) both}
@keyframes ki-pixel-sweep{from{clip-path:polygon(-28% 0,-14% 0,-14% 25%,-7% 25%,-7% 65%,-14% 65%,-14% 100%,-28% 100%,-28% 75%,-35% 75%,-35% 35%,-28% 35%)}to{clip-path:polygon(128% 0,142% 0,142% 25%,149% 25%,149% 65%,142% 65%,142% 100%,128% 100%,128% 75%,121% 75%,121% 35%,128% 35%)}}
.ki-dots{display:inline-flex;align-items:flex-end;gap:.1em;margin-left:.12em;vertical-align:baseline;white-space:nowrap;letter-spacing:0}
.ki-dots i{display:block;flex:0 0 .18em;width:.18em;height:.18em;background:var(--accent);box-shadow:1px 1px var(--shadow);pointer-events:none;opacity:.18;animation:ki-dot-blink 1.8s steps(1,end) infinite}
.ki-dots i:nth-child(2){animation-delay:.6s}.ki-dots i:nth-child(3){animation-delay:1.2s}
@keyframes ki-dot-blink{0%,27%{opacity:1}28%,100%{opacity:.18}}
.motion-paused .ki-current{transition:none}.motion-paused .ki-dots i{animation:none;opacity:.65}
.ki-description{color:var(--muted);font-size:16px;line-height:1.95;max-width:32em}
.ki-description.is-dark{font-family:Consolas,'Cascadia Mono','Courier New',monospace;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere}
.is-dark .ki-code-keyword{color:#c7a3df}.is-dark .ki-code-type{color:#a3d4d6}.is-dark .ki-code-function{color:#e5c584}.is-dark .ki-code-variable{color:var(--text)}.is-dark .ki-code-punctuation{color:#a8b9ac}.is-dark .ki-code-number{color:#d7a47e}
.ki-description.is-dark .ki-code-variable{color:var(--muted)}
.ki-hover-term{position:relative;display:inline-block;white-space:nowrap;color:var(--text);outline-offset:4px;cursor:default;transition:color .16s,background-color .16s}
.ki-hover-term::after{content:'';position:absolute;left:0;right:0;bottom:.02em;height:3px;background:repeating-linear-gradient(90deg,var(--accent) 0 4px,transparent 4px 7px);opacity:0;transform:translateY(2px);transition:opacity .16s,transform .16s;pointer-events:none}
.ki-description .ki-hover-term:hover,.ki-description .ki-hover-term:focus-visible,.ki-description .ki-hover-term.is-lit{color:var(--accent);background:#b8da8616}
.ki-description:not(.is-dark) .ki-hover-term:hover,.ki-description:not(.is-dark) .ki-hover-term:focus-visible,.ki-description:not(.is-dark) .ki-hover-term.is-lit{background:#47673614}
.ki-hover-term:hover::after,.ki-hover-term:focus-visible::after,.ki-hover-term.is-lit::after{opacity:1;transform:translateY(0)}.ki-hover-term:focus-visible{outline:1px dashed var(--accent)}
@media(max-width:720px){.knowledge-intro-title{font-size:clamp(27px,7.8vw,34px)}.knowledge-intro-title.is-dark{font-size:clamp(21px,6.5vw,28px)}}
@media(max-width:360px){.ki-description.is-dark{font-size:13px}}
@media(prefers-reduced-motion:reduce){.ki-current,.ki-hover-term,.ki-hover-term::after{transition:none}.ki-dots i{animation:none;opacity:.65}.ki-word.is-sweeping::before,.ki-word.is-sweeping::after{display:none}}
</style>
