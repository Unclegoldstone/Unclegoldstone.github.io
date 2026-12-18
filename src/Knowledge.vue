<script setup>
import { ref, computed, shallowRef, nextTick, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import { useTheme } from './composables/useTheme.js'
import PageTransition from './components/PageTransition.vue'
import SubpageHeader from './components/SubpageHeader.vue'
import KnowledgeIntro from './components/KnowledgeIntro.vue'
import PixelCheeseIcon from './components/PixelCheeseIcon.vue'
import { knowledgeDomains, knowledgeErrors, loadKnowledgeField, loadKnowledgeEntry, getKnowledgeVisualization } from './data/knowledge.js'

const KnowledgeWizard = defineAsyncComponent(() => import('./components/KnowledgeWizard.vue'))
const KnowledgeTaoist = defineAsyncComponent(() => import('./components/KnowledgeTaoist.vue'))

const { light, toggleTheme } = useTheme()
const art = {}
const number = n => String(n).padStart(2, '0')
const domainId = ref(''), topic = ref(''), query = ref(''), entries = ref([])
const fieldLoading = ref(false), fieldError = ref('')
const drawerOpen = ref(false), small = ref(false), directory = ref(null), drawerButton = ref(null), main = ref(null), search = ref(null)
const aboutDialog = ref(null), entryDialog = ref(null), selectedEntry = ref(null), detail = ref(null), detailLoading = ref(false), detailError = ref(''), visualization = shallowRef(null)
let fieldVersion = 0, detailVersion = 0, previousFocus, savedOverflow = '', drawerFocus
const domain = computed(() => knowledgeDomains.find(item => item.id === domainId.value))
const totalTopics = knowledgeDomains.reduce((sum, item) => sum + item.topics.length, 0)
const totalEntries = knowledgeDomains.reduce((sum, item) => sum + item.count, 0)
const filteredEntries = computed(() => {
  const term = query.value.trim().toLowerCase()
  return entries.value.filter(item => (!topic.value || item.topic === topic.value) && `${item.title} ${item.description} ${item.tags.join(' ')}`.toLowerCase().includes(term))
})
const topicName = id => domain.value?.topics.find(item => item.id === id)?.name || id
const fieldHref = id => `#/field/${encodeURIComponent(id)}`
const hasFilters = computed(() => Boolean(topic.value || query.value.trim()))

async function loadField() {
  const request = ++fieldVersion
  const id = domainId.value
  entries.value = []; fieldError.value = ''
  if (!domain.value) { fieldLoading.value = false; return }
  fieldLoading.value = true
  try {
    const result = await loadKnowledgeField(id)
    if (request === fieldVersion) entries.value = result
  } catch {
    if (request === fieldVersion) fieldError.value = '这个领域暂时无法加载，请重试。'
  } finally {
    if (request === fieldVersion) fieldLoading.value = false
  }
}
async function syncRoute() {
  const wasDrawerOpen = drawerOpen.value
  closeEntry(); closeDrawer(false)
  const match = location.hash.match(/^#\/field\/([^/]+)$/)
  let nextId = ''
  try { nextId = decodeURIComponent(match?.[1] || '') } catch { /* Invalid route returns to overview. */ }
  domainId.value = knowledgeDomains.some(item => item.id === nextId) ? nextId : ''
  topic.value = ''; query.value = ''
  document.title = domain.value ? `${domain.value.name} · Goldstone 的知识观测站` : 'Vibe Knowledge · Goldstone 的知识观测站'
  const loading = loadField()
  await nextTick()
  if (wasDrawerOpen) main.value?.focus({ preventScroll: true })
  if (location.hash === '#/domains') document.querySelector('#domains')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  else window.scrollTo({ top: 0, behavior: 'instant' })
  await loading
}
function clearFilters() { topic.value = ''; query.value = '' }
function selectTopic(id) {
  topic.value = id; closeDrawer(false)
  nextTick(() => { main.value?.focus({ preventScroll: true }); document.querySelector('#knowledge')?.scrollIntoView({ behavior: 'smooth' }) })
}
function explore() {
  if (knowledgeDomains.length) location.hash = fieldHref(knowledgeDomains[Math.floor(Math.random() * knowledgeDomains.length)].id)
}
function backToTop() { closeDrawer(false); nextTick(() => main.value?.focus({ preventScroll: true })); window.scrollTo({ top: 0, behavior: 'smooth' }) }
function openDrawer() {
  drawerFocus = document.activeElement; drawerOpen.value = true
  savedOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'
  nextTick(() => directory.value?.querySelector('button,a')?.focus())
}
function closeDrawer(restoreFocus = true) {
  if (!drawerOpen.value) return
  drawerOpen.value = false; document.body.style.overflow = savedOverflow
  if (restoreFocus) nextTick(() => (drawerFocus || drawerButton.value)?.focus({ preventScroll: true }))
}
function resize() { small.value = innerWidth <= 720; if (!small.value) closeDrawer(false) }
function keyboard(event) {
  if (event.key === 'Escape' && drawerOpen.value) { event.preventDefault(); closeDrawer() }
  if (drawerOpen.value && event.key === 'Tab') {
    const targets = [...directory.value.querySelectorAll('a[href],button:not([disabled])')].filter(item => item.getClientRects().length)
    const first = targets[0], last = targets.at(-1)
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
  }
  if (event.key === '/' && domain.value && !entryDialog.value?.open && !aboutDialog.value?.open && !/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) && !event.target.isContentEditable) {
    event.preventDefault(); search.value?.focus()
  }
}
async function openEntry(entry) {
  closeDrawer(false)
  previousFocus = small.value ? drawerButton.value : document.activeElement
  selectedEntry.value = entry; detail.value = null; visualization.value = null
  await nextTick()
  if (!entryDialog.value.open) entryDialog.value.showModal()
  await loadDetail()
}
async function loadDetail() {
  const request = ++detailVersion, id = selectedEntry.value?.id
  if (!id) return
  detailLoading.value = true; detailError.value = ''
  try {
    const [body, component] = await Promise.all([loadKnowledgeEntry(id), getKnowledgeVisualization(id)])
    if (request !== detailVersion || !entryDialog.value?.open) return
    if (!body) throw new Error('Missing entry')
    detail.value = body; visualization.value = component
  } catch {
    if (request === detailVersion) detailError.value = '这个知识点暂时无法加载，请重试。'
  } finally {
    if (request === detailVersion) detailLoading.value = false
  }
}
function disposeDetail() {
  detailVersion++; selectedEntry.value = null; detail.value = null; visualization.value = null; detailLoading.value = false
}
function closeEntry() {
  if (entryDialog.value?.open) entryDialog.value.close()
  disposeDetail()
}
function entryClosed() { disposeDetail(); previousFocus?.focus({ preventScroll: true }) }
async function openAbout() { closeDrawer(false); await nextTick(); if (small.value) drawerButton.value?.focus(); aboutDialog.value.showModal() }
function jumpToHeading(id) {
  const heading = [...(entryDialog.value?.querySelectorAll('.knowledge-prose [id]') || [])].find(item => item.id === id)
  heading?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
function proseClick(event) {
  const href = event.target.closest('a')?.getAttribute('href')
  if (!href?.startsWith('#')) return
  event.preventDefault()
  try { jumpToHeading(decodeURIComponent(href.slice(1))) } catch { /* Ignore malformed anchors. */ }
}
let backdropPointerOrigin = null
function outsideDialog(event) {
  if (event.target !== event.currentTarget) return false
  const bounds = event.currentTarget.getBoundingClientRect()
  return event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom
}
function backdropPointerDown(event) { backdropPointerOrigin = outsideDialog(event) ? event.currentTarget : null }
function backdropClose(event) {
  const startedOutside = backdropPointerOrigin === event.currentTarget
  backdropPointerOrigin = null
  if (startedOutside && outsideDialog(event)) event.currentTarget.close()
}
onMounted(() => { resize(); syncRoute(); window.addEventListener('hashchange', syncRoute); window.addEventListener('resize', resize); document.addEventListener('keydown', keyboard) })
onBeforeUnmount(() => { fieldVersion++; closeEntry(); closeDrawer(false); window.removeEventListener('hashchange', syncRoute); window.removeEventListener('resize', resize); document.removeEventListener('keydown', keyboard) })
</script>

<template>
  <PageTransition />
  <a class="skip-link" href="#main" @click.prevent="main?.focus()">跳转到内容</a>
  <SubpageHeader current="knowledge" :light="light" :inert="small && drawerOpen" @toggle-theme="toggleTheme">
    <template #actions><button ref="drawerButton" class="icon-button mobile-directory" type="button" aria-label="打开知识目录" aria-controls="directory" :aria-expanded="drawerOpen" @click="openDrawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16"/></svg></button></template>
  </SubpageHeader>
  <div class="page-layout" id="top">
    <button v-if="small && drawerOpen" class="drawer-backdrop" aria-label="关闭知识目录" tabindex="-1" @click="closeDrawer()"></button>
    <aside ref="directory" class="directory" :class="{ 'drawer-open': drawerOpen }" id="directory" aria-label="知识目录" :inert="small && !drawerOpen" :role="small && drawerOpen ? 'dialog' : undefined" :aria-modal="small && drawerOpen ? true : undefined">
      <div class="directory-heading"><span class="eyebrow">THE KNOWLEDGE ATLAS</span><button class="icon-button" aria-label="关闭知识目录" @click="closeDrawer()">×</button></div>
      <h2>知识观测站<PixelCheeseIcon class="directory-cheese" /></h2>
      <button class="overview-link" @click="backToTop"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M4 10l6-6 6 6M4 2h12"/></svg><span>回到上方</span></button>
      <p class="directory-label">按领域探索</p>
      <div class="domain-tree"><p v-if="!knowledgeDomains.length" class="tree-load-state">暂未添加领域</p>
        <div v-for="item in knowledgeDomains" :key="item.id" class="tree-domain" :class="{active:domainId===item.id}">
          <a class="domain-link" :href="fieldHref(item.id)" :aria-current="domainId===item.id?'page':undefined" @click="closeDrawer(false)"><span class="tree-dot"></span><span>{{ item.name }}</span><small>{{ number(item.count) }}</small></a>
          <div v-if="domainId === item.id" class="tree-topics"><p v-if="fieldLoading" class="tree-load-state">正在加载条目…</p><p v-else-if="fieldError" class="tree-load-state">暂时未能加载条目</p><template v-else><div v-for="group in item.topics" :key="group.id" class="tree-topic-group"><button class="tree-topic" :class="{selected:topic===group.id}" @click="selectTopic(group.id)">{{ group.name }}</button><div class="tree-entries"><button v-for="entry in entries.filter(value=>value.topic===group.id)" :key="entry.id" @click="openEntry(entry)">{{ entry.title }}</button></div></div></template></div>
        </div>
      </div>
      <nav class="drawer-site-nav" aria-label="其他页面" @click="closeDrawer(false)">
        <a href="./index.html">小站首页</a>
        <a href="./works.html">我的作品</a>
        <a href="./blog.html">Blogs</a>
        <a href="./knowledge.html" aria-current="page">知识观测站</a>
        <a href="./playground.html">创意体验室</a>
      </nav>
      <button class="directory-bottom" @click="openAbout"><span aria-hidden="true">?</span> 关于这本知识手册</button>
    </aside>
    <main ref="main" id="main" tabindex="-1" :inert="small && drawerOpen">
      <div class="breadcrumb"><a href="./index.html">小站入口</a><i>/</i><a href="#/">Vibe Knowledge</a><template v-if="domain"><i>/</i><span>{{ domain.name }}</span></template><span class="breadcrumb-note">LEARN IT. SEE IT. MAKE IT CLICK.</span></div>
      <template v-if="!domain">
        <section class="intro" aria-labelledby="intro-title">
          <div class="intro-copy">
            <p class="eyebrow">VIBE KNOWLEDGE<span aria-hidden="true">/</span>知识观测站</p>
            <KnowledgeIntro :light="light" />
            <div v-if="knowledgeDomains.length" class="intro-actions"><a class="primary-button" href="#/domains"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4h6l1 2 1-2h6v12h-6l-1 1-1-1H3zM10 6v10"/></svg>从一个领域开始</a><button class="text-button" @click="explore">随便逛逛</button></div>
          </div>
          <div class="intro-art intro-art-placeholder" role="img" :aria-label="light ? '黄袍道士持桃木剑，八枚符箓上下悬浮，周围摆放令旗、经书香炉、拂尘和三清铃，右侧法镜轻轻浮动' : '银发星月法师双手围绕水晶球施法，十二枚符文上下浮动，左侧摆放扫帚、魔法书和水晶，右侧摆放水晶法杖与烛台'"><KnowledgeTaoist v-if="light" /><KnowledgeWizard v-else /></div>
          <div class="collection-stats" aria-label="知识库概览"><span><b>{{ number(knowledgeDomains.length) }}</b> 个领域</span><i></i><span><b>{{ number(totalTopics) }}</b> 个专题</span><i></i><span><b>{{ number(totalEntries) }}</b> 条知识</span><small>一份慢慢生长的知识手册</small></div>
        </section>
        <section class="domains-section" id="domains" aria-labelledby="domains-title"><div class="section-heading"><div><p class="eyebrow">EXPLORE BY FIELD</p><h2 id="domains-title">从好奇的地方出发</h2></div></div><div v-if="!knowledgeDomains.length" class="empty-state" role="status"><span aria-hidden="true">✦</span><h3>新的探索，正在酝酿。</h3><p>这里暂时还没有领域，等待下一次出发。</p></div><div v-else class="domain-cards"><a v-for="item in knowledgeDomains" :key="item.id" class="domain-card" :data-domain="item.id" :href="fieldHref(item.id)"><div class="domain-top"><div><h3>{{ item.name }}</h3><small class="domain-en">{{ item.en }}</small></div><img v-if="art[item.id]" :src="art[item.id]" alt="" width="96" height="80"></div><p class="domain-description">{{ item.description }}</p><div class="domain-topics"><span v-for="group in item.topics" :key="group.id">{{ group.name }}</span></div><div class="domain-bottom"><span><b>{{ number(item.count) }}</b> 条知识 · {{ item.topics.length }} 个专题</span><span class="domain-enter">进入领域</span></div></a></div></section>
      </template>
      <div v-else id="field-view" :data-domain="domain.id">
        <section class="field-intro" aria-labelledby="field-title"><div class="field-intro-copy"><a class="field-back" href="#/">返回知识主页</a><p class="eyebrow">{{ domain.en }}</p><h1 id="field-title">{{ domain.name }}</h1><p id="field-description">{{ domain.description }}</p><div class="field-meta"><span>{{ domain.topics.length }} 个专题</span><i></i><span>{{ number(domain.count) }} 条知识</span></div></div><img v-if="art[domain.id]" id="field-art" :src="art[domain.id]" alt="" width="160" height="134"></section>
        <section id="knowledge" class="knowledge-section" aria-labelledby="knowledge-title" :aria-busy="fieldLoading"><div class="section-heading knowledge-heading"><div><p class="eyebrow">THE KNOWLEDGE INDEX</p><h2 id="knowledge-title">知识条目 <span>{{ number(filteredEntries.length) }}</span></h2></div></div><div class="index-toolbar"><div class="domain-filters" role="group" aria-label="筛选当前领域的专题"><button :aria-pressed="!topic" @click="topic=''">全部专题</button><button v-for="group in domain.topics" :key="group.id" :aria-pressed="topic===group.id" @click="topic=group.id">{{ group.name }}</button></div><label class="search-box"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.5 13.5 18 18"/><circle cx="8.5" cy="8.5" r="5.5"/></svg><input ref="search" v-model="query" type="search" aria-label="搜索知识点" placeholder="在当前领域中搜索…" :disabled="fieldLoading || !!fieldError"><kbd aria-hidden="true">/</kbd></label></div>
          <div v-if="fieldLoading || fieldError" class="resource-state" :role="fieldError?'alert':'status'"><p>{{ fieldError || `正在加载${domain.name}领域…` }}</p><button v-if="fieldError" @click="loadField">重试加载领域</button></div>
          <template v-else><p class="sr-only" role="status">找到 {{ filteredEntries.length }} 条知识</p><div v-if="filteredEntries.length" class="knowledge-grid"><section v-for="group in domain.topics.filter(item=>filteredEntries.some(entry=>entry.topic===item.id))" :key="group.id" class="topic-section"><div class="topic-heading"><h3>{{ group.name }}</h3><span>{{ filteredEntries.filter(item=>item.topic===group.id).length }} 条知识</span></div><div class="topic-grid"><button v-for="entry in filteredEntries.filter(item=>item.topic===group.id)" :key="entry.id" class="knowledge-card" @click="openEntry(entry)"><div class="card-content"><div class="card-path">{{ domain.name }} / {{ group.name }}</div><h4>{{ entry.title }}</h4><p>{{ entry.description }}</p><div class="card-tags"><span v-for="tag in entry.tags" :key="tag">{{ tag }}</span></div><div class="card-bottom"><span>{{ entry.hasVisualization?'打开交互演示':'查看知识记录' }}</span><small>{{ entry.hasVisualization?'INTERACTIVE':'NOTEBOOK' }}</small></div></div></button></div></section></div><div v-else class="empty-state"><PixelCheeseIcon /><h3 class="empty-state-message">{{ hasFilters?'还没有找到这个知识点。':'这里空空如也, 新的芝士在生产中...' }}</h3><p v-if="hasFilters">换个关键词，或查看这个领域的全部条目。</p><button v-if="hasFilters" class="secondary-button" @click="clearFilters">查看该领域全部条目</button></div></template>
        </section>
      </div>
      <details v-if="knowledgeErrors.length" class="content-warnings"><summary>有 {{ knowledgeErrors.length }} 条内容暂未收录</summary><p v-for="(warning,index) in knowledgeErrors" :key="index">{{ typeof warning==='string'?warning:warning.message }}</p></details>
      <footer><span>© {{ new Date().getFullYear() }} GOLDSTONE · 知识观测站</span><button @click="backToTop">回到顶部</button></footer>
    </main>
  </div>
  <dialog ref="entryDialog" id="entry-dialog" aria-labelledby="entry-title" @close="entryClosed" @pointerdown="backdropPointerDown" @click="backdropClose"><div class="dialog-top"><span class="eyebrow">KNOWLEDGE / {{ domain?.en }}</span><button class="icon-button" aria-label="关闭知识详情" @click="closeEntry">×</button></div><template v-if="selectedEntry"><p class="card-path">{{ domain?.name }} / {{ topicName(selectedEntry.topic) }}</p><h2 id="entry-title">{{ selectedEntry.title }}</h2><p class="entry-description">{{ selectedEntry.description }}</p><div v-if="detailLoading || detailError" class="resource-state" :role="detailError?'alert':'status'"><p>{{ detailError || '正在展开这个知识点…' }}</p><button v-if="detailError" @click="loadDetail">重试加载</button></div><template v-else-if="detail"><nav v-if="detail.toc.length" class="entry-toc" aria-label="知识条目目录"><p class="eyebrow">CONTENTS</p><button v-for="item in detail.toc" :key="item.id" :style="{ paddingLeft: `${Math.max(0, item.level - 1) * 12}px` }" @click="jumpToHeading(item.id)">{{ item.text }}</button></nav><div class="knowledge-prose" @click="proseClick" v-html="detail.html"></div><component v-if="visualization" :is="visualization" :light="light" /></template></template></dialog>
  <dialog ref="aboutDialog" aria-labelledby="about-title" @pointerdown="backdropPointerDown" @click="backdropClose"><div class="dialog-top"><span class="eyebrow">ABOUT THIS NOTEBOOK</span><button class="icon-button" aria-label="关闭知识手册介绍" @click="aboutDialog.close()">×</button></div><h2 id="about-title">把「知道」，慢慢变成「理解」。</h2><p>Vibe Knowledge 是 Goldstone 的可视化知识手册。这里按照领域、专题与知识点组织内容，希望把抽象概念变成可以观察、操作和回看的记录。</p><div class="about-steps"><span>领域 <small>从兴趣出发</small></span><i>/</i><span>专题 <small>把想法连接</small></span><i>/</i><span>知识点 <small>让理解发生</small></span></div></dialog>
</template>
