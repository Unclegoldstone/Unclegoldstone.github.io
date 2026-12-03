<script setup>
import { ref, computed } from 'vue'
import { pointerModes, getPointerMode, createPointerState, applyPointerOperation } from './pointerModel.mjs'

defineProps({ light: { type: Boolean, default: false } })
const state = ref(createPointerState())
const mode = computed(() => getPointerMode(state.value.modeId))
const message = ref('点选操作，看看能否改值、能否改指向。')
const accepted = ref(null)
function reset(modeId = state.value.modeId) {
  state.value = createPointerState(modeId)
  accepted.value = null
  message.value = '已重置：a = 10，b = 20，p 指向 a。'
}
function execute(operation) {
  const result = applyPointerOperation(state.value, operation, operation === 'write' ? 30 : 'b')
  state.value = result.next
  accepted.value = result.allowed
  message.value = result.allowed
    ? operation === 'write' ? `执行成功：${state.value.target} = 30。` : `执行成功：p 现在指向 b，*p 读到 ${state.value.values.b}。`
    : operation === 'write' ? '编译不通过：不能通过这个指针改值。' : '编译不通过：这个指针不能改变指向。'
}
</script>

<template>
  <section class="pointer-basic" :class="{'pointer-basic--light':light}" aria-label="指针基础演示" :data-mode="state.modeId" :data-target="state.target" :data-a="state.values.a" :data-b="state.values.b">
    <div class="example-heading"><h3>一个小例子</h3><button type="button" @click="reset()">重置</button></div>
    <label class="type-picker">指针类型<select :value="state.modeId" aria-label="选择指针类型" @change="reset($event.target.value)"><option v-for="item in pointerModes" :key="item.id" :value="item.id">{{ item.name }}</option></select></label>
    <pre class="example-code"><code>int a = 10, b = 20;
{{ mode.declaration }}</code></pre>
    <div class="example-memory" aria-label="当前变量状态"><code class="pointer-label" :key="state.target">p → {{ state.target }}</code><span class="memory-value" :class="{'is-pointed':state.target==='a'}">a = <b :key="state.values.a">{{ state.values.a }}</b></span><span class="memory-value" :class="{'is-pointed':state.target==='b'}">b = <b :key="state.values.b">{{ state.values.b }}</b></span></div>
    <div class="example-actions"><button type="button" aria-label="通过指针改值" @click="execute('write')"><code>*p = 30;</code><span>改值</span></button><button type="button" aria-label="改变指针指向" @click="execute('retarget')"><code>p = &amp;b;</code><span>改指向</span></button></div>
    <p class="example-result" :class="{'is-error':accepted===false}" role="status" aria-live="polite">{{ message }}</p>
  </section>
</template>

<style scoped>
.pointer-basic{--example-bg:#122022;--example-panel:#1a2b2b;--example-line:#354d43;--example-text:#e2e8dd;--example-muted:#a4b7ab;--example-accent:#b8da86;--example-error:#e1a08a;margin:24px 0 8px;padding:20px;border:1px solid var(--example-line);background:var(--example-bg);color:var(--example-text);font-size:14px;min-width:0}
.pointer-basic--light{--example-bg:#f0f0e5;--example-panel:#e4e8da;--example-line:#bec8b3;--example-text:#263a32;--example-muted:#586e5e;--example-accent:#476736;--example-error:#9b4b33}
.example-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}.example-heading h3{margin:0;font-size:18px;font-weight:500;line-height:1.5}.example-heading button{border:0;background:none;padding:6px 0;color:var(--example-muted);font-size:12px;cursor:pointer}.type-picker{display:flex;align-items:center;gap:14px;color:var(--example-muted);font-size:12px}.type-picker select{min-width:0;flex:1;min-height:36px;padding:6px 10px;border:1px solid var(--example-line);border-radius:0;background:var(--example-panel);color:var(--example-text);font:13px 'Microsoft YaHei',sans-serif}.example-code{margin:16px 0;padding:14px;border:1px solid var(--example-line);background:var(--example-panel);overflow:auto;font:14px/1.9 Consolas,'Courier New',monospace}.example-code code{font:inherit}.example-memory{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.pointer-label{margin-right:auto;color:var(--example-accent);font:16px Consolas,monospace;animation:example-change .3s ease-out}.memory-value{padding:10px 14px;border:1px solid var(--example-line);background:var(--example-panel);font:14px Consolas,monospace}.memory-value.is-pointed{border-color:var(--example-accent)}.memory-value b{display:inline-block;font-weight:500;color:var(--example-accent);animation:example-change .3s ease-out}.example-actions{display:flex;gap:10px;margin-top:16px}.example-actions button{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:1;min-width:0;padding:10px 12px;border:1px solid var(--example-line);background:var(--example-panel);color:var(--example-accent);cursor:pointer}.example-actions code{font:14px Consolas,monospace}.example-actions span{font-size:11px;color:var(--example-muted);white-space:nowrap}.example-actions button:hover,.example-heading button:hover{color:var(--example-accent);border-color:var(--example-accent)}.example-result{margin:14px 0 0;color:var(--example-muted);font-size:12px;line-height:1.8;min-height:22px}.example-result.is-error{color:var(--example-error)}.pointer-basic button:focus-visible,.pointer-basic select:focus-visible{outline:2px solid var(--example-accent);outline-offset:3px}
@keyframes example-change{from{transform:translateY(-3px);opacity:.5}to{transform:translateY(0);opacity:1}}
@media(max-width:540px){.pointer-basic{padding:14px}.example-heading h3{font-size:17px}.type-picker{gap:8px;font-size:11px}.type-picker select{font-size:12px}.example-code{padding:11px;font-size:13px}.example-memory{gap:7px}.pointer-label{font-size:14px}.memory-value{padding:9px 10px;font-size:13px}.example-actions{gap:7px}.example-actions button{display:block;text-align:left;padding:10px}.example-actions span{display:block;margin-top:5px}.example-actions code{font-size:13px}.example-result{font-size:11px}}
@media(max-width:540px){:global(.knowledge-prose:has(+ .pointer-basic) th),:global(.knowledge-prose:has(+ .pointer-basic) td){padding:8px 5px;font-size:12px}:global(.knowledge-prose:has(+ .pointer-basic) td:nth-child(n+3)){white-space:nowrap}}
@media(prefers-reduced-motion:reduce){.pointer-basic *{animation:none!important}}
</style>
