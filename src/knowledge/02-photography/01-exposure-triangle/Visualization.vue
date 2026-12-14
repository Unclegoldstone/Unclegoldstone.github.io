<script setup>
import {ref, computed, onMounted, onBeforeUnmount, watch} from 'vue'
import Icon from './Icon.vue'
import {makeLoader} from './scene.mjs'
import {controls, describe, correction, signed, equal, adjust, coaching} from './exposure.mjs'
import {scenes} from './shooting.mjs'

// Real-camera starting points can extend beyond the simulator's shutter range.
const fieldGuide = [
  {scene:'晴天风光', shutter:'1/250 s', aperture:'f/8', iso:'100',
    tip:'白云亮得看不出层次时，把快门加快到 1/500 s。'},
  {scene:'海边风车', shutter:'1/60 s', aperture:'f/16', iso:'100',
    tip:'叶片糊成一片时，改用 1/125 s 和 f/11，缩短拖影并保持亮度。'},
  {scene:'庭院人像', shutter:'1/250 s', aperture:'最大光圈', iso:'自动',
    tip:'让人物离背景远一些，虚化会更明显。画面太亮时，先加快快门。'},
  {scene:'多人合影', shutter:'1/250 s', aperture:'f/8', iso:'自动',
    tip:'后排人脸偏虚时，先让前后排靠近一些，必要时再收至 f/11。'},
  {scene:'室内人物', shutter:'1/125 s', aperture:'最大光圈', iso:'自动',
    tip:'人物开始走动时，把快门加快到 1/250 s，让相机自动提高 ISO。'},
  {scene:'窗边美食', shutter:'1/125 s', aperture:'f/5.6', iso:'400',
    tip:'如果只有盘子前沿清晰，试着收至 f/8，同时把 ISO 提到 800。'},
  {scene:'街头骑行', shutter:'1/1000 s', aperture:'f/5.6', iso:'自动',
    tip:'放大看骑手的头盔，边缘仍有拖影时，试试 1/2000 s。'},
  {scene:'夜间车流', shutter:'1/250 s', aperture:'最大光圈', iso:'自动',
    tip:'从立交桥上俯拍，若车身轮廓仍然模糊，把快门加快到 1/500 s。'},
  {scene:'车灯光轨', shutter:'2 s', aperture:'f/8', iso:'100',
    tip:'用三脚架固定相机。光轨太短时，改用 4 s 和 f/11，亮度基本不变。'},
]

defineProps({light:{type:Boolean,default:false}})
const selected=ref(0)
const scene=computed(()=>scenes[selected.value])
const reference=computed(()=>scene.value.base)
const presets=computed(()=>scene.value.presets)
const values=ref([...reference.value]), locked=ref(false), comparing=ref(false), split=ref(50)
const thumbs=[], loader=makeLoader()
const frame=ref(null), canvas=ref(null), baseline=ref(null), last=ref(-1)
const progress=ref('正在准备取景画面…'), histogram=ref(''), failed=ref(false)
const label=computed(()=>describe(values.value))
const delta=computed(()=>correction(values.value,reference.value))
const match=computed(()=>presets.value.find(p=>equal(p.settings,values.value)))
const tip=computed(()=>{
  if(match.value) return match.value.why
  return coaching(values.value,last.value,scene.value,locked.value)
})
const format=(j)=>controls[j].format(controls[j].values[values.value[j]])
const icons=['shutter','aperture','iso']
function set(j,n){
  if(n<0 || n>=controls[j].values.length)return
  last.value=j
  values.value=adjust(values.value,j,n,locked.value,reference.value)
}
function reset(){
  values.value=[...reference.value]; locked.value=false; comparing.value=false; split.value=50; last.value=-1
}
function switchTo(j){
  if(selected.value===j && !failed.value)return
  selected.value=j
  render=null;histogram.value=''
  reset()
  load()
}
function toggleLock(){
  locked.value=!locked.value
  if(locked.value){
    const hold=last.value===-1?0:last.value
    values.value=adjust(values.value,hold,values.value[hold],true,reference.value)
  }
}
function compare(){ comparing.value=!comparing.value; split.value=50 }
function choose(p){
  values.value=[...p.settings]; last.value=-1
  if(frame.value.getBoundingClientRect().top < 0) frame.value.scrollIntoView({block:'start',behavior:'instant'})
}
let render, request=0
function paint(){
  if(!render||!canvas.value)return
  histogram.value=render(canvas.value,values.value)
}
async function load(){
  const sequence=++request
  const current=scene.value
  failed.value=false
  progress.value='正在准备取景画面…'
  try {
    const draw=await loader.create(current)
    if(sequence!==request)return
    render=draw
    histogram.value=render(baseline.value,current.base)
    if(equal(values.value,current.base))canvas.value.getContext('2d').drawImage(baseline.value,0,0)
    else paint()
    progress.value=''
  } catch {
    if(sequence!==request)return
    failed.value=true; progress.value='画面暂时无法加载，请重试。'
  }
}
onMounted(()=>{
  load()
  scenes.forEach((item,j)=>loader.thumb(thumbs[j],item.id).catch(()=>{}))
})
watch(values,paint,{flush:'post'})
onBeforeUnmount(()=>{request++;render=null;loader.clear()})
</script>

