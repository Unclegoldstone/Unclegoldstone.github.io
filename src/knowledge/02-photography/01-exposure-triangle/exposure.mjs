// Use nominal whole stops. Camera markings like f/5.6 and 1/60 s are rounded.
export const controls = [
  {name:'快门速度', values:[30,60,125,250,500,1000,2000,4000], low:'慢 · 留下拖影', high:'快 · 定格动作', format:n=>'1/'+n+' s'},
  {name:'光圈', values:[2.8,4,5.6,8,11,16,22], low:'光圈大 · 背景虚', high:'光圈小 · 景深大', format:n=>'f/'+n},
  {name:'ISO', values:[100,200,400,800,1600,3200,6400], low:'低 · 画面细腻', high:'高 · 颗粒更明显', format:n=>'ISO '+n},
]
export const reference = [3,3,0]
export const describe = stops => stops.map((n,i)=>controls[i].format(controls[i].values[n])).join('  ·  ')
export const correction = ([t,a,i],base=reference) => i - base[2] + base[0] - t + base[1] - a
export const signed = n => (n>0?'+':'') + n
export const equal = (v,w) => v.every((n,i)=>n===w[i])
export const presets = [
  {label:'定格风车', symbol:'freeze', settings:[6,0,0], why:'快门从 1/250 s 加快到 1/2000 s，少了三档光。光圈从 f/8 开到 f/2.8 补回三档，叶片清晰，灯塔虚化。'},
  {label:'保留动感', symbol:'spin', settings:[0,6,0], why:'用 1/30 s 记录扇叶转过的一段弧线。光圈收至 f/22 抵消多出的三档光，固定机位能让灯塔保持清晰。'},
  {label:'远近都清晰', symbol:'scenery', settings:[5,5,4], why:'用 1/1000 s 减轻拖影，f/16 扩大景深。两项合计少了四档光，ISO 1600 补回亮度，代价是暗部更粗糙。'},
  {label:'观察噪点', symbol:'grain', settings:[7,5,6], why:'与“远近都清晰”相比，快门再快两档，进光量只有原来的四分之一。ISO 提到 6400 后亮度接近，蓝天中的颗粒更明显。'},
]

// Hold the edited control fixed and compensate using the preferred second
// control. The third is used only if the second one hits a physical limit.
export function adjust(previous, index, next, locked, base=reference) {
  const value = [...previous]
  value[index] = next
  if (!locked) return value
  const priority = [[1,2],[0,2],[0,1]][index]
  for (const other of priority) {
    const target = value[other] + correction(value,base) * (other === 2 ? -1 : 1)
    value[other] = Math.max(0,Math.min(controls[other].values.length-1,target))
  }
  return value
}

export function coaching(values,last,scene,locked=false) {
  const n = correction(values,scene?.base)
  const [s,a,i]=values
  if(n) {
    const goals = n>0 ? ['加快快门','收小光圈','降低 ISO'] : ['放慢快门','开大光圈','提高 ISO']
    const order = n>0 ? [2,0,1] : [1,0,2]
    const options = order.filter(j=>j!==last).concat(order.filter(j=>j===last))
    const moves = []
    let remaining = Math.abs(n)
    for(const j of options){
      const dir = Math.sign(n)*(j===2?-1:1)
      const room = dir===1?controls[j].values.length-1-values[j]:values[j]
      const steps = Math.min(room,remaining)
      if(steps) {
        const c=controls[j]
        moves.push(goals[j]+'至 '+c.format(c.values[values[j]+steps*dir]).replace('至 ISO ','至 '))
        remaining-=steps
      }
      if(!remaining)break
    }
    const limit=locked?'其余参数已到补偿极限，':''
    return limit+'画面比参考'+(n>0?'亮':'暗')+' '+Math.abs(n)+' 档。试着'+moves.join('，再')+'，恢复参考亮度。'
  }
  if(scene && equal(values,scene.base))return locked?scene.lockTip:scene.start
  if(scene && scene.id!=='wheel') {
    const action={
      portrait:s<2?'人物轻微移动也会留下拖影':'快门足以拍清轻微移动的脸庞',
      cycle:s<=1?'主体留下横向拖影':s>=5?'主体的动作接近定格':'主体轮廓仍有少许拖影',
      night:s<=1?'车灯沿车道留下短光迹':s>=4?'车灯拖影很短，车辆轮廓更清楚':'近处的车灯略有拖影',
    }[scene.id]
    const focus=a<=1?'大光圈让'+scene.far+'虚化':a>=4?'收小光圈后，'+scene.far+'更清楚':scene.far+'仍有些虚化'
    return [action,focus,i>=4?'高 ISO 下暗部颗粒较明显':i>=2?'暗部有细小颗粒':'低 ISO 下画面较细腻'].join('，')+'。'
  }
  if(equal(values,reference)) return '先把快门从 1/250 s 调到 1/1000 s，观察叶片和画面亮度，再试着把光圈从 f/8 开到 f/4。'
  if(equal(values,[5,1,0])) return '回到参考亮度了。快门快了两档，光圈也开大了两档。点“对比参考”，拖动分隔线，看看叶片是否更清晰、灯塔是否更虚。'
  return [
    s<=1?'叶片留下明显弧线':s>=5?'快门很快，叶片接近定格':'叶片边缘仍有轻微拖影',
    a<3?'光圈较大，灯塔虚化':a>=4?'景深增大，远景更清晰':'灯塔轮廓可辨',
    i>=4?'进光少，高 ISO 下颗粒明显':i>=2?'暗部能看到一些颗粒':'低 ISO 下画面较细腻'
  ].join('，')+'。'
}
