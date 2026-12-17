<script setup>
import { computed, ref } from 'vue'
import Seascape from './Seascape.vue'
import LessonSketch from './LessonSketch.vue'
import landscape from './assets/landscape.jpg'
import street from './assets/street.jpg'
import halfPortrait from './assets/half-portrait.jpg'
import closePortrait from './assets/close-portrait.jpg'
import closePortraitDetail from './assets/close-portrait-detail.jpg'
import kingfisher from './assets/kingfisher.jpg'
import kingfisherDetail from './assets/kingfisher-detail.jpg'

defineProps({ light: Boolean })

const presets = [
  { mm: 18, category: '广角', scene: '风光全景', image: landscape, anchor: [50, 47], alt: '群山下的湖泊和对岸的红顶木屋',
    tip: '从湖边的野花看到远山，再把焦距拉到 135 mm。留意对岸的红顶木屋怎样从风景中的一个小点变成主体。' },
  { mm: 35, category: '标准', scene: '街头日常', image: street, anchor: [50, 57], alt: '骑车人穿过两侧有商铺的街口',
    tip: '把焦距调到 18 mm，看看街角的树和两边的店铺。再拉近骑车人，观察画面里还剩多少街道。' },
  { mm: 50, category: '中长焦', scene: '半身人像', image: halfPortrait, anchor: [49, 37], alt: '公园草地上双手叉腰的女子',
    tip: '从 50 mm 缩到 18 mm，半身构图会逐渐变成全身照。再拉长焦距，观察人物的姿态和表情怎样成为画面重点。' },
  { mm: 85, category: '中长焦', scene: '人像特写', image: closePortrait, anchor: [50, 33], alt: '咖啡店里，一位扎高马尾、戴绿色耳坠的女子身穿黑色高领毛衣，双手捧着咖啡杯，望向右侧',
    detail: { image: closePortraitDetail, mm: 57, anchorY: 35 },
    tip: '在 85 mm 下，留意人物的眼神和捧杯的双手。慢慢缩到 35 mm，看看窗边的卡座和墙上的壁画如何进入画面。' },
  { mm: 135, category: '长焦', scene: '远处细节', image: kingfisher, anchor: [49, 49], alt: '河面上停在树枝上的翠鸟',
    detail: { image: kingfisherDetail, mm: 90 },
    tip: '从 135 mm 缩到 18 mm，看看翠鸟藏在河岸的哪一处。再拉长焦距，把注意力放回它的羽毛和长喙。' },
]
const wide = presets[0].mm
const tele = presets.at(-1).mm
const reference = 50
const focal = ref(reference)
const sample = ref(null)
const keepSize = ref(false)
const overview = ref(false)
const studio = ref(null)

// Rectilinear projection, using the horizontal dimension of the APS-C sensor.
// Keeping focal length / distance constant preserves the tower's image height.
const sensorWidth = 23.5
const distance = computed(() => keepSize.value ? 100 * focal.value / reference : 100)
const angle = computed(() => 2 * Math.atan(sensorWidth / (2 * focal.value)) * 180 / Math.PI)
const width = computed(() => sensorWidth * distance.value / focal.value)
// The preview, viewfinder and overview rectangle share a fixed point in the
// 18 mm image. A higher-resolution crop scales from its own focal length.
function frameStyle(scene, mm, sourceMm = wide) {
  const [x, y] = scene?.anchor ?? [50, 50]
  // Keep a detail crop aligned when the viewfinder is moved for more headroom.
  const offsetY = ((scene?.detail?.anchorY ?? y) - y) * (mm / wide - mm / sourceMm)
  return { '--zoom': mm / sourceMm, '--x': x + '%', '--y': y + '%', '--offset-y': offsetY + '%' }
}
const zoom = computed(() => focal.value / wide)
const framing = computed(() => keepSize.value
  ? '以 50 mm、距离 100 米的画面为基准。焦距越长，相机退得越远。灯塔大小不变，背后的雪山却变大了。'
  : '相机固定在距灯塔 100 米处。从 50 mm 调到 100 mm，画面里的灯塔会变成原来的两倍高，取景宽度减半。')
