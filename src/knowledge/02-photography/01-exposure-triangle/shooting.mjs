import {reference,presets} from './exposure.mjs'

// Indices are [shutter speed, f-number, ISO] in nominal whole stops.
// Each scenario gets its own initial reading, with four equal-brightness examples.
export const scenes=[
  {
    id:'wheel', name:'海边风车', base:reference, presets,
    start:'想让人看出风车在转？把快门从 1/250 s 放慢到 1/60 s，再把光圈从 f/8 收到 f/16，观察叶片边缘和远处的灯塔。',
    lockTip:'把快门放慢到 1/30 s。相机会收小光圈，叶片留下弧形拖影，远处的灯塔更清晰。',
  },
  {
    id:'portrait', name:'庭院人像', base:[3,2,0], far:'身后的庭院',
    start:'想让人物更突出？把光圈从 f/5.6 开到 f/2.8，再把快门加快到 1/1000 s。对比人物的眼睛和身后的树叶。',
    lockTip:'把光圈开到 f/2.8，再收到 f/11。观察眼睛保持清晰时，身后树叶的轮廓怎样变化。',
    presets:[
      {label:'突出人物',symbol:'aperture',settings:[5,0,0],why:'光圈开大两档，快门也加快两档。眼睛依然清晰，树叶和远处的建筑变得模糊，注意力更集中在人物脸上。'},
      {label:'保留环境',symbol:'scenery',settings:[2,3,0],why:'收至 f/8，快门放慢到 1/125 s。背景中的庭院更容易辨认，适合把人物和地点一起交代清楚。'},
      {label:'观察微动',symbol:'spin',settings:[0,5,0],why:'1/30 s 能让相机在小光圈下收集足够的光。放大看眼睛和发梢，人物的轻微移动也会降低清晰度。'},
      {label:'兼顾清晰',symbol:'freeze',settings:[4,4,3],why:'用 f/11 保留环境细节，1/500 s 减少人物移动造成的模糊。提高到 ISO 800 后，暗部会出现细小颗粒。'},
    ],
  },
  {
    id:'cycle', name:'街头骑行', base:[4,2,0], far:'街边店铺',
    start:'先看车手头盔和车轮。试着把快门从 1/500 s 加快到 1/2000 s，同时把光圈从 f/5.6 开到 f/2.8，比较运动边缘。',
    lockTip:'试着在 1/60 s 和 1/2000 s 之间切换。机位不动，骑手在曝光期间经过的距离决定了横向拖影的长度。',
    presets:[
      {label:'凝固瞬间',symbol:'freeze',settings:[6,0,0],why:'用 1/2000 s 抓拍，骑手在曝光期间移动的距离只有原来的四分之一。开大光圈补回亮度，也能让背景不那么抢眼。'},
      {label:'表现速度',symbol:'spin',settings:[1,5,0],why:'1/60 s 让骑手和自行车留下横向拖影。机位固定，街边的建筑仍然清晰。'},
      {label:'交代街景',symbol:'scenery',settings:[3,3,0],why:'用 f/8 让街边店铺更清楚。1/250 s 的快门仍会留下少量拖影，保留骑手经过街头的动感。'},
      {label:'人景兼顾',symbol:'iso',settings:[6,4,4],why:'同样使用 1/2000 s，把光圈从 f/2.8 收到 f/11。为了让街景也清晰，需要将 ISO 从 100 提高到 1600 补偿四档。'},
    ],
  },
  {
    id:'night', name:'城市夜景', base:[2,1,3], far:'远处的匝道',
    start:'从立交桥上俯看两股车流。把快门从 1/125 s 放慢到 1/30 s，再将 ISO 从 800 降到 200。对比桥下的红白车灯和右下角的桥栏。',
    lockTip:'在 1/30 s 和 1/500 s 之间切换。留意桥下车辆的轮廓和斜向延伸的灯迹，再看看路面暗部的颗粒。',
    presets:[
      {label:'车灯拖影',symbol:'spin',settings:[0,1,1],why:'快门放慢到 1/30 s，近处的车灯沿车道拉出短光迹。桥栏和中央隔离带保持不动，ISO 200 下路面暗部的颗粒更少。'},
      {label:'开大光圈',symbol:'aperture',settings:[2,0,2],why:'保持 1/125 s 不变，把光圈开到 f/2.8，ISO 就能从 800 降到 400。车灯拖影长度不变，远处的匝道更模糊。'},
      {label:'拍清车辆',symbol:'freeze',settings:[4,0,4],why:'用 1/500 s 缩短车灯拖影，让车流中的单辆车更容易分辨。开到 f/2.8，再将 ISO 提到 1600 补足亮度。'},
      {label:'查看暗部',symbol:'grain',settings:[5,1,6],why:'快门加快到 1/1000 s，车辆轮廓更清楚。光圈仍为 f/4，需用 ISO 6400 补回三档亮度，路面暗部的颗粒更明显。'},
    ],
  },
]