<template>
  <section class="exposure-lab" :class="{paper:light}" aria-label="曝光三角互动实验">
    <div class="exp-scenes" role="group" aria-label="选择拍摄场景">
      <button v-for="(item,j) in scenes" :key="item.id" type="button" :aria-pressed="j===selected" @click="switchTo(j)" class="exp-scene">
        <canvas :ref="el=>thumbs[j]=el" width="216" height="144" aria-hidden="true"></canvas>
        <strong>{{item.name}}</strong>
        <svg class="exp-mark" v-if="selected===j" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 8 2.7 2.8 5.3-5.6"/></svg>
      </button>
    </div>
    <div class="exp-studio">
      <div ref="frame" class="exp-view">
        <div class="exp-photo" :style="{'--pos':split+'%'}">
          <canvas ref="canvas" width="1050" height="700" role="img" :aria-label="scene.name+'模拟照片，'+label+'，相对亮度 '+signed(delta)+' 档。'+tip" />
          <canvas v-show="comparing" ref="baseline" class="exp-reference" width="1050" height="700" :aria-label="scene.name+'参考照片，'+describe(reference)" />
          <template v-if="comparing">
            <div class="exp-line"><i><Icon name="arrows"/></i></div>
            <input class="exp-split" aria-label="拖动分隔线比较参考和当前画面" type="range" min="0" max="100" v-model.number="split" />
            <div class="exp-tag before">参考</div><div class="exp-tag after">当前</div>
          </template>
          <div v-else class="exp-mode"><b>{{ locked ? 'AE' : 'M' }}</b><span>{{scene.name}}</span></div>
          <button type="button" class="exp-compare" :aria-pressed="comparing" @click="compare" :disabled="!!progress">
            <Icon :name="comparing?'close':'compare'"/>{{ comparing?'退出对比':'对比参考' }}
          </button>
          <div v-if="progress" class="exp-progress">{{ progress }}<button type="button" v-if="failed" @click="load">重试</button></div>
        </div>
        <div class="exp-readout">
          <div class="exp-delta" :class="{warn:delta!==0}"><b>{{signed(delta)}} <small>EV</small></b><span>{{ delta>0?'比参考亮':delta<0?'比参考暗':'参考亮度' }}</span></div>
          <div class="exp-scale" aria-hidden="true">
            <div class="exp-tick" v-for="v in 7" :key="v" :class="{lit: Math.min(3,Math.max(-3,delta))===v-4}">{{ v===1&&delta< -3?'‹':v===7&&delta>3?'›':signed(v-4) }}</div>
          </div>
          <svg class="exp-histogram" viewBox="0 0 126 34" role="img" aria-label="当前画面的亮度直方图，左暗右亮">
            <path d="M1 1V33H125V1M42 1V32M84 1V32" stroke="currentColor" opacity=".3" fill="none"/>
            <polygon :points="'0,33 '+histogram+' 126,33'" fill="currentColor"/>
          </svg>
        </div>
        <div v-if="comparing" class="exp-legend"><div>参考　{{describe(reference)}}</div><div>当前　{{label}}</div></div>
      </div>

      <div class="exp-controls">
        <div class="exp-tools">
          <button type="button" class="exp-lock" role="switch" :aria-checked="locked" aria-label="保持亮度" title="打开后，保留刚调的参数，自动调整另外两项以回到参考亮度" @click="toggleLock"><i></i>保持亮度</button>
          <button type="button" class="exp-reset" @click="reset"><Icon name="reset"/>重置</button>
        </div>
        <div class="exp-setting" v-for="(item,j) in controls" :key="item.name">
          <div class="exp-title"><Icon :name="icons[j]"/><span>{{item.name}}</span><output>{{j===2 ? item.values[values[j]] : format(j)}}</output></div>
          <div class="exp-slider">
            <button type="button" :disabled="values[j]===0" :aria-label="['放慢一档快门','开大一档光圈','降低一档 ISO'][j]" @click="set(j,values[j]-1)">−</button>
            <div class="exp-track" :style="{'--pct':values[j]*100/(item.values.length-1)+'%'}">
              <i v-for="n in item.values.length" :key="n" :class="{filled:n-1<=values[j]}"></i>
              <input type="range" min="0" :max="item.values.length-1" step="1" :aria-label="item.name" :aria-valuetext="format(j)" :value="values[j]" @input="set(j,Number($event.target.value))"/>
            </div>
            <button type="button" :disabled="values[j]===item.values.length-1" :aria-label="['加快一档快门','收小一档光圈','提高一档 ISO'][j]" @click="set(j,values[j]+1)">+</button>
          </div>
          <div class="exp-limits"><span>{{item.low}}</span><span>{{item.high}}</span></div>
        </div>
      </div>
    </div>
    <div class="exp-coach" role="status"><Icon name="bulb"/><span>{{tip}}</span></div>
    <section class="exp-demos" aria-label="常见效果">
      <div class="exp-demo-title"><h3>常见效果</h3><span>{{scene.name}} · 选择一组参数试拍</span></div>
      <div class="exp-samples">
        <button v-for="item in presets" :key="item.label" class="exp-preset" type="button" :aria-pressed="equal(values,item.settings)" @click="choose(item)">
          <strong><Icon :name="item.symbol"/>{{item.label}}</strong>
          <small>{{describe(item.settings).replace(' s','')}}</small>
        </button>
      </div>
    </section>

    <section class="exp-notes">
      <h3>参数具体含义以及效果</h3>
      <div class="exp-lessons">
        <div>
          <h4><Icon name="shutter"/>快门速度</h4>
          <p>快门速度决定每张照片的曝光时间。</p>
          <p>快门越快，进光越少，越容易定格动作。放慢快门，画面会变亮，转动的风车也会留下更长的拖影。</p>
        </div>
        <div>
          <h4><Icon name="aperture"/>光圈</h4>
          <p>光圈控制镜头通光孔的大小。</p>
          <p>f 值越小，光圈越大，进光越多，人物身后的庭院越模糊。收小光圈，前后能看清的范围就会扩大。</p>
        </div>
        <div>
          <h4><Icon name="iso"/>ISO</h4>
          <p>ISO 影响相机对图像信号的放大程度。</p>
          <p>快门和光圈不变时，提高 ISO 会让画面变亮，进光量不变。拍夜景时，路面暗部的噪点往往更明显。</p>
        </div>
      </div>
    </section>

    <section class="exp-guide">
      <h3>常用场景拍摄参数调整表</h3>
      <p>先按表中参数试拍，再根据光线和主体的运动速度微调。选择自动 ISO 时，在 M 档设好快门和光圈即可。</p>
      <table class="exp-chart" aria-label="常用场景拍摄参数调整表">
        <thead>
          <tr>
            <th scope="col">拍摄场景</th>
            <th scope="col">快门速度</th>
            <th scope="col">光圈</th>
            <th scope="col">ISO</th>
            <th scope="col" class="exp-advice">调整建议</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in fieldGuide" :key="row.scene">
            <th scope="row">{{row.scene}}</th>
            <td>{{row.shutter}}</td>
            <td>{{row.aperture}}</td>
            <td>{{row.iso}}</td>
            <td class="exp-advice">{{row.tip}}</td>
          </tr>
        </tbody>
      </table>
      <p class="exp-guide-note">最大光圈是当前焦段能选的最小 f 值。表中的秒级曝光供实拍参考，上方模拟器的最慢快门为 1/30 s。</p>
    </section>
  </section>
</template>
<style scoped src="./lab.css"></style>