const viewLabel = computed(() => sample.value
  ? `${sample.value.scene}，${focal.value} 毫米，水平视角 ${angle.value.toFixed(1)} 度，相对 18 毫米全景放大 ${zoom.value.toFixed(2)} 倍。`
  : `距灯塔 ${distance.value} 米，${focal.value} 毫米，水平视角 ${angle.value.toFixed(1)} 度，灯塔处取景宽度 ${width.value.toFixed(1)} 米。`)

function choose(item) {
  sample.value = item
  focal.value = item.mm
  overview.value = false
  const dialog = studio.value.closest('dialog')
  if (studio.value.getBoundingClientRect().top < (dialog?.getBoundingClientRect().top ?? 0) + 80) {
    studio.value.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
}

function reset() {
  sample.value = null
  focal.value = reference
  keepSize.value = false
  overview.value = false
}
</script>

<template>
  <section class="focal-lab" :class="{ paper: light }" aria-label="焦距与取景互动演示">
    <div ref="studio" class="studio">
      <div class="viewer">
        <div class="photo" :style="frameStyle(sample, focal)">
          <img v-if="sample" class="scene-image" :class="{ panorama: overview }" :src="sample.image" :alt="sample.alt" />
          <div v-else role="img" :aria-label="viewLabel + (overview ? '白框标出当前焦距在同机位 18 毫米全景里的取景范围。' : '海岛灯塔与远处的雪山。')">
            <Seascape :mm="overview ? wide : focal" :distance="distance" />
          </div>
          <img v-if="sample?.detail && !overview" class="scene-image scene-detail"
            :class="{ 'portrait-detail': sample.image === closePortrait }" :src="sample.detail.image"
            :style="frameStyle(sample, focal, sample.detail.mm)" alt="" />
          <div v-if="overview" class="crop"></div>
          <span v-else class="corners"></span>
          <button class="overview" type="button" :aria-pressed="overview" @click="overview = !overview">
            <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2 7V3h5m6 0h5v4m0 6v4h-5m-6 0H2v-4"/><path d="M6 7h8v6H6z"/>
            </svg>
            {{ overview ? '返回取景' : '全景对照' }}
          </button>
          <span v-if="overview" class="crop-label">18 mm 全景 · 白框内为当前取景</span>
        </div>
        <dl class="metrics">
          <div><dt>水平视角</dt><dd>{{ angle.toFixed(1) }}°</dd></div>
          <template v-if="sample">
            <div><dt>变焦倍率</dt><dd>{{ zoom.toFixed(2) }}×</dd></div>
            <div><dt>占全景宽度</dt><dd>{{ (100 / zoom).toFixed(1) }}%</dd></div>
          </template>
          <template v-else>
            <div><dt>距灯塔</dt><dd>{{ distance }} m</dd></div>
            <div><dt>灯塔处取景宽度</dt><dd>{{ width.toFixed(1) }} m</dd></div>
          </template>
        </dl>
      </div>

      <div class="controls">
        <div class="toolbar">
          <span>APS-C · 18–135 mm</span>
          <button type="button" class="reset" @click="reset">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M3 2v6h6M3 8a7 7 0 1 1 .8 6"/>
            </svg>重置
          </button>
        </div>
        <div v-if="sample" class="sample-title">
          <strong>{{ sample.scene }}</strong>
          <button type="button" @click="sample = null; overview = false">返回灯塔演示</button>
        </div>
        <div v-else class="modes" role="group" aria-label="拍摄方式">
          <button type="button" :aria-pressed="!keepSize" @click="keepSize = false">固定机位</button>
          <button type="button" :aria-pressed="keepSize" @click="keepSize = true">保持灯塔大小</button>
        </div>
        <div class="zoom">
          <div class="reading">
            <label for="focal-mm">焦距</label>
            <output for="focal-mm">{{ focal }} <small>mm</small></output>
          </div>
          <div class="slider">
            <button type="button" aria-label="减小焦距 1 毫米" :disabled="focal === wide" @click="focal--">−</button>
            <input id="focal-mm" v-model.number="focal" type="range" :min="wide" :max="tele" step="1"
              :aria-valuetext="viewLabel" :style="{ '--progress': (focal - wide) / (tele - wide) * 100 + '%' }" />
            <button type="button" aria-label="增大焦距 1 毫米" :disabled="focal === tele" @click="focal++">+</button>
          </div>
          <div class="limits"><span>18 mm 广角端</span><span>135 mm 长焦端</span></div>
          <p>全画幅等效焦距约为 <b>{{ focal * 1.5 }} mm</b></p>
        </div>
        <p class="tip" role="status">{{ sample ? sample.tip : framing }}</p>
      </div>
    </div>

    <section class="guide">
      <div class="guide-title"><h3>常用焦段</h3><span>按 APS-C 画幅分类</span></div>
      <div class="presets" role="group" aria-label="常用焦距">
        <button v-for="item in presets" :key="item.mm" type="button" :aria-pressed="sample?.mm === item.mm" @click="choose(item)">
          <span class="preview" :style="frameStyle(item, item.mm, item.detail?.mm)">
            <img class="scene-image" :src="item.detail?.image ?? item.image" :alt="item.alt" loading="lazy" decoding="async" />
          </span>
          <span class="preset-label">
            <span class="preset-focal"><strong>{{ item.mm }} mm</strong><span class="preset-category">{{ item.category }}</span></span>
            <span>{{ item.scene }}</span>
          </span>
        </button>
      </div>
      <p class="sample-note">点击场景，从推荐焦距开始，在 18–135 mm 之间自由变焦。再次点击同一张图可回到推荐焦距。演示使用 AI 生成的全景图和局部特写模拟取景。</p>
    </section>

    <section class="notes">
      <h3>焦距、对焦和透视</h3>
      <div class="lessons">
        <div>
          <h4>镜头上的 mm 是什么？</h4>
          <LessonSketch kind="focal" aria-label="对焦到无穷远时，平行光汇聚在传感器上。从镜头后主点到传感器的距离就是焦距。" />
          <p>焦距是镜头的光学参数，单位是毫米。镜头对焦到无穷远时，从镜头的后主点到传感器的距离就是焦距。</p>
          <p>18–135 mm 表示可调的焦距范围。用在索尼 APS-C 相机上，视角大致相当于全画幅的 27–202.5 mm。</p>
        </div>
        <div>
          <h4>变焦和对焦怎么区分？</h4>
          <LessonSketch kind="focus" aria-label="两幅画面取景相同。左图对焦灯塔，远山模糊。右图对焦远山，灯塔模糊。" />
          <p>转动变焦环，决定画面能装下多少景物。调整对焦距离，决定哪个位置最清晰。</p>
          <p>想拍大灯塔，先把焦距调长。想让塔顶清晰，再把对焦点放到塔顶，半按快门对焦。</p>
        </div>
        <div>
          <h4>远山为什么看起来更近？</h4>
          <LessonSketch kind="perspective" aria-label="从距灯塔 100 米处用 50 毫米拍摄，退到 200 米处改用 100 毫米拍摄。灯塔一样大，远山在右图中更大。" />
          <p>在同一机位变焦，灯塔和远山按相同比例放大，两者的相对大小不变。</p>
          <p>用长焦拍摄并后退，让灯塔保持原来的大小。此时远山相对灯塔显得更大，画面就有了压缩感。透视随拍摄位置改变。</p>
        </div>
      </div>
    </section>
  </section>
</template>

<style scoped src="./lab.css"></style>
